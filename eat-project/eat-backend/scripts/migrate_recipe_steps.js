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
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB连接成功');
  } catch (error) {
    console.error('MongoDB连接失败:', error);
    process.exit(1);
  }
};

// 迁移食谱步骤格式
const migrateRecipeSteps = async () => {
  try {
    console.log('开始迁移食谱步骤格式...');
    
    // 获取所有食谱
    const recipes = await Recipe.find({});
    console.log(`找到 ${recipes.length} 个食谱需要检查`);
    
    let migratedCount = 0;
    let alreadyMigratedCount = 0;
    
    // 遍历食谱并检查步骤格式
    for (const recipe of recipes) {
      let needsUpdate = false;
      
      // 检查步骤是否需要迁移
      if (recipe.steps && Array.isArray(recipe.steps)) {
        const hasStringSteps = recipe.steps.some(step => typeof step === 'string');
        
        if (hasStringSteps) {
          // 转换格式
          recipe.steps = recipe.steps.map(step => {
            if (typeof step === 'string') {
              return { description: step, image: '' };
            }
            return step;
          });
          
          needsUpdate = true;
        }
      }
      
      // 如果需要更新，保存到数据库
      if (needsUpdate) {
        console.log(`迁移食谱: "${recipe.name}"`);
        await recipe.save();
        migratedCount++;
      } else {
        alreadyMigratedCount++;
      }
    }
    
    console.log(`\n迁移完成! 已迁移 ${migratedCount} 个食谱, ${alreadyMigratedCount} 个食谱已经是正确格式`);
    
    return {
      success: true,
      message: `成功迁移 ${migratedCount} 个食谱的步骤格式`,
      migratedCount,
      alreadyMigratedCount
    };
  } catch (error) {
    console.error('迁移食谱步骤失败:', error);
    return {
      success: false,
      message: `迁移食谱步骤失败: ${error.message}`,
      error
    };
  }
};

// 主函数
const main = async () => {
  try {
    // 连接数据库
    await connectToDB();
    
    // 迁移食谱步骤
    const result = await migrateRecipeSteps();
    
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
      error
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