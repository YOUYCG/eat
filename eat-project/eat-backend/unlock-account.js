/**
 * 解锁用户账号的脚本
 *
 * 使用方法: node unlock-account.js <email>
 */

const mongoose = require('mongoose');
require('dotenv').config();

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

// 获取命令行参数中的邮箱
const email = process.argv[2] || '666@qq.com';

// 解锁账号函数
async function unlockAccount(email) {
  try {
    console.log(`尝试解锁账号: ${email}`);

    // 查找用户
    let user = await User.findOne({ email });

    if (!user) {
      console.log(`未找到邮箱为 ${email} 的用户，尝试创建新用户...`);

      // 创建新用户
      user = new User({
        username: 'user666',
        email: email,
        password: '123456', // 这只是临时密码，用户应该在登录后修改
        role: 'user',
        status: 'active',
        loginAttempts: 0,
        lockUntil: null
      });

      await user.save();
      console.log(`已创建新用户: ID=${user._id}, 用户名=${user.username}, 邮箱=${user.email}`);
    } else {
      console.log(`找到用户: ID=${user._id}, 用户名=${user.username}, 状态=${user.status}`);
    }

    // 重置登录尝试次数和锁定时间
    user.loginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    console.log(`用户账号已解锁: ${email} (${user._id})`);
    return true;
  } catch (error) {
    console.error('解锁账号失败:', error);
    return false;
  } finally {
    // 关闭数据库连接
    mongoose.connection.close();
  }
}

// 执行解锁操作
unlockAccount(email)
  .then(success => {
    if (success) {
      console.log('账号解锁成功，现在可以正常登录了');
    } else {
      console.log('账号解锁失败');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('执行过程中出错:', err);
    process.exit(1);
  });
