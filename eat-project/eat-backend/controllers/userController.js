const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendPasswordResetEmail } = require('../utils/emailService');

// 生成JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    用户登录
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    console.log(`登录请求: 邮箱=${email}, IP=${ipAddress}`);

    // 基本验证
    if (!email || !password) {
      return res.status(400).json({ message: '请提供邮箱和密码' });
    }

    // 查找用户
    const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');

    // 如果用户不存在
    if (!user) {
      console.log(`登录失败: 邮箱 ${email} 不存在`);
      return res.status(401).json({ message: '邮箱或密码不正确' });
    }

    console.log(`找到用户: ID=${user._id}, 用户名=${user.username}, 状态=${user.status}`);

    // 检查账号是否被锁定
    if (user.isLocked()) {
      const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      console.log(`登录失败: 用户 ${user.username} 账号已被锁定，剩余时间: ${lockTimeRemaining}分钟`);
      
      return res.status(403).json({
        message: `账号已被锁定，请在 ${lockTimeRemaining} 分钟后再试`,
        lockUntil: user.lockUntil
      });
    }

    // 检查用户状态
    if (user.status === 'disabled') {
      console.log(`登录失败: 用户 ${user.username} 账号已被禁用`);
      return res.status(403).json({ message: '账号已被禁用，请联系管理员' });
    }

    // 验证密码
    console.log(`正在验证用户 ${user.username} 的密码...`);
    
    let isPasswordValid = false;
    
    try {
      // 使用User模型的matchPassword方法进行验证
      isPasswordValid = await user.matchPassword(password);
      console.log(`密码验证结果: ${isPasswordValid ? '成功' : '失败'}`);
    } catch (error) {
      console.error('密码验证过程中出错:', error);
      return res.status(500).json({ message: '服务器错误，请稍后再试' });
    }

    // 验证成功处理
    if (isPasswordValid) {
      // 重置登录尝试次数
      await user.resetLoginAttempts();

      // 确保用户状态为活跃
      if (user.status !== 'active') {
        user.status = 'active';
      }

      // 更新最后登录信息
      user.lastLogin = new Date();
      user.lastLoginIP = ipAddress;
      await user.save();

      // 准备响应数据
      const userData = {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        preferences: user.preferences,
        role: user.role,
        status: user.status,
        token: generateToken(user._id),
      };

      console.log(`登录成功: 用户 ${user.username}`);
      return res.json(userData);
    } 
    
    // 验证失败处理
    else {
      // 增加登录尝试次数
      await user.incrementLoginAttempts();

      // 检查是否因此次失败被锁定
      if (user.isLocked()) {
        const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
        console.log(`用户 ${user.username} 登录失败次数过多，账号已被锁定`);

        return res.status(403).json({
          message: `登录失败次数过多，账号已被锁定，请在 ${lockTimeRemaining} 分钟后再试`,
          lockUntil: user.lockUntil
        });
      }

      // 返回剩余尝试次数
      const remainingAttempts = 10 - user.loginAttempts;
      console.log(`用户 ${user.username} 密码错误，剩余尝试次数: ${remainingAttempts}`);

      return res.status(401).json({
        message: `邮箱或密码不正确，还剩 ${remainingAttempts} 次尝试机会`,
        remaining: remainingAttempts
      });
    }
  } catch (error) {
    console.error('登录过程中出错:', error);
    return res.status(500).json({ 
      message: '服务器错误，请稍后再试' 
    });
  }
};

// @desc    注册新用户
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // 检查用户是否已存在
    const userExists = await User.findOne({ $or: [{ email }, { username }] });

    if (userExists) {
      if (userExists.email === email) {
        return res.status(400).json({ message: '该邮箱已被注册' });
      }
      if (userExists.username === username) {
        return res.status(400).json({ message: '该用户名已被使用' });
      }
      return res.status(400).json({ message: '用户已存在' });
    }

    // 创建用户
    const user = await User.create({
      username,
      email,
      password,
    });

    if (user) {
      console.log(`新用户已注册: ID=${user._id}, 用户名=${user.username}, 邮箱=${user.email}`);
      
      // 返回用户信息和令牌
      res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: '无效的用户数据' });
    }
  } catch (error) {
    console.error('注册新用户失败:', error);
    res.status(500).json({ message: '注册失败，请稍后再试' });
  }
};

// @desc    获取用户资料
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      // 同时生成新的token，确保认证不会过期
      const token = generateToken(user._id);

      res.json({
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          preferences: user.preferences,
          role: user.role,
          status: user.status,
        },
        token: token
      });
    } else {
      res.status(404).json({ message: '用户不存在' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新用户资料
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.username = req.body.username || user.username;
      user.email = req.body.email || user.email;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        preferences: updatedUser.preferences,
        role: updatedUser.role,
        status: updatedUser.status,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: '用户不存在' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新用户偏好
// @route   PUT /api/users/preferences
// @access  Private
const updateUserPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.preferences = {
        ...user.preferences,
        ...req.body
      };

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        preferences: updatedUser.preferences,
      });
    } else {
      res.status(404).json({ message: '用户不存在' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    添加到收藏
// @route   POST /api/users/favorites/:recipeId
// @access  Private
const addToFavorites = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查是否已经收藏
    if (user.favorites.includes(recipeId)) {
      return res.status(400).json({ message: '已经收藏过这个食谱' });
    }

    user.favorites.push(recipeId);
    await user.save();

    res.status(200).json({ message: '成功添加到收藏', favorites: user.favorites });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    从收藏中移除
// @route   DELETE /api/users/favorites/:recipeId
// @access  Private
const removeFromFavorites = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查是否在收藏中
    if (!user.favorites.includes(recipeId)) {
      return res.status(400).json({ message: '这个食谱不在收藏中' });
    }

    user.favorites = user.favorites.filter(id => id.toString() !== recipeId);
    await user.save();

    res.status(200).json({ message: '成功从收藏中移除', favorites: user.favorites });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取收藏列表
// @route   GET /api/users/favorites
// @access  Private
const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites');

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    res.status(200).json(user.favorites);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    上传用户头像
// @route   POST /api/users/avatar
// @access  Private
const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传头像文件' });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 更新用户头像路径
    // 将文件路径转换为URL路径格式
    const avatarPath = req.file.path.replace(/\\/g, '/');
    user.avatar = avatarPath;

    await user.save();

    res.status(200).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      preferences: user.preferences,
      role: user.role,
      status: user.status
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    忘记密码，发送重置邮件
// @route   POST /api/users/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 查找用户
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: '该邮箱未注册' });
    }

    // 生成重置令牌
    const resetToken = crypto.randomBytes(20).toString('hex');

    // 设置加密的重置令牌和过期时间（30分钟）
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;

    await user.save();

    // 创建重置URL - 使用前端URL
    // 注意：在实际生产环境中，应该从配置中获取前端URL
    const frontendUrl = 'http://localhost:3000'; // 假设前端运行在3000端口
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;

    console.log('生成的重置URL:', resetUrl);

    // 发送重置邮件（模拟）
    await sendPasswordResetEmail(user.email, resetUrl);

    res.status(200).json({
      message: '重置密码邮件已发送',
      resetToken // 注意：在生产环境中不应该返回令牌，这里仅为了测试方便
    });
  } catch (error) {
    console.error('忘记密码处理失败:', error);

    // 如果出错，清除用户的重置令牌和过期时间
    if (req.body.email) {
      const user = await User.findOne({ email: req.body.email });
      if (user) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();
      }
    }

    res.status(500).json({ message: '发送重置邮件失败，请稍后再试' });
  }
};

// @desc    重置密码
// @route   PUT /api/users/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  try {
    console.log('收到重置密码请求，令牌:', req.params.token);
    console.log('请求体:', req.body);

    if (!req.params.token) {
      return res.status(400).json({ message: '缺少重置令牌' });
    }

    // 获取加密的令牌
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    console.log('加密后的令牌:', resetPasswordToken);

    // 查找有效的重置令牌
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    console.log('查找到的用户:', user ? '存在' : '不存在');

    if (!user) {
      return res.status(400).json({ message: '无效或已过期的重置令牌' });
    }

    if (!req.body.password) {
      return res.status(400).json({ message: '请提供新密码' });
    }

    // 设置新密码
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();
    console.log('密码已成功重置');

    res.status(200).json({ message: '密码已成功重置' });
  } catch (error) {
    console.error('重置密码失败:', error);
    res.status(500).json({ message: '重置密码失败，请稍后再试' });
  }
};

// @desc    添加帖子到收藏
// @route   POST /api/users/post-favorites/:postId
// @access  Private
const addPostToFavorites = async (req, res) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查是否已经收藏
    if (user.postFavorites && user.postFavorites.includes(postId)) {
      return res.status(400).json({ message: '已经收藏过这个帖子' });
    }

    // 确保postFavorites字段存在
    if (!user.postFavorites) {
      user.postFavorites = [];
    }

    user.postFavorites.push(postId);
    await user.save();

    res.status(200).json({ message: '成功添加帖子到收藏', postFavorites: user.postFavorites });
  } catch (error) {
    console.error('添加帖子到收藏失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    从收藏中移除帖子
// @route   DELETE /api/users/post-favorites/:postId
// @access  Private
const removePostFromFavorites = async (req, res) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查是否在收藏中
    if (!user.postFavorites || !user.postFavorites.includes(postId)) {
      return res.status(400).json({ message: '这个帖子不在收藏中' });
    }

    user.postFavorites = user.postFavorites.filter(id => id.toString() !== postId);
    await user.save();

    res.status(200).json({ message: '成功从收藏中移除帖子', postFavorites: user.postFavorites });
  } catch (error) {
    console.error('从收藏中移除帖子失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取收藏帖子列表
// @route   GET /api/users/post-favorites
// @access  Private
const getPostFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'postFavorites',
      populate: {
        path: 'author',
        select: 'username avatar'
      }
    });

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    res.status(200).json(user.postFavorites || []);
  } catch (error) {
    console.error('获取收藏帖子列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    检查帖子是否已收藏
// @route   GET /api/users/post-favorites/:postId/check
// @access  Private
const checkPostFavorite = async (req, res) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const isFavorite = user.postFavorites && user.postFavorites.includes(postId);

    res.status(200).json({ isFavorite });
  } catch (error) {
    console.error('检查帖子收藏状态失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    重置用户状态（紧急情况使用）
// @route   POST /api/users/reset-status
// @access  Public
const resetUserStatus = async (req, res) => {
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

    // 检查用户状态
    if (user.status === 'active') {
      return res.status(200).json({ message: '账号状态正常，无需重置', status: 'active' });
    }

    // 重置用户状态为活跃
    user.status = 'active';

    // 重置登录尝试次数和锁定时间
    user.loginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    // 记录状态变更
    console.log(`用户状态已重置: ${user.email} (${user._id}), 之前状态: disabled, 当前状态: active`);

    res.status(200).json({
      message: '账号状态已重置为活跃状态，现在可以正常登录了',
      status: 'active',
      success: true
    });
  } catch (error) {
    console.error('重置用户状态失败:', error);
    res.status(500).json({ message: '服务器错误，请稍后再试' });
  }
};

// @desc    解锁被锁定的账号
// @route   POST /api/users/unlock-account
// @access  Public
const unlockAccount = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: '请提供邮箱地址' });
    }

    // 查找用户
    const user = await User.findOne({ email }).select('+loginAttempts +lockUntil');

    if (!user) {
      return res.status(404).json({ message: '未找到该邮箱对应的用户' });
    }

    // 检查账号是否被锁定
    if (!user.isLocked()) {
      return res.status(200).json({ message: '账号未被锁定，无需解锁', success: true });
    }

    // 重置登录尝试次数和锁定时间
    user.loginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    // 记录状态变更
    console.log(`用户账号已解锁: ${user.email} (${user._id})`);

    res.status(200).json({
      message: '账号已成功解锁，现在可以正常登录了',
      success: true
    });
  } catch (error) {
    console.error('解锁账号失败:', error);
    res.status(500).json({ message: '服务器错误，请稍后再试' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  updateUserPreferences,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  uploadAvatar,
  forgotPassword,
  resetPassword,
  addPostToFavorites,
  removePostFromFavorites,
  getPostFavorites,
  checkPostFavorite,
  resetUserStatus,
  unlockAccount
};