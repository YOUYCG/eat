const mongoose = require('mongoose');

const SettingSchema = new mongoose.Schema({
  // 基本信息
  siteName: {
    type: String,
    default: '吃啥好呢'
  },
  siteSlogan: {
    type: String,
    default: '发现美食，分享生活'
  },
  siteDescription: {
    type: String,
    default: '吃啥好呢是一个美食分享和食谱推荐平台，帮助用户发现美食、分享食谱、交流烹饪心得。'
  },
  siteKeywords: {
    type: String,
    default: '美食,食谱,烹饪,菜谱,厨艺,分享'
  },
  siteLogo: {
    type: String,
    default: 'uploads/default/logo.png'
  },
  siteFavicon: {
    type: String,
    default: 'uploads/default/favicon.ico'
  },

  // 联系方式
  contactEmail: {
    type: String,
    default: 'contact@example.com'
  },
  contactPhone: {
    type: String,
    default: ''
  },
  contactAddress: {
    type: String,
    default: ''
  },
  workingHours: {
    type: String,
    default: '周一至周五 9:00-18:00'
  },
  customerServiceQQ: {
    type: String,
    default: ''
  },
  wechatPublic: {
    type: String,
    default: ''
  },
  wechatQRCode: {
    type: String,
    default: ''
  },

  // 社交媒体
  weibo: {
    type: String,
    default: ''
  },
  zhihu: {
    type: String,
    default: ''
  },
  douyin: {
    type: String,
    default: ''
  },
  miniProgramCode: {
    type: String,
    default: ''
  },

  // 全局设置
  pageSize: {
    type: Number,
    default: 10,
    min: 5,
    max: 100
  },
  defaultSort: {
    type: String,
    enum: ['newest', 'most_viewed', 'most_liked', 'most_commented'],
    default: 'newest'
  },
  enableComments: {
    type: Boolean,
    default: true
  },
  commentModeration: {
    type: Boolean,
    default: false
  },
  requireEmailVerification: {
    type: Boolean,
    default: true
  },
  allowRegistration: {
    type: Boolean,
    default: true
  },
  allowedFileTypes: {
    type: [String],
    default: ['image', 'document', 'video']
  },
  maxFileSize: {
    type: Number,
    default: 10, // MB
    min: 1,
    max: 50
  },

  // 用户注册设置
  registrationVerification: {
    type: String,
    enum: ['none', 'email', 'captcha', 'both'],
    default: 'email'
  },
  captchaEnabled: {
    type: Boolean,
    default: false
  },

  // 内容审核设置
  contentModeration: {
    type: Boolean,
    default: false
  },
  autoModeration: {
    type: Boolean,
    default: false
  },
  sensitiveWords: {
    type: [String],
    default: []
  },
  moderationRules: {
    type: Object,
    default: {
      postModeration: false,
      commentModeration: true,
      recipeModeration: false
    }
  },

  // 界面设置
  themeColor: {
    type: String,
    default: '#ff6b6b'
  },
  defaultTheme: {
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'system'
  },
  fontSize: {
    type: String,
    enum: ['small', 'medium', 'large'],
    default: 'medium'
  },
  customCss: {
    type: String,
    default: ''
  },

  // 系统维护设置
  autoBackup: {
    type: Boolean,
    default: false
  },
  backupFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    default: 'weekly'
  },
  backupRetention: {
    type: Number,
    default: 30 // 天
  },
  lastBackupTime: {
    type: Date,
    default: null
  },
  autoCacheClear: {
    type: Boolean,
    default: false
  },
  cacheClearFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    default: 'weekly'
  },
  lastCacheClearTime: {
    type: Date,
    default: null
  },

  // 更新信息
  updatedAt: {
    type: Date,
    default: Date.now
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

// 确保只有一个设置文档
SettingSchema.statics.getSetting = async function() {
  const count = await this.countDocuments();

  if (count === 0) {
    // 如果没有设置，创建默认设置
    return await this.create({});
  }

  // 返回第一个设置文档
  return await this.findOne();
};

module.exports = mongoose.model('Setting', SettingSchema);
