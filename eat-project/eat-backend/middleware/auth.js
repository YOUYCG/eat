const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 认证中间件
exports.authenticate = async (req, res, next) => {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;

    console.log('认证请求: 路径=', req.originalUrl, '方法=', req.method);
    console.log('认证头信息:', authHeader ? '存在' : '不存在');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('认证失败: 未提供有效的认证头');
      return res.status(401).json({ message: '未提供认证令牌' });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      console.log('认证失败: 令牌为空');
      return res.status(401).json({ message: '未提供认证令牌' });
    }

    console.log('正在验证令牌...');

    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('令牌验证成功，用户ID:', decoded.id);

    // 查找用户
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      console.log('认证失败: 用户不存在，ID=', decoded.id);
      return res.status(401).json({ message: '用户不存在或令牌无效' });
    }

    console.log('用户认证成功:', user.username, 'MongoDB ID:', user._id.toString());

    // 将用户信息添加到请求对象
    req.user = {
      id: user._id.toString(),  // 确保使用_id并转为字符串
      username: user.username,
      email: user.email,
      role: user.role,
      _id: user._id  // 保留原始ObjectId
    };

    console.log('设置的req.user:', JSON.stringify({
      id: req.user.id,
      _id: req.user._id ? req.user._id.toString() : null,
      username: req.user.username
    }));

    next();
  } catch (error) {
    console.error('认证失败:', error);

    if (error.name === 'JsonWebTokenError') {
      console.log('无效的令牌:', error.message);
      return res.status(401).json({ message: '无效的令牌' });
    }

    if (error.name === 'TokenExpiredError') {
      console.log('令牌已过期:', error.message);
      return res.status(401).json({ message: '令牌已过期' });
    }

    res.status(500).json({ message: '认证失败', error: error.message });
  }
};

// 允许部分路由跳过认证的中间件
exports.optionalAuth = async (req, res, next) => {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;

    // 如果没有认证头，直接跳过认证
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('可选认证: 未提供认证头，继续处理');
      return next();
    }

    const token = authHeader.split(' ')[1];

    // 如果没有令牌，直接跳过认证
    if (!token) {
      console.log('可选认证: 未提供令牌，继续处理');
      return next();
    }

    try {
      // 验证token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 查找用户
      const user = await User.findById(decoded.id).select('-password');

      if (user) {
        console.log('可选认证: 用户已认证', user.username, 'MongoDB ID:', user._id.toString());
        // 将用户信息添加到请求对象
        req.user = {
          id: user._id.toString(),  // 确保使用_id并转为字符串
          username: user.username,
          email: user.email,
          role: user.role,
          _id: user._id  // 保留原始ObjectId
        };

        console.log('可选认证: 设置的req.user:', JSON.stringify({
          id: req.user.id,
          _id: req.user._id ? req.user._id.toString() : null,
          username: req.user.username
        }));
      }
    } catch (tokenError) {
      console.log('可选认证: 令牌验证失败，继续处理', tokenError.message);
    }

    next();
  } catch (error) {
    console.error('可选认证过程中出错:', error);
    next();
  }
};

// 管理员权限中间件
exports.isAdmin = (req, res, next) => {
  console.log('管理员权限检查: 路径=', req.originalUrl, '方法=', req.method);

  if (!req.user) {
    console.log('管理员权限检查失败: 用户未认证');
    return res.status(401).json({ message: '未认证，请先登录' });
  }

  console.log('管理员权限检查: 用户角色=', req.user.role);

  if (req.user.role === 'admin') {
    console.log('管理员权限检查通过: 用户ID=', req.user._id, '用户名=', req.user.username);
    next();
  } else {
    console.log('管理员权限检查失败: 用户不是管理员, 用户ID=', req.user._id, '用户名=', req.user.username);
    res.status(403).json({ message: '需要管理员权限' });
  }
};