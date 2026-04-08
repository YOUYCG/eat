const mongoose = require('mongoose');

const danmakuSchema = new mongoose.Schema({
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  videoIndex: {
    type: Number, 
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    maxLength: 100
  },
  time: {
    type: Number,  // 视频时间点(秒)
    required: true
  },
  color: {
    type: String,
    default: '#FFFFFF'
  },
  type: {
    type: String,
    enum: ['scroll', 'top', 'bottom'],
    default: 'scroll'
  },
  fontSize: {
    type: Number,
    default: 20
  },
  fontWeight: {
    type: String,
    default: 'normal'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 创建索引以加快查询速度
danmakuSchema.index({ postId: 1, videoIndex: 1, time: 1 });

const Danmaku = mongoose.model('Danmaku', danmakuSchema);

module.exports = Danmaku; 