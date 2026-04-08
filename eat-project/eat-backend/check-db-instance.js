const mongoose = require('mongoose');
require('dotenv').config();
const bcrypt = require('bcrypt');

// 连接数据库
console.log('正在连接到MongoDB...');
// 使用正确的连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';
console.log('使用的MongoDB连接字符串:', MONGODB_URI);

// 连接前先检查MongoDB选项
console.log('MongoDB连接选项:');
console.log({
  useNewUrlParser: true,
  useUnifiedTopology: true
});

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('MongoDB连接成功');
  console.log('连接详情:');
  console.log('- 主机:', mongoose.connection.host);
  console.log('- 数据库名称:', mongoose.connection.name);
  console.log('- 状态:', mongoose.connection.readyState === 1 ? '已连接' : '未连接');
  
  // 检查已有模型
  console.log('\n已有的模型:');
  console.log(Object.keys(mongoose.models));
  
  checkUserModel();
})
.catch(err => {
  console.error('MongoDB连接失败:', err);
});

async function checkUserModel() {
  try {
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

    // 设置比较密码方法
    UserSchema.methods.matchPassword = async function(enteredPassword) {
      const match = await bcrypt.compare(enteredPassword, this.password);
      console.log(`密码比较: 输入='${enteredPassword}', 存储哈希='${this.password}', 结果=${match}`);
      return match;
    };
    
    // 注册模型（如果已经注册则使用已有的）
    const User = mongoose.models.User || mongoose.model('User', UserSchema);
    
    // 记录一下如何更新密码，用后端同样的方式
    console.log('\n检查后端更新密码的逻辑:');
    const passwordUpdateCode = `
    // 在User模型中查找pre save钩子
    UserSchema.pre('save', async function(next) {
      if (!this.isModified('password')) {
        next();
        return;
      }
      
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
      next();
    });
    `;
    console.log(passwordUpdateCode);
    
    // 检查是否有多个模型实例
    console.log('\n检查是否有多个User模型:');
    if (mongoose.modelNames().includes('User')) {
      console.log('已存在User模型');
      console.log('模型详细信息:', mongoose.model('User').modelName);
    }
    
    // 获取特定用户
    const email = '666@qq.com'; 
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      console.log(`未找到邮箱为 ${email} 的用户`);
      return;
    }
    
    console.log(`\n找到用户 ${user.username} (${user.email})`);
    console.log(`密码哈希: ${user.password}`);
    console.log(`登录尝试次数: ${user.loginAttempts}`);
    console.log(`状态: ${user.status}`);
    
    // 测试密码
    const testPassword = '123456';
    const isMatch = await bcrypt.compare(testPassword, user.password);
    console.log(`\n密码 "${testPassword}" 比较结果: ${isMatch ? '匹配' : '不匹配'}`);
    
    // 验证密码
    if (!isMatch) {
      console.log('\n密码不匹配，尝试再次更新密码...');
      
      // 删除旧的User模型，确保使用最新的Schema
      if (mongoose.models.User) {
        delete mongoose.models.User;
      }
      
      // 重新定义带钩子的User模型
      const NewUserSchema = new mongoose.Schema({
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
      
      // 添加保存前钩子
      NewUserSchema.pre('save', async function(next) {
        console.log('触发保存前钩子，密码是否被修改:', this.isModified('password'));
        
        if (!this.isModified('password')) {
          next();
          return;
        }
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(this.password, salt);
        console.log(`生成新的密码哈希: ${hashedPassword}`);
        this.password = hashedPassword;
        next();
      });
      
      const NewUser = mongoose.model('User', NewUserSchema);
      
      // 更新密码
      const userToUpdate = await NewUser.findOne({ email }).select('+password');
      if (!userToUpdate) {
        console.log('找不到要更新密码的用户');
        return;
      }
      
      console.log(`准备更新密码的用户: ${userToUpdate.username} (${userToUpdate.email})`);
      console.log(`当前密码哈希: ${userToUpdate.password}`);
      
      // 直接使用bcrypt手动更新密码
      const salt = await bcrypt.genSalt(10);
      userToUpdate.password = await bcrypt.hash(testPassword, salt);
      userToUpdate.loginAttempts = 0;
      userToUpdate.lockUntil = null;
      
      await userToUpdate.save();
      
      console.log('密码已手动更新');
      
      // 验证新密码
      const updatedUser = await NewUser.findOne({ email }).select('+password');
      const newMatch = await bcrypt.compare(testPassword, updatedUser.password);
      console.log(`更新后密码 "${testPassword}" 比较结果: ${newMatch ? '匹配' : '不匹配'}`);
      console.log(`新密码哈希: ${updatedUser.password}`);
    }
    
  } catch (err) {
    console.error('检查过程中出错:', err);
  } finally {
    mongoose.connection.close();
    console.log('\n数据库连接已关闭');
  }
}