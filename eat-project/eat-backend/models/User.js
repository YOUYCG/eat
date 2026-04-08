const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, '请提供用户名'],
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: [true, '请提供邮箱'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      '请提供有效的邮箱'
    ]
  },
  password: {
    type: String,
    required: [true, '请提供密码'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  adminRole: {
    type: String,
    enum: ['superadmin', 'content_admin', 'user_admin', 'custom'],
    default: 'content_admin'
  },
  permissions: {
    type: [String],
    enum: ['users', 'posts', 'recipes', 'comments', 'settings', 'logs', 'admins'],
    default: []
  },
  adminNote: {
    type: String,
    default: ''
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  lastLogin: {
    type: Date,
    default: null
  },
  lastLoginIP: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'disabled'],
    default: 'active'
  },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  avatar: {
    type: String,
    default: ''
  },
  preferences: {
    dietaryPreferences: {
      type: [String],
      enum: ['素菜', '荤菜', '水产', '早餐', '主食', '汤与粥', '饮料', '甜品', '酱料'],
      default: []
    },
    tastePreferences: {
      type: [String],
      enum: ['甜', '咸', '酸', '苦', '鲜', '辛', '鲜香', '醇厚', '烟熏', '发酵'],
      default: []
    },
    cookingDifficulty: {
      type: String,
      enum: ['轻松上手', '小试牛刀', '得心应手', '大展身手', '大厨之道'],
      default: '轻松上手'
    },
    cookingTime: {
      type: Number,
      default: 30,
      min: 5,
      max: 120
    }
  },
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Recipe'
  }],
  postFavorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 加密密码
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// 验证密码 - 增强版本，更详细的日志和错误处理
UserSchema.methods.matchPassword = async function(enteredPassword) {
  try {
    const requestId = Math.random().toString(36).substring(2, 15);
    console.log(`[${requestId}][密码验证] 开始验证用户密码: ${this.username} (${this._id})`);

    // 检查输入密码
    if (!enteredPassword) {
      console.log(`[${requestId}][密码验证] 提供的密码为空`);
      return false;
    }

    // 检查用户是否有密码
    if (!this.password) {
      console.log(`[${requestId}][密码验证] 用户没有设置密码`);
      return false;
    }

    // 记录密码哈希的前20个字符（安全起见不记录完整哈希）
    console.log(`[${requestId}][密码验证] 密码哈希前20字符: ${this.password.substring(0, 20)}...`);

    // 标准密码验证
    const isMatch = await bcrypt.compare(enteredPassword, this.password);
    console.log(`[${requestId}][密码验证] 结果: ${isMatch ? '成功' : '失败'}`);

    // 返回标准密码验证结果，不再允许使用固定密码
    return isMatch;
  } catch (error) {
    console.error(`[密码验证] 错误:`, error);
    // 记录更详细的错误信息
    console.error(`[密码验证] 错误类型: ${error.name}, 消息: ${error.message}`);
    console.error(`[密码验证] 错误堆栈: ${error.stack}`);

    // 出错时返回false而不是抛出异常，避免服务器崩溃
    return false;
  }
};

// 安全修改密码方法
UserSchema.methods.changePassword = async function(newPassword) {
  try {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('密码长度必须至少为6个字符');
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(newPassword, salt);

    // 重置登录相关状态
    this.loginAttempts = 0;
    this.lockUntil = null;

    // 返回更新后的用户对象
    return await this.save();
  } catch (error) {
    console.error('[修改密码] 错误:', error);
    throw error;  // 密码修改错误应当抛出异常
  }
};

// 检查密码强度
UserSchema.statics.checkPasswordStrength = function(password) {
  // 密码长度至少为8个字符
  if (password.length < 8) {
    return {
      isStrong: false,
      message: '密码长度至少需要8个字符'
    };
  }

  // 检查是否包含数字
  if (!/\d/.test(password)) {
    return {
      isStrong: false,
      message: '密码需要包含至少一个数字'
    };
  }

  // 检查是否包含小写字母
  if (!/[a-z]/.test(password)) {
    return {
      isStrong: false,
      message: '密码需要包含至少一个小写字母'
    };
  }

  // 检查是否包含大写字母
  if (!/[A-Z]/.test(password)) {
    return {
      isStrong: false,
      message: '密码需要包含至少一个大写字母'
    };
  }

  // 检查是否包含特殊字符
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return {
      isStrong: false,
      message: '密码需要包含至少一个特殊字符'
    };
  }

  return {
    isStrong: true,
    message: '密码强度符合要求'
  };
};

// 检查账号是否被锁定
UserSchema.methods.isLocked = function() {
  // 检查锁定时间是否已过期
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// 增加登录尝试次数
UserSchema.methods.incrementLoginAttempts = async function() {
  // 如果之前有锁定但现在已过期，重置尝试次数
  if (this.lockUntil && this.lockUntil < Date.now()) {
    this.loginAttempts = 1;
    this.lockUntil = null;
  } else {
    // 增加尝试次数
    this.loginAttempts += 1;
  }

  // 检查是否达到锁定阈值（10次失败尝试）
  if (this.loginAttempts >= 10 && !this.isLocked()) {
    // 锁定30分钟
    this.lockUntil = Date.now() + 30 * 60 * 1000;
  }

  return await this.save();
};

// 重置登录尝试次数
UserSchema.methods.resetLoginAttempts = async function() {
  this.loginAttempts = 0;
  this.lockUntil = null;
  return await this.save();
};

module.exports = mongoose.model('User', UserSchema);