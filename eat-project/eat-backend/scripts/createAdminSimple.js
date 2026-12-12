// 简化版创建管理员脚本
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// 管理员用户信息
const adminData = {
  username: 'admin',
  email: 'admin@example.com',
  password: require('../config/environment').required('ADMIN_PASSWORD'),
  role: 'admin',
  adminRole: 'superadmin',
  status: 'active'
};

// MongoDB连接字符串
const MONGODB_URI = require('../config/environment').required('MONGODB_URI');

console.log('正在连接到MongoDB...');

// 连接数据库
mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('MongoDB 连接成功');

    try {
      // 检查用户是否已存在
      const existingUser = await User.findOne({ 
        $or: [
          { username: adminData.username },
          { email: adminData.email }
        ]
      });

      if (existingUser) {
        console.log('用户已存在，正在更新为管理员...');
        
        // 更新为管理员
        existingUser.role = 'admin';
        existingUser.adminRole = 'superadmin';
        existingUser.status = 'active';
        
        // 如果需要更新密码
        const salt = await bcrypt.genSalt(10);
        existingUser.password = await bcrypt.hash(adminData.password, salt);
        
        await existingUser.save();
        console.log('用户已更新为管理员:', {
          username: existingUser.username,
          email: existingUser.email,
          role: existingUser.role,
          adminRole: existingUser.adminRole
        });
      } else {
        console.log('创建新管理员用户...');
        
        // 创建新用户
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminData.password, salt);
        
        const newAdmin = new User({
          username: adminData.username,
          email: adminData.email,
          password: hashedPassword,
          role: adminData.role,
          adminRole: adminData.adminRole,
          status: adminData.status
        });
        
        await newAdmin.save();
        console.log('管理员用户创建成功:', {
          username: newAdmin.username,
          email: newAdmin.email,
          role: newAdmin.role,
          adminRole: newAdmin.adminRole
        });
      }
    } catch (error) {
      console.error('创建管理员用户失败:', error);
    } finally {
      // 关闭数据库连接
      mongoose.disconnect();
      console.log('MongoDB 连接已关闭');
    }
  })
  .catch(err => {
    console.error('MongoDB 连接失败:', err);
  });
