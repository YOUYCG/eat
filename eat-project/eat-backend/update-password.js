const mongoose = require('mongoose');
require('dotenv').config();
const bcrypt = require('bcrypt');

// 连接数据库
console.log('正在连接到MongoDB...');
// 使用正确的连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('MongoDB连接成功');
  updateUserPassword();
})
.catch(err => {
  console.error('MongoDB连接失败:', err);
});

// 创建用户模型
const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: {
    type: String,
    select: false
  },
  role: String,
  status: String,
  loginAttempts: Number,
  lockUntil: Date
});

// 定义密码哈希前的钩子
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

const User = mongoose.model('User', UserSchema);

async function updateUserPassword() {
  try {
    const email = '666@qq.com';
    const newPassword = '123456'; // 需要更新的新密码
    
    // 查找用户
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      console.log(`未找到邮箱为 ${email} 的用户`);
      return;
    }
    
    console.log(`找到用户: ${user.username} (${user.email})`);
    console.log(`原密码哈希: ${user.password}`);
    
    // 更新密码
    user.password = newPassword;
    user.loginAttempts = 0; // 重置登录尝试次数
    user.lockUntil = null; // 解除锁定
    
    // 保存用户
    await user.save();
    
    console.log(`密码已更新为: "${newPassword}"`);
    
    // 验证新密码
    const updatedUser = await User.findOne({ email }).select('+password');
    const isMatch = await bcrypt.compare(newPassword, updatedUser.password);
    console.log(`验证新密码: ${isMatch ? '成功' : '失败'}`);
    console.log(`新密码哈希: ${updatedUser.password}`);
    
  } catch (err) {
    console.error('更新密码失败:', err);
  } finally {
    mongoose.connection.close();
    console.log('\n数据库连接已关闭');
  }
}