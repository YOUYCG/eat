/**
 * 专用登录控制器
 *
 * 该控制器仅处理用户登录相关功能，与其他用户功能分离
 */

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// 生成JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

/**
 * 处理用户登录
 * @route POST /login
 * @access Public
 */
const login = async (req, res) => {
  const startTime = Date.now();
  const requestId = Math.random().toString(36).substring(2, 15);

  try {
    console.log(`[${requestId}] 收到登录请求`);

    // 提取登录凭据
    const { email, password } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    // 记录登录尝试信息（不记录密码）
    console.log(`[${requestId}] 登录尝试: 邮箱=${email}, IP=${ipAddress}`);

    // 1. 验证输入
    if (!email || !password) {
      console.log(`[${requestId}] 登录失败: 邮箱或密码为空`);
      return res.status(400).json({ message: '请提供邮箱和密码' });
    }

    // 2. 查找用户
    console.log(`[${requestId}] 正在查找用户: ${email}`);
    const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');

    // 3. 用户存在性检查
    if (!user) {
      console.log(`[${requestId}] 登录失败: 邮箱不存在 - ${email}`);
      return res.status(401).json({ message: '邮箱或密码不正确' });
    }

    console.log(`[${requestId}] 找到用户: ${user.username} (${user._id})`);

    // 4. 账号状态检查
    if (user.status === 'disabled') {
      console.log(`[${requestId}] 登录失败: 账号已禁用 - ${user.email}`);
      return res.status(403).json({ message: '账号已被禁用，请联系管理员' });
    }

    // 5. 账号锁定检查
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      console.log(`[${requestId}] 登录失败: 账号已锁定 - ${user.email}, 剩余时间: ${lockTimeRemaining}分钟`);

      return res.status(403).json({
        message: `账号已被锁定，请在 ${lockTimeRemaining} 分钟后再试`,
        lockUntil: user.lockUntil
      });
    }

    // 6. 使用User模型的matchPassword方法验证密码
    console.log(`[${requestId}] 正在验证密码...`);

    let isPasswordValid = false;

    try {
      // 使用User模型的matchPassword方法进行密码验证
      isPasswordValid = await user.matchPassword(password);
      console.log(`[${requestId}] 密码验证结果: ${isPasswordValid ? '成功' : '失败'}`);

      // 如果验证失败，记录更多信息以便调试
      if (!isPasswordValid) {
        console.log(`[${requestId}] 密码验证失败，记录额外信息`);
        console.log(`[${requestId}] 用户ID: ${user._id}`);
        console.log(`[${requestId}] 用户名: ${user.username}`);
        console.log(`[${requestId}] 邮箱: ${user.email}`);
        console.log(`[${requestId}] 登录尝试次数: ${user.loginAttempts || 0}`);
      }
    } catch (error) {
      console.error(`[${requestId}] 密码验证过程出错:`, error);
      console.error(`[${requestId}] 错误类型: ${error.name}, 消息: ${error.message}`);
      console.error(`[${requestId}] 错误堆栈: ${error.stack}`);
      return res.status(500).json({ message: '服务器错误，请稍后再试' });
    }

    // 7. 处理验证结果
    if (isPasswordValid) {
      // 7.1 登录成功处理

      // 重置登录尝试次数
      user.loginAttempts = 0;
      user.lockUntil = null;

      // 确保用户状态为活跃
      user.status = 'active';

      // 更新最后登录信息
      user.lastLogin = new Date();
      user.lastLoginIP = ipAddress;

      try {
        await user.save();
        console.log(`[${requestId}] 用户信息已更新: ${user.email}`);
      } catch (saveError) {
        console.error(`[${requestId}] 更新用户信息失败:`, saveError);
        // 继续执行，不影响登录流程
      }

      // 准备响应数据
      const userData = {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar || '',
        preferences: user.preferences || {},
        role: user.role,
        status: user.status,
        token: generateToken(user._id)
      };

      // 计算处理时间
      const processingTime = Date.now() - startTime;
      console.log(`[${requestId}] 登录成功: ${user.email}, 处理时间: ${processingTime}ms`);

      return res.json(userData);
    } else {
      // 7.2 登录失败处理

      // 增加登录尝试次数
      user.loginAttempts = (user.loginAttempts || 0) + 1;

      // 检查是否达到锁定阈值（10次失败尝试）
      if (user.loginAttempts >= 10) {
        // 锁定30分钟
        user.lockUntil = Date.now() + 30 * 60 * 1000;
        console.log(`[${requestId}] 账号已锁定: ${user.email}, 登录失败次数过多`);
      }

      await user.save();

      // 检查是否已被锁定
      if (user.lockUntil && user.lockUntil > Date.now()) {
        const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));

        return res.status(403).json({
          message: `登录失败次数过多，账号已被锁定，请在 ${lockTimeRemaining} 分钟后再试`,
          lockUntil: user.lockUntil
        });
      }

      // 返回剩余尝试次数
      const remainingAttempts = 10 - user.loginAttempts;
      console.log(`[${requestId}] 登录失败: ${user.email}, 剩余尝试次数: ${remainingAttempts}`);

      return res.status(401).json({
        message: `邮箱或密码不正确，还剩 ${remainingAttempts} 次尝试机会`,
        remaining: remainingAttempts
      });
    }
  } catch (error) {
    console.error(`[${requestId}] 登录过程出错:`, error);
    // 计算处理时间
    const processingTime = Date.now() - startTime;
    console.log(`[${requestId}] 登录处理失败, 处理时间: ${processingTime}ms`);

    return res.status(500).json({ message: '服务器错误，请稍后再试' });
  }
};

/**
 * 解锁用户账号
 * @route POST /unlock-account
 * @access Public
 */
const unlockAccount = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: '请提供邮箱地址' });
    }

    // 查找用户
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: '未找到该邮箱对应的用户' });
    }

    // 重置登录尝试次数和锁定状态
    user.loginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    console.log(`用户账号已解锁: ${email}`);

    return res.status(200).json({
      message: '账号已成功解锁，现在可以正常登录了',
      success: true
    });
  } catch (error) {
    console.error('解锁账号失败:', error);
    return res.status(500).json({ message: '服务器错误，请稍后再试' });
  }
};

/**
 * 重置用户状态
 * @route POST /reset-status
 * @access Public
 */
const resetStatus = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: '请提供邮箱地址' });
    }

    // 查找用户
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: '未找到该邮箱对应的用户' });
    }

    // 重置用户状态
    user.status = 'active';
    user.loginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    console.log(`用户状态已重置: ${email}`);

    return res.status(200).json({
      message: '账号状态已重置为活跃状态，现在可以正常登录了',
      success: true
    });
  } catch (error) {
    console.error('重置用户状态失败:', error);
    return res.status(500).json({ message: '服务器错误，请稍后再试' });
  }
};

/**
 * 检查登录状态
 * @route GET /check-login
 * @access Public
 */
const checkLoginStatus = async (req, res) => {
  const requestId = Math.random().toString(36).substring(2, 15);

  try {
    console.log(`[${requestId}] 收到登录状态检查请求`);

    // 获取认证头
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log(`[${requestId}] 未提供认证令牌`);
      return res.status(200).json({
        isLoggedIn: false,
        message: '未提供认证令牌'
      });
    }

    // 获取token
    const token = authHeader.split(' ')[1];

    if (!token) {
      console.log(`[${requestId}] 认证令牌格式无效`);
      return res.status(200).json({
        isLoggedIn: false,
        message: '认证令牌格式无效'
      });
    }

    try {
      // 验证token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log(`[${requestId}] 令牌验证成功，用户ID: ${decoded.id}`);

      // 查找用户
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        console.log(`[${requestId}] 找不到与令牌关联的用户`);
        return res.status(200).json({
          isLoggedIn: false,
          message: '找不到与令牌关联的用户'
        });
      }

      // 检查用户状态
      if (user.status === 'disabled') {
        console.log(`[${requestId}] 用户账号已被禁用`);
        return res.status(200).json({
          isLoggedIn: false,
          message: '账号已被禁用'
        });
      }

      // 检查用户是否被锁定
      if (user.lockUntil && user.lockUntil > Date.now()) {
        console.log(`[${requestId}] 用户账号已被锁定`);
        return res.status(200).json({
          isLoggedIn: false,
          message: '账号已被锁定',
          lockUntil: user.lockUntil
        });
      }

      // 用户已登录且状态正常
      console.log(`[${requestId}] 用户已登录且状态正常`);
      return res.status(200).json({
        isLoggedIn: true,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          status: user.status
        }
      });
    } catch (error) {
      console.error(`[${requestId}] 令牌验证失败:`, error.message);
      return res.status(200).json({
        isLoggedIn: false,
        message: '认证令牌无效或已过期'
      });
    }
  } catch (error) {
    console.error(`[${requestId}] 检查登录状态时出错:`, error);
    return res.status(500).json({
      isLoggedIn: false,
      message: '服务器错误，请稍后再试'
    });
  }
};

module.exports = {
  login,
  unlockAccount,
  resetStatus,
  checkLoginStatus
};