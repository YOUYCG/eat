const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AdminLogSchema = new Schema({
  adminId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'RESET_PASSWORD', 'STATUS_CHANGE', 'ROLE_CHANGE', 'LOGIN', 'LOGOUT', 'OTHER']
  },
  target: { 
    type: Schema.Types.ObjectId, 
    refPath: 'targetModel',
    required: false 
  },
  targetModel: {
    type: String,
    enum: ['User', 'Post', 'Comment', 'Recipe', 'Setting', null],
    required: function() {
      return this.target != null;
    }
  },
  details: {
    type: Object,
    default: {}
  },
  ipAddress: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 添加索引以加快查询
AdminLogSchema.index({ adminId: 1 });
AdminLogSchema.index({ action: 1 });
AdminLogSchema.index({ createdAt: -1 });
AdminLogSchema.index({ target: 1, targetModel: 1 });

module.exports = mongoose.model('AdminLog', AdminLogSchema); 