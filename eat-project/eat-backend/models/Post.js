const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PostSchema = new Schema({
  title: {
    type: String,
    required: [true, '帖子标题不能为空'],
    trim: true,
    minlength: [2, '标题至少需要2个字符'],
    maxlength: [50, '标题不能超过50个字符']
  },
  content: {
    type: String,
    required: [true, '帖子内容不能为空'],
    minlength: [10, '内容至少需要10个字符'],
    maxlength: [5000, '内容不能超过5000个字符']
  },
  category: {
    type: String,
    required: [true, '请选择帖子分类'],
    enum: ['分享心得', '求助问答', '作品展示', '食材百科', '厨具推荐']
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  images: [{
    type: String
  }],
  videos: [{
    type: String,
    // 存储视频文件路径
  }],
  likes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  commentCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// 虚拟字段：是否被当前用户点赞
PostSchema.virtual('isLiked').get(function() {
  if (this._isLiked !== undefined) {
    return this._isLiked;
  }
  return false;
});

PostSchema.virtual('isLiked').set(function(value) {
  this._isLiked = value;
});

// 设置toJSON选项，包含虚拟字段
PostSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret._isLiked;
    return ret;
  }
});

// 设置toObject选项，包含虚拟字段
PostSchema.set('toObject', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret._isLiked;
    return ret;
  }
});

module.exports = mongoose.model('Post', PostSchema);