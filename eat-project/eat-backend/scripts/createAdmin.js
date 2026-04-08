/**
 * 创建管理员用户脚本
 * 
 * 使用方法:
 * node scripts/createAdmin.js <username> <email> <password>
 * 
 * 示例:
 * node scripts/createAdmin.js admin admin@example.com admin123
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');

// 加载环境变量
const envPath = path.resolve(__dirname, '../.env');
console.log('尝试加载.env文件:', envPath);
const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('加载.env文件失败:', result.error);
  // 设置默认的JWT_SECRET
  process.env.JWT_SECRET = 'eat_app_jwt_secret_key_2025_05_08_secure_random_string';
  console.log('使用默认的JWT_SECRET');
} else {
  console.log('成功加载.env文件');
}

// 获取命令行参数
const args = process.argv.slice(2);
if (args.length !== 3) {
  console.error('错误: 需要提供用户名、邮箱和密码');
  console.log('使用方法: node scripts/createAdmin.js <username> <email> <password>');
  process.exit(1);
}

const [username, email, password] = args;

// MongoDB连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eat-app';

// 连接到MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(async () => {
  console.log('已连接到MongoDB');
  
  try {
    // 检查用户是否已存在
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    
    if (existingUser) {
      console.error('错误: 用户名或邮箱已存在');
      process.exit(1);
    }
    
    // 创建管理员用户
    const admin = new User({
      username,
      email,
      password,
      role: 'admin',
      status: 'active'
    });
    
    await admin.save();
    
    console.log('管理员用户创建成功:');
    console.log(`- 用户名: ${username}`);
    console.log(`- 邮箱: ${email}`);
    console.log(`- 角色: admin`);
    
    process.exit(0);
  } catch (error) {
    console.error('创建管理员用户失败:', error);
    process.exit(1);
  }
})
.catch(err => {
  console.error('MongoDB连接失败:', err);
  process.exit(1);
});
