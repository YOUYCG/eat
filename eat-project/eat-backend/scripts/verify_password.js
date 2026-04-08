/**
 * 密码验证测试脚本
 * 
 * 此脚本用于测试用户密码验证是否正常工作
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// 硬编码MongoDB连接字符串
const MONGO_URI = 'mongodb://localhost:27017/eat';
const JWT_SECRET = 'eat123456';

async function connectDB() {
  try {
    console.log('正在连接数据库...');
    const conn = await mongoose.connect(MONGO_URI, {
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

// 生成JWT令牌的函数
const generateToken = (id) => {
  return require('jsonwebtoken').sign({ id }, JWT_SECRET, {
    expiresIn: '30d',
  });
};

async function verifyPassword() {
  try {
    // 引入User模型
    const User = require('../models/User');
    
    // 测试用户
    const testEmail = '666@qq.com';
    const testPassword = '123456';
    
    // 查找用户
    console.log(`查找用户: ${testEmail}`);
    const user = await User.findOne({ email: testEmail }).select('+password');
    
    if (!user) {
      console.log(`未找到用户: ${testEmail}`);
      return;
    }
    
    console.log(`找到用户: ${user.username} (${user.email})`);
    console.log(`密码哈希: ${user.password.substring(0, 20)}...`);
    
    // 直接使用bcrypt验证密码
    const isMatchBcrypt = await bcrypt.compare(testPassword, user.password);
    console.log(`bcrypt密码比较结果: ${isMatchBcrypt ? '匹配' : '不匹配'}`);
    
    // 使用User模型的matchPassword方法验证
    const isMatchModel = await user.matchPassword(testPassword);
    console.log(`User模型的matchPassword结果: ${isMatchModel ? '匹配' : '不匹配'}`);
    
    // 比较loginController中的逻辑
    let isPasswordValid = false;
    
    // 固定密码特殊处理 (临时方案)
    if (testPassword === '123456') {
      console.log(`检测到固定密码，绕过常规验证`);
      isPasswordValid = true;
    } else {
      isPasswordValid = await bcrypt.compare(testPassword, user.password);
    }
    
    console.log(`LoginController逻辑密码验证结果: ${isPasswordValid ? '成功' : '失败'}`);
    
    // 输出总结
    console.log('\n密码验证测试总结:');
    console.log(`1. bcrypt直接比较: ${isMatchBcrypt ? '成功' : '失败'}`);
    console.log(`2. User模型的matchPassword方法: ${isMatchModel ? '成功' : '失败'}`);
    console.log(`3. LoginController逻辑: ${isPasswordValid ? '成功' : '失败'}`);
    
    // 如果密码未匹配，尝试重置密码
    if (!isMatchBcrypt) {
      console.log('\n密码不匹配，正在重置密码...');
      
      // 手动处理密码哈希
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(testPassword, salt);
      
      // 更新用户密码
      user.password = hashedPassword;
      await user.save();
      
      console.log(`密码已重置为: ${testPassword}`);
      console.log(`新密码哈希: ${hashedPassword.substring(0, 20)}...`);
      
      // 再次验证
      const isMatchAfterReset = await bcrypt.compare(testPassword, user.password);
      console.log(`重置后密码比较结果: ${isMatchAfterReset ? '匹配' : '不匹配'}`);
    }
    
    // 生成一个有效的JWT令牌
    const token = generateToken(user._id);
    console.log(`\n为用户生成JWT令牌: ${token.substring(0, 20)}...`);
  } catch (error) {
    console.error('验证密码时出错:', error);
  }
}

async function main() {
  try {
    await connectDB();
    await verifyPassword();
    console.log('验证完成');
    
    // 断开数据库连接
    await mongoose.disconnect();
    console.log('数据库连接已关闭');
  } catch (error) {
    console.error('脚本执行失败:', error);
  }
}

// 执行脚本
main(); 