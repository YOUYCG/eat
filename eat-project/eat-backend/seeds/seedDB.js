const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const Recipe = require('../models/Recipe');

// 加载环境变量
dotenv.config();

// MongoDB Atlas连接字符串
const MONGODB_URI = process.env.MONGODB_URI;

// 检查环境变量
if (!MONGODB_URI) {
  console.error('错误: 未设置MONGODB_URI环境变量');
  console.error('请在.env文件中设置MONGODB_URI');
  process.exit(1);
}

// 连接到MongoDB
const connectDB = async () => {
  try {
    console.log('正在连接到MongoDB...');

    const conn = await mongoose.connect(MONGODB_URI);
    console.log(`MongoDB连接成功: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB连接失败: ${error.message}`);
    process.exit(1);
  }
};

// 导入食谱数据
const importRecipes = async () => {
  try {
    // 读取食谱数据文件
    const recipesPath = path.join(__dirname, 'recipes.json');
    const recipesData = JSON.parse(fs.readFileSync(recipesPath, 'utf-8'));

    // 检查数据库中是否已有食谱
    const existingRecipes = await Recipe.countDocuments();

    if (existingRecipes > 0) {
      console.log('数据库中已有食谱数据，跳过导入');
      return false;
    }

    // 导入食谱数据
    await Recipe.insertMany(recipesData);
    console.log(`成功导入 ${recipesData.length} 个食谱`);
    return true;
  } catch (error) {
    console.error(`导入食谱数据失败: ${error.message}`);
    return false;
  }
};

// 清空数据库（仅用于开发环境）
const clearDatabase = async () => {
  try {
    await Recipe.deleteMany({});
    console.log('数据库已清空');
  } catch (error) {
    console.error(`清空数据库失败: ${error.message}`);
  }
};

// 主函数
const seedDatabase = async () => {
  // 连接数据库
  const conn = await connectDB();

  // 根据命令行参数执行操作
  const args = process.argv.slice(2);

  if (args.includes('--clear')) {
    await clearDatabase();
  }

  // 导入数据
  const imported = await importRecipes();

  // 关闭数据库连接
  mongoose.connection.close();

  console.log('数据库种子操作完成');

  // 返回是否导入了数据
  return imported;
};

// 如果直接运行此脚本，执行种子操作
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('种子脚本执行完毕');
      process.exit(0);
    })
    .catch(err => {
      console.error('种子脚本执行失败:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;