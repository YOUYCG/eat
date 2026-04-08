const mongoose = require('mongoose');

/**
 * 数据库连接状态检查中间件
 * 在处理请求前检查数据库连接状态
 */
const checkDbConnection = (req, res, next) => {
  // 检查MongoDB连接状态
  const isConnected = mongoose.connection.readyState === 1;
  
  if (!isConnected) {
    console.error('数据库连接检查失败: MongoDB未连接');
    return res.status(503).json({
      message: '数据库服务暂时不可用，请稍后再试',
      error: {
        type: 'database_connection',
        details: '数据库连接失败'
      }
    });
  }
  
  // 数据库已连接，继续处理请求
  next();
};

module.exports = {
  checkDbConnection
};