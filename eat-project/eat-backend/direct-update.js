const mongoose = require('mongoose');
require('dotenv').config();
const bcrypt = require('bcrypt');

// 连接数据库
console.log('正在连接到MongoDB...');
// 使用正确的连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';
console.log('使用的MongoDB连接字符串:', MONGODB_URI);

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('MongoDB连接成功');
  updatePasswordDirect();
})
.catch(err => {
  console.error('MongoDB连接失败:', err);
});

async function updatePasswordDirect() {
  try {
    // 绕过模型定义直接操作集合
    const email = '666@qq.com';
    const password = '123456';
    
    console.log(`尝试为用户 ${email} 直接更新密码为 "${password}"`);
    
    // 先检查用户是否存在
    const userCollection = mongoose.connection.db.collection('users');
    const user = await userCollection.findOne({ email });
    
    if (!user) {
      console.log(`未找到邮箱为 ${email} 的用户`);
      return;
    }
    
    console.log(`找到用户: ${user.username} (${user.email})`);
    console.log(`当前密码哈希: ${user.password}`);
    
    // 生成新密码哈希
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    console.log(`生成的新密码哈希: ${hashedPassword}`);
    
    // 验证新哈希是否与密码匹配
    const testMatch = await bcrypt.compare(password, hashedPassword);
    console.log(`测试新哈希与密码 "${password}" 匹配结果: ${testMatch ? '匹配' : '不匹配'}`);
    
    // 直接更新用户文档
    const updateResult = await userCollection.updateOne(
      { email },
      { 
        $set: { 
          password: hashedPassword,
          loginAttempts: 0,
          lockUntil: null 
        } 
      }
    );
    
    console.log('更新结果:', updateResult);
    
    // 获取更新后的用户并验证
    const updatedUser = await userCollection.findOne({ email });
    console.log(`更新后的密码哈希: ${updatedUser.password}`);
    
    const finalMatch = await bcrypt.compare(password, updatedUser.password);
    console.log(`最终验证密码 "${password}" 匹配结果: ${finalMatch ? '匹配' : '不匹配'}`);
    
    // 重启服务器提示
    console.log('\n提示: 由于更新操作绕过了Mongoose模型验证，建议重启服务器以确保变更生效');
    
  } catch (err) {
    console.error('更新过程中出错:', err);
  } finally {
    console.log('\n数据库连接即将关闭');
    mongoose.connection.close();
  }
}