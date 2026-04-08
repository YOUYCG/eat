/**
 * 用户密码重置工具
 * 
 * 此脚本用于重置用户密码，可以重置单个用户或所有用户的密码
 * 使用方法：
 * - 重置单个用户密码：node reset_user_password.js email@example.com newpassword
 * - 重置所有用户密码：node reset_user_password.js --all newpassword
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

// 重置单个用户密码
const resetUserPassword = async (email, newPassword) => {
  try {
    console.log(`正在查找用户: ${email}`);
    
    const user = await User.findOne({ email });
    
    if (!user) {
      console.error(`未找到用户: ${email}`);
      return false;
    }
    
    console.log(`找到用户: ${user.username} (${user.email})`);
    
    // 使用User模型的changePassword方法重置密码
    await user.changePassword(newPassword);
    
    console.log(`用户 ${user.username} (${user.email}) 的密码已成功重置`);
    return true;
  } catch (error) {
    console.error(`重置用户 ${email} 密码失败:`, error);
    return false;
  }
};

// 重置所有用户密码
const resetAllPasswords = async (newPassword) => {
  try {
    console.log('正在重置所有用户密码...');
    
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    
    const result = await User.updateMany(
      {}, 
      {
        $set: {
          password: passwordHash,
          loginAttempts: 0,
          lockUntil: null,
          status: 'active'
        }
      }
    );
    
    console.log(`已重置 ${result.modifiedCount} 个用户的密码为: ${newPassword}`);
    return result.modifiedCount;
  } catch (error) {
    console.error('重置所有用户密码失败:', error);
    return 0;
  }
};

// 运行脚本
const run = async () => {
  try {
    // 获取命令行参数
    const args = process.argv.slice(2);
    
    if (args.length < 2) {
      console.log(`
用法:
  - 重置单个用户密码: node reset_user_password.js <email> <新密码>
  - 重置所有用户密码: node reset_user_password.js --all <新密码>
例如:
  node reset_user_password.js admin@example.com 123456
  node reset_user_password.js --all newpassword123
`);
      process.exit(1);
    }
    
    // 连接数据库
    await connectDB();
    
    if (args[0] === '--all') {
      const newPassword = args[1];
      console.log(`即将重置所有用户密码为: ${newPassword}`);
      console.log('警告: 此操作将修改所有用户账户！');
      console.log('按Ctrl+C取消，或等待3秒继续...');
      
      // 等待3秒
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const count = await resetAllPasswords(newPassword);
      console.log(`操作完成，已重置 ${count} 个用户密码`);
    } else {
      const email = args[0];
      const newPassword = args[1];
      const success = await resetUserPassword(email, newPassword);
      
      if (success) {
        console.log('密码重置成功');
      } else {
        console.log('密码重置失败');
      }
    }
    
    // 断开数据库连接
    await mongoose.disconnect();
    console.log('数据库连接已关闭');
    
  } catch (error) {
    console.error('执行脚本过程中出错:', error);
    process.exit(1);
  }
};

// 执行脚本
run(); 