const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Recipe = require('../models/Recipe');

// 加载环境变量
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

// MongoDB连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';

// 连接到MongoDB
const connectToDB = async () => {
  try {
    console.log('正在连接到MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB连接成功');
  } catch (error) {
    console.error('MongoDB连接失败:', error);
    process.exit(1);
  }
};

// 查找并删除重复的食谱
const removeDuplicateRecipes = async () => {
  try {
    console.log('开始查找重复食谱...');
    
    // 获取所有食谱，按名称分组并统计
    const duplicates = await Recipe.aggregate([
      {
        $group: {
          _id: { name: "$name" },
          count: { $sum: 1 },
          ids: { $push: "$_id" }
        }
      },
      {
        $match: {
          count: { $gt: 1 } // 只保留重复的食谱
        }
      },
      {
        $sort: { count: -1 } // 按重复数量排序
      }
    ]);
    
    console.log(`找到 ${duplicates.length} 组重复的食谱`);
    
    // 如果没有重复食谱，直接返回
    if (duplicates.length === 0) {
      console.log('没有发现重复的食谱');
      return {
        success: true,
        message: '没有发现重复的食谱',
        removedCount: 0
      };
    }
    
    // 记录被删除的重复食谱数量
    let totalRemoved = 0;
    
    // 处理每组重复的食谱
    for (const group of duplicates) {
      const { _id, count, ids } = group;
      const recipeName = _id.name;
      
      console.log(`处理重复食谱: "${recipeName}" (${count}个重复)`);
      
      // 保留第一个食谱，删除其他重复的食谱
      const idsToRemove = ids.slice(1); // 跳过第一个ID
      
      console.log(`  - 保留ID: ${ids[0]}`);
      console.log(`  - 删除IDs: ${idsToRemove.join(', ')}`);
      
      // 删除重复食谱
      const deleteResult = await Recipe.deleteMany({
        _id: { $in: idsToRemove }
      });
      
      console.log(`  - 已删除 ${deleteResult.deletedCount} 个重复食谱`);
      totalRemoved += deleteResult.deletedCount;
    }
    
    console.log(`总共删除了 ${totalRemoved} 个重复食谱`);
    
    return {
      success: true,
      message: `成功删除了 ${totalRemoved} 个重复食谱`,
      removedCount: totalRemoved,
      details: duplicates.map(d => ({
        name: d._id.name,
        count: d.count,
        keptId: d.ids[0],
        removedIds: d.ids.slice(1)
      }))
    };
    
  } catch (error) {
    console.error('删除重复食谱失败:', error);
    return {
      success: false,
      message: `删除重复食谱失败: ${error.message}`,
      error: error
    };
  }
};

// 主函数
const main = async () => {
  try {
    // 连接数据库
    await connectToDB();
    
    // 删除重复的食谱
    const result = await removeDuplicateRecipes();
    
    // 输出结果
    console.log('操作结果:', result.message);
    
    // 关闭数据库连接
    await mongoose.connection.close();
    console.log('数据库连接已关闭');
    
    return result;
  } catch (error) {
    console.error('操作失败:', error);
    
    // 确保关闭数据库连接
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('数据库连接已关闭');
    }
    
    return {
      success: false,
      message: `操作失败: ${error.message}`,
      error: error
    };
  }
};

// 如果直接运行此脚本，执行主函数
if (require.main === module) {
  main()
    .then(result => {
      console.log('脚本执行完毕:', result.message);
      process.exit(0);
    })
    .catch(err => {
      console.error('脚本执行失败:', err);
      process.exit(1);
    });
}

module.exports = main; 