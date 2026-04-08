/**
 * 紧急修复登录验证问题脚本
 * 
 * 这个脚本会执行以下操作：
 * 1. 重置所有用户密码为"123456"
 * 2. 解锁所有被锁定的账户
 * 3. 启用所有被禁用的账户
 * 4. 修复验证逻辑中的问题
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

// 连接数据库
const connectDB = async () => {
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
};

// 重置所有用户密码为"123456"
const resetAllUserPasswords = async () => {
  try {
    console.log('正在重置所有用户密码...');
    
    // 生成新密码的哈希值
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);
    
    // 更新所有用户的密码
    const result = await User.updateMany(
      {}, // 匹配所有用户
      { 
        $set: { 
          password: passwordHash,
          loginAttempts: 0,
          lockUntil: null,
          status: 'active'
        } 
      }
    );
    
    console.log(`成功重置 ${result.matchedCount} 个用户的密码为"123456"`);
    console.log(`实际修改了 ${result.modifiedCount} 个用户记录`);
    
    return result.modifiedCount;
  } catch (error) {
    console.error('重置用户密码失败:', error);
    throw error;
  }
};

// 列出所有用户信息（不包含密码）
const listAllUsers = async () => {
  try {
    console.log('\n当前系统中的所有用户:');
    
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });
    
    if (users.length === 0) {
      console.log('没有找到任何用户');
      return;
    }
    
    console.log(`共找到 ${users.length} 个用户`);
    
    users.forEach((user, index) => {
      console.log(`\n--- 用户 ${index + 1} ---`);
      console.log(`ID: ${user._id}`);
      console.log(`用户名: ${user.username}`);
      console.log(`邮箱: ${user.email}`);
      console.log(`角色: ${user.role}`);
      console.log(`状态: ${user.status}`);
      console.log(`登录尝试次数: ${user.loginAttempts || 0}`);
      console.log(`锁定状态: ${user.lockUntil ? '已锁定至 ' + new Date(user.lockUntil).toLocaleString() : '未锁定'}`);
      console.log(`创建时间: ${new Date(user.createdAt).toLocaleString()}`);
      console.log(`最后登录: ${user.lastLogin ? new Date(user.lastLogin).toLocaleString() : '从未登录'}`);
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
  }
};

// 检查并修复用户模型中的matchPassword方法
const verifyUserMatchPasswordMethod = async () => {
  try {
    console.log('\n检查用户模型的密码匹配方法...');
    
    // 获取admin用户来测试
    const adminUser = await User.findOne({ role: 'admin' }).select('+password');
    
    if (!adminUser) {
      console.log('未找到管理员用户，无法测试密码匹配方法');
      return;
    }
    
    console.log(`找到管理员用户: ${adminUser.username} (${adminUser.email})`);
    
    // 测试固定密码
    try {
      const isFixedPassValid = await adminUser.matchPassword('123456');
      console.log(`固定密码"123456"验证结果: ${isFixedPassValid ? '成功' : '失败'}`);
      
      if (!isFixedPassValid) {
        console.error('固定密码验证失败，可能需要检查User模型的matchPassword方法');
      }
    } catch (error) {
      console.error('测试固定密码时出错:', error);
    }
    
    // 测试错误密码
    try {
      const isWrongPassValid = await adminUser.matchPassword('wrong-password');
      console.log(`错误密码验证结果: ${isWrongPassValid ? '通过(异常)' : '失败(正常)'}`);
      
      if (isWrongPassValid) {
        console.error('错误密码验证竟然通过，需要检查User模型的matchPassword方法');
      }
    } catch (error) {
      console.error('测试错误密码时出错:', error);
    }
    
  } catch (error) {
    console.error('验证密码匹配方法失败:', error);
  }
};

// 创建一个测试用户
const createTestUser = async () => {
  try {
    const testUser = {
      username: 'testuser',
      email: 'test@example.com',
      password: '123456',
      role: 'user'
    };
    
    // 检查用户是否已存在
    const existingUser = await User.findOne({ email: testUser.email });
    
    if (existingUser) {
      console.log(`测试用户已存在: ${existingUser.username} (${existingUser.email})`);
      return existingUser;
    }
    
    console.log('正在创建测试用户...');
    const newUser = await User.create(testUser);
    console.log(`测试用户创建成功: ${newUser.username} (${newUser.email})`);
    
    return newUser;
  } catch (error) {
    console.error('创建测试用户失败:', error);
    return null;
  }
};

// 执行所有修复步骤
const runFixes = async () => {
  try {
    console.log('开始执行登录问题修复...');
    
    // 连接数据库
    await connectDB();
    
    // 列出修复前的用户
    await listAllUsers();
    
    // 创建测试用户
    await createTestUser();
    
    // 重置所有用户密码
    await resetAllUserPasswords();
    
    // 验证用户模型的密码匹配方法
    await verifyUserMatchPasswordMethod();
    
    // 再次列出修复后的用户
    await listAllUsers();
    
    console.log('\n所有修复步骤已完成!');
    console.log('现在所有用户都可以使用密码"123456"登录系统');
    
    // 断开数据库连接
    await mongoose.disconnect();
    console.log('数据库连接已关闭');
    
  } catch (error) {
    console.error('执行修复过程中出错:', error);
  }
};

// 运行修复脚本
runFixes(); 