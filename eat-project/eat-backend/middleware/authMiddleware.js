const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * 认证中间件 - 增强版
 * 验证请求中的JWT令牌，并将用户信息添加到请求对象中
 */
const protect = async (req, res, next) => {
  // 生成请求ID，用于跟踪整个认证流程
  const requestId = Math.random().toString(36).substring(2, 15);
  console.log(`[${requestId}] 进入认证中间件，检查认证头:`, req.headers.authorization ? '存在' : '不存在');

  let token;

  // 从请求头获取token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log(`[${requestId}] 从请求头获取到token:`, token ? '成功' : '失败');
  }
  // 从cookie获取token（备用方法）
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
    console.log(`[${requestId}] 从cookie获取到token:`, token ? '成功' : '失败');
  }
  // 从查询参数获取token（备用方法，不推荐用于生产环境）
  else if (req.query && req.query.token) {
    token = req.query.token;
    console.log(`[${requestId}] 从查询参数获取到token:`, token ? '成功' : '失败');
  }

  // 如果没有找到token
  if (!token) {
    console.log(`[${requestId}] 请求中没有提供token`);
    return res.status(401).json({
      message: '未授权，没有token',
      refreshRequired: true
    });
  }

  try {
    // 验证token格式
    if (typeof token !== 'string' || token.trim() === '') {
      console.error(`[${requestId}] token格式无效`);
      return res.status(401).json({
        message: '未授权，token格式无效',
        refreshRequired: true
      });
    }

    // 检查token是否为JWT格式（简单验证）
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.error(`[${requestId}] token不是有效的JWT格式`);
      return res.status(401).json({
        message: '未授权，token格式无效',
        refreshRequired: true
      });
    }

    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log(`[${requestId}] token验证成功，用户ID:`, decoded.id);

    // 检查token是否过期
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < now) {
      console.error(`[${requestId}] token已过期`);
      return res.status(401).json({
        message: '未授权，token已过期',
        refreshRequired: true
      });
    }

    // 获取用户信息
    req.user = await User.findById(decoded.id).select('-password');
    console.log(`[${requestId}] 从数据库获取用户信息:`, req.user ? '成功' : '失败');

    // 检查用户是否存在
    if (!req.user) {
      console.error(`[${requestId}] 找不到与token关联的用户`);
      return res.status(401).json({
        message: '用户不存在',
        refreshRequired: true
      });
    }

    // 检查用户状态
    if (req.user.status === 'disabled') {
      console.error(`[${requestId}] 用户账号已被禁用`);
      return res.status(403).json({
        message: '账号已被禁用，请联系管理员',
        refreshRequired: false
      });
    }

    // 检查用户是否被锁定
    if (req.user.lockUntil && req.user.lockUntil > Date.now()) {
      console.error(`[${requestId}] 用户账号已被锁定`);
      return res.status(403).json({
        message: '账号已被锁定，请稍后再试',
        lockUntil: req.user.lockUntil,
        refreshRequired: false
      });
    }

    // 添加请求ID到请求对象，方便后续处理
    req.requestId = requestId;

    // 认证成功，继续处理请求
    next();
  } catch (error) {
    console.error(`[${requestId}] 认证中间件出错:`, error.message);

    // 根据错误类型返回不同的错误信息
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        message: '未授权，token无效',
        refreshRequired: true,
        error: '无效的认证令牌'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: '未授权，token已过期',
        refreshRequired: true,
        error: '认证令牌已过期'
      });
    } else {
      return res.status(401).json({
        message: '未授权，认证失败',
        refreshRequired: true,
        error: error.message
      });
    }
  }
};

module.exports = { protect };