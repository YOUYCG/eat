/**
 * 创建测试用户脚本
 * 
 * 此脚本创建一个固定的测试用户，确保登录功能可以测试
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// 连接数据库
async function connectDB() {
  try {
    console.log('正在连接数据库...');
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`数据库连接成功: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`数据库连接失败: ${error.message}`);
    process.exit(1);
  }
}

// 创建测试用户
async function createTestUser() {
  try {
    // 引入User模型
    const User = require('../models/User');
    
    // 测试用户信息
    const testUser = {
      email: '666@qq.com',
      username: 'testuser',
      password: '123456', // 明文密码，会被自动哈希
      role: 'user',
      status: 'active'
    };
    
    // 检查用户是否已存在
    const existingUser = await User.findOne({ email: testUser.email });
    
    if (existingUser) {
      console.log(`测试用户已存在: ${existingUser.username} (${existingUser.email})`);
      
      // 重置密码
      const salt = await bcrypt.genSalt(10);
      existingUser.password = await bcrypt.hash(testUser.password, salt);
      existingUser.loginAttempts = 0;
      existingUser.lockUntil = null;
      existingUser.status = 'active';
      
      await existingUser.save();
      console.log(`已重置测试用户密码为: ${testUser.password}`);
      
      // 验证密码哈希
      try {
        const isMatch = await bcrypt.compare(testUser.password, existingUser.password);
        console.log(`密码哈希验证: ${isMatch ? '成功' : '失败'}`);
      } catch (err) {
        console.error('密码哈希验证出错:', err);
      }
      
      return existingUser;
    }
    
    // 用户不存在，创建新用户
    console.log('测试用户不存在，正在创建...');
    
    // 手动处理密码哈希，确保过程可控
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(testUser.password, salt);
    
    // 创建用户时直接使用哈希后的密码
    const newUser = new User({
      ...testUser,
      password: hashedPassword
    });
    
    // 保存用户
    await newUser.save();
    
    console.log(`测试用户创建成功:`);
    console.log(`- 邮箱: ${newUser.email}`);
    console.log(`- 用户名: ${newUser.username}`);
    console.log(`- 密码: ${testUser.password} (明文)`);
    console.log(`- 密码哈希: ${hashedPassword.substring(0, 20)}...`);
    
    // 验证密码哈希
    try {
      const isMatch = await bcrypt.compare(testUser.password, newUser.password);
      console.log(`密码哈希验证: ${isMatch ? '成功' : '失败'}`);
    } catch (err) {
      console.error('密码哈希验证出错:', err);
    }
    
    return newUser;
  } catch (error) {
    console.error('创建测试用户出错:', error);
    throw error;
  }
}

// 主函数
async function main() {
  try {
    await connectDB();
    await createTestUser();
    console.log('操作完成');
    
    // 断开数据库连接
    await mongoose.disconnect();
    console.log('数据库连接已关闭');
  } catch (error) {
    console.error('脚本执行失败:', error);
  }
}

// 执行脚本
main(); 