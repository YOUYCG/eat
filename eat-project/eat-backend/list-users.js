/**
 * 列出所有用户的脚本
 */

const mongoose = require('mongoose');

// 连接到MongoDB
const MONGO_URI = 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/';
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB连接成功'))
.catch(err => {
  console.error('MongoDB连接失败:', err);
  process.exit(1);
});

// 导入用户模型
const User = require('./models/User');

// 列出所有用户
async function listUsers() {
  try {
    // 查找所有用户
    const users = await User.find({}).select('+loginAttempts +lockUntil');
    
    console.log(`\n==== 用户列表 (共${users.length}个) ====`);
    
    users.forEach(user => {
      const isLocked = user.lockUntil && user.lockUntil > Date.now();
      const lockStatus = isLocked 
        ? `锁定中 (剩余${Math.ceil((user.lockUntil - Date.now()) / (60 * 1000))}分钟)` 
        : '未锁定';
      
      console.log(`
ID: ${user._id}
用户名: ${user.username}
邮箱: ${user.email}
角色: ${user.role}
状态: ${user.status}
登录尝试次数: ${user.loginAttempts || 0}
锁定状态: ${lockStatus}
----------------------------`);
    });
    
    return users;
  } catch (error) {
    console.error('获取用户列表失败:', error);
    return [];
  } finally {
    // 关闭数据库连接
    mongoose.connection.close();
  }
}

// 执行列出用户操作
listUsers()
  .then(() => {
    console.log('用户列表获取完成');
    process.exit(0);
  })
  .catch(err => {
    console.error('执行过程中出错:', err);
    process.exit(1);
  });
