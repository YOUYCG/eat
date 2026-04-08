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
  resetAllPasswords();
})
.catch(err => {
  console.error('MongoDB连接失败:', err);
});

async function resetAllPasswords() {
  try {
    // 获取用户集合
    const userCollection = mongoose.connection.db.collection('users');
    
    // 查找所有用户
    const users = await userCollection.find({}).toArray();
    console.log(`找到 ${users.length} 个用户账号`);
    
    // 存储重置结果
    const results = [];
    
    // 为所有用户重置密码为123456
    for (const user of users) {
      try {
        // 生成新密码哈希
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('123456', salt);
        
        // 更新用户文档
        const updateResult = await userCollection.updateOne(
          { _id: user._id },
          { 
            $set: { 
              password: hashedPassword,
              loginAttempts: 0,
              lockUntil: null 
            } 
          }
        );
        
        // 验证更新
        const updatedUser = await userCollection.findOne({ _id: user._id });
        const passwordMatch = await bcrypt.compare('123456', updatedUser.password);
        
        results.push({
          username: user.username,
          email: user.email,
          updated: updateResult.modifiedCount > 0,
          passwordMatch: passwordMatch
        });
        
        console.log(`用户 ${user.username} (${user.email}) 密码已重置，验证: ${passwordMatch ? '成功' : '失败'}`);
      } catch (error) {
        console.error(`重置用户 ${user.username} (${user.email}) 密码时出错:`, error);
        results.push({
          username: user.username,
          email: user.email,
          updated: false,
          error: error.message
        });
      }
    }
    
    // 打印摘要
    console.log('\n==== 密码重置摘要 ====');
    console.log(`总用户数: ${users.length}`);
    console.log(`成功重置: ${results.filter(r => r.updated && r.passwordMatch).length}`);
    console.log(`失败: ${results.filter(r => !r.updated || !r.passwordMatch).length}`);
    
    if (results.filter(r => !r.updated || !r.passwordMatch).length > 0) {
      console.log('\n失败用户列表:');
      results.filter(r => !r.updated || !r.passwordMatch).forEach(r => {
        console.log(`- ${r.username} (${r.email}): ${r.error || '密码验证失败'}`);
      });
    }
    
  } catch (err) {
    console.error('重置密码过程中出错:', err);
  } finally {
    console.log('\n数据库连接即将关闭');
    mongoose.connection.close();
  }
}