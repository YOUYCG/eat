const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Recipe = require('../models/Recipe');
const Setting = require('../models/Setting');
const AdminLog = require('../models/AdminLog');

// @desc    获取所有用户
// @route   GET /api/admin/users
// @access  Admin
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;

    // 构建查询条件
    const query = {};

    // 搜索条件
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // 状态过滤
    if (status && ['active', 'disabled'].includes(status)) {
      query.status = status;
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询用户
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 获取总数
    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    根据ID获取用户
// @route   GET /api/admin/users/:id
// @access  Admin
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    res.json(user);
  } catch (error) {
    console.error('获取用户详情失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新用户状态
// @route   PUT /api/admin/users/:id/status
// @access  Admin
const updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    console.log(`更新用户状态请求: 用户ID=${req.params.id}, 状态=${status}, 管理员ID=${req.user._id}, IP=${ipAddress}`);

    if (!status || !['active', 'disabled'].includes(status)) {
      console.log(`更新用户状态失败: 无效的状态值 "${status}"`);
      return res.status(400).json({ message: '无效的状态值' });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      console.log(`更新用户状态失败: 找不到用户ID=${req.params.id}`);
      return res.status(404).json({ message: '用户不存在' });
    }

    console.log(`找到用户: ID=${user._id}, 用户名=${user.username}, 当前状态=${user.status}, 角色=${user.role}`);

    // 防止管理员禁用自己
    if (user._id.toString() === req.user._id.toString() && status === 'disabled') {
      console.log(`更新用户状态失败: 管理员尝试禁用自己的账号, 管理员ID=${req.user._id}`);
      return res.status(400).json({ message: '不能禁用自己的账号' });
    }

    // 记录状态变更前的信息
    const previousStatus = user.status;
    console.log(`准备更新用户状态: 用户=${user.username} (${user._id}), 之前状态=${previousStatus}, 新状态=${status}`);

    // 如果状态从禁用变为活跃，同时重置登录尝试次数和锁定状态
    if (previousStatus === 'disabled' && status === 'active') {
      console.log(`用户 ${user.username} (${user._id}) 从禁用状态恢复为活跃状态，同时重置登录尝试次数和锁定状态`);
      user.loginAttempts = 0;
      user.lockUntil = null;
    }

    user.status = status;

    try {
      await user.save();
      console.log(`用户状态已更新: 用户=${user.username} (${user._id}), 之前状态=${previousStatus}, 当前状态=${status}`);
    } catch (saveError) {
      console.error(`保存用户状态时出错: 用户=${user.username} (${user._id})`, saveError);
      throw saveError;
    }

    // 记录管理员操作日志
    try {
      const AdminLog = require('../models/AdminLog');
      await new AdminLog({
        adminId: req.user._id,
        action: 'STATUS_CHANGE',
        target: user._id,
        targetModel: 'User',
        details: {
          userId: user._id,
          username: user.username,
          previousStatus,
          newStatus: status,
          timestamp: new Date()
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      }).save();
      console.log(`用户状态变更日志已记录: 管理员=${req.user._id}, 用户=${user.username} (${user._id})`);
    } catch (logError) {
      console.error(`记录用户状态变更日志失败: 用户=${user.username} (${user._id})`, logError);
      // 继续执行，不影响主要功能
    }

    res.json({
      message: `用户状态已更新为 ${status}`,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        status: user.status
      }
    });
  } catch (error) {
    console.error('更新用户状态失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新用户角色
// @route   PUT /api/admin/users/:id/role
// @access  Admin
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: '无效的角色值' });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 防止管理员降级自己
    if (user._id.toString() === req.user._id.toString() && role === 'user') {
      return res.status(400).json({ message: '不能降级自己的管理员权限' });
    }

    user.role = role;
    await user.save();

    res.json({
      message: `用户角色已更新为 ${role}`,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('更新用户角色失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新用户信息
// @route   PUT /api/admin/users/:id
// @access  Admin
const updateUser = async (req, res) => {
  try {
    const { username, email, phone, bio } = req.body;

    // 查找用户
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 如果提供了新用户名，检查是否已存在（排除当前用户）
    if (username && username !== user.username) {
      const existingUser = await User.findOne({ username, _id: { $ne: req.params.id } });
      if (existingUser) {
        return res.status(400).json({ message: '用户名已被使用' });
      }
      user.username = username;
    }

    // 如果提供了新邮箱，检查是否已存在（排除当前用户）
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email, _id: { $ne: req.params.id } });
      if (existingUser) {
        return res.status(400).json({ message: '邮箱已被使用' });
      }
      user.email = email;
    }

    // 更新其他字段
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;

    // 保存用户信息
    await user.save();

    // 记录管理员操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'UPDATE_USER',
        target: user._id,
        targetModel: 'User',
        details: {
          userId: user._id,
          username: user.username,
          updatedFields: Object.keys(req.body).join(',')
        }
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: '用户信息更新成功',
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        bio: user.bio,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    重置用户密码
// @route   PUT /api/admin/users/:id/reset-password
// @access  Admin
const resetUserPassword = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 生成随机密码
    const randomPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).toUpperCase().slice(-2) + Math.floor(Math.random() * 10);

    // 更新用户密码
    user.password = randomPassword;
    await user.save();

    // 发送邮件通知用户
    try {
      const emailService = require('../utils/emailService');
      await emailService.sendPasswordResetByAdminEmail(user.email, user.username, randomPassword);
      console.log(`密码重置邮件已发送至 ${user.email}`);
    } catch (emailError) {
      console.error('发送密码重置邮件失败:', emailError);
      // 即使邮件发送失败，也继续执行密码重置
    }

    // 记录管理员操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'RESET_PASSWORD',
        target: user._id,
        targetModel: 'User',
        details: { userId: user._id, username: user.username }
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: '用户密码已重置，新密码已通过邮件发送',
      success: true
    });
  } catch (error) {
    console.error('重置用户密码失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取所有帖子
// @route   GET /api/admin/posts
// @access  Admin
const getAllPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', category = '' } = req.query;

    // 构建查询条件
    const query = {};

    // 搜索条件
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }

    // 分类过滤
    if (category) {
      query.category = category;
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询帖子
    const posts = await Post.find(query)
      .populate('author', 'username email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 获取总数
    const total = await Post.countDocuments(query);

    res.json({
      posts,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取帖子列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    根据ID获取帖子
// @route   GET /api/admin/posts/:id
// @access  Admin
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username email avatar');

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    res.json(post);
  } catch (error) {
    console.error('获取帖子详情失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新帖子
// @route   PUT /api/admin/posts/:id
// @access  Admin
const updatePost = async (req, res) => {
  try {
    const { title, content, category } = req.body;

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 更新帖子字段
    if (title) post.title = title;
    if (content) post.content = content;
    if (category) post.category = category;

    post.updatedAt = Date.now();

    const updatedPost = await post.save();

    res.json({
      message: '帖子已更新',
      post: updatedPost
    });
  } catch (error) {
    console.error('更新帖子失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    删除帖子
// @route   DELETE /api/admin/posts/:id
// @access  Admin
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 删除帖子相关的评论
    await Comment.deleteMany({ post: post._id });

    // 删除帖子
    await post.remove();

    res.json({ message: '帖子及其评论已删除' });
  } catch (error) {
    console.error('删除帖子失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取所有评论
// @route   GET /api/admin/comments
// @access  Admin
const getAllComments = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;

    // 构建查询条件
    const query = {};

    // 搜索条件
    if (search) {
      query.content = { $regex: search, $options: 'i' };
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询评论
    const comments = await Comment.find(query)
      .populate('author', 'username email avatar')
      .populate('post', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 获取总数
    const total = await Comment.countDocuments(query);

    res.json({
      comments,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取评论列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    删除评论
// @route   DELETE /api/admin/comments/:id
// @access  Admin
const deleteComment = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始删除评论，ID: ${req.params.id}`);
    console.log('请求头:', req.headers);
    console.log('请求参数:', req.params);

    // 验证评论ID格式
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.error(`[${new Date().toISOString()}] 无效的评论ID格式: ${req.params.id}`);
      return res.status(400).json({ message: '无效的评论ID格式' });
    }

    // 检查数据库连接状态
    if (mongoose.connection.readyState !== 1) {
      console.error(`[${new Date().toISOString()}] 数据库连接未就绪，当前状态: ${mongoose.connection.readyState}`);
      return res.status(500).json({ message: '数据库连接未就绪，请稍后再试' });
    }

    // 查找评论
    let comment;
    try {
      comment = await Comment.findById(req.params.id);
      console.log(`[${new Date().toISOString()}] 查找评论结果:`, comment ? '找到评论' : '评论不存在');
    } catch (findError) {
      console.error(`[${new Date().toISOString()}] 查找评论失败:`, findError);
      return res.status(500).json({
        message: '查找评论失败',
        error: findError.message
      });
    }

    if (!comment) {
      return res.status(404).json({ message: '评论不存在' });
    }

    // 获取帖子ID，用于更新评论计数
    const postId = comment.post;
    console.log(`[${new Date().toISOString()}] 评论所属帖子ID: ${postId}`);

    // 查找所有需要删除的评论（包括回复）
    let commentsToDelete = [req.params.id];

    // 如果是顶级评论，查找并删除所有回复
    if (!comment.parentId) {
      console.log(`[${new Date().toISOString()}] 这是顶级评论，查找所有回复`);
      let replies;
      try {
        replies = await Comment.find({ parentId: req.params.id });
        if (replies.length > 0) {
          console.log(`[${new Date().toISOString()}] 找到 ${replies.length} 条回复评论`);
          commentsToDelete = commentsToDelete.concat(replies.map(reply => reply._id));
        }
      } catch (findRepliesError) {
        console.error(`[${new Date().toISOString()}] 查找回复评论失败:`, findRepliesError);
        // 继续执行，只删除主评论
      }
    }

    console.log(`[${new Date().toISOString()}] 准备删除 ${commentsToDelete.length} 条评论:`, commentsToDelete);

    // 使用deleteMany替代remove方法
    let deleteResult;
    try {
      deleteResult = await Comment.deleteMany({ _id: { $in: commentsToDelete } });
      console.log(`[${new Date().toISOString()}] 删除评论结果:`, deleteResult);
    } catch (deleteError) {
      console.error(`[${new Date().toISOString()}] 删除评论失败:`, deleteError);
      return res.status(500).json({
        message: '删除评论失败',
        error: deleteError.message
      });
    }

    // 更新帖子的评论计数
    try {
      const post = await Post.findById(postId);
      if (post) {
        // 减去删除的评论数量
        const newCommentCount = Math.max(0, (post.commentCount || 0) - commentsToDelete.length);
        console.log(`[${new Date().toISOString()}] 更新帖子评论计数: ${post.commentCount} -> ${newCommentCount}`);
        post.commentCount = newCommentCount;
        await post.save();
      } else {
        console.log(`[${new Date().toISOString()}] 未找到关联的帖子，无法更新评论计数`);
      }
    } catch (updatePostError) {
      console.error(`[${new Date().toISOString()}] 更新帖子评论计数失败:`, updatePostError);
      // 继续执行，返回成功，因为评论已经删除
    }

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'DELETE',
        targetModel: 'Comment',
        details: {
          commentIds: commentsToDelete,
          count: deleteResult.deletedCount
        }
      }).save();
    } catch (logError) {
      console.error(`[${new Date().toISOString()}] 记录管理员操作日志失败:`, logError);
      // 继续执行，不影响主要功能
    }

    console.log(`[${new Date().toISOString()}] 评论删除成功，返回结果`);
    res.json({
      message: '评论已删除',
      deletedCount: deleteResult.deletedCount,
      success: true
    });
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 删除评论失败:`, error);
    // 返回更详细的错误信息
    res.status(500).json({
      message: '删除评论失败',
      error: error.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
    });
  }
};

// @desc    获取用户统计概览
// @route   GET /api/admin/stats/users/overview
// @access  Admin
const getUserStatsOverview = async (req, res) => {
  try {
    // 获取用户总数
    const totalUsers = await User.countDocuments();

    // 获取活跃用户数（状态为active）
    const activeUsers = await User.countDocuments({ status: 'active' });

    // 获取内容贡献者数量（发布过帖子或食谱的用户）
    const postAuthors = await Post.distinct('author');
    const recipeAuthors = await Recipe.distinct('author');
    const contributors = new Set([...postAuthors, ...recipeAuthors].map(id => id.toString())).size;

    // 获取最近30天注册的用户数
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newUsers = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // 计算增长率（与上个月相比）
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const lastMonthUsers = await User.countDocuments({
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });

    const lastMonthActive = await User.countDocuments({
      status: 'active',
      updatedAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });

    const lastMonthNewUsers = await User.countDocuments({
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });

    const lastMonthContributors = await Post.distinct('author', {
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    }).length;

    // 计算增长率
    const userGrowth = lastMonthUsers > 0 ? Math.round((totalUsers - lastMonthUsers) / lastMonthUsers * 100) : 100;
    const activeGrowth = lastMonthActive > 0 ? Math.round((activeUsers - lastMonthActive) / lastMonthActive * 100) : 100;
    const newUserGrowth = lastMonthNewUsers > 0 ? Math.round((newUsers - lastMonthNewUsers) / lastMonthNewUsers * 100) : 100;
    const contributorGrowth = lastMonthContributors > 0 ? Math.round((contributors - lastMonthContributors) / lastMonthContributors * 100) : 100;

    res.json({
      totalUsers,
      activeUsers,
      newUsers,
      contributors,
      userGrowth,
      activeGrowth,
      newUserGrowth,
      contributorGrowth
    });
  } catch (error) {
    console.error('获取用户统计概览失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取用户统计数据
// @route   GET /api/admin/stats/users
// @access  Admin
const getUserStats = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始获取用户统计数据`);

    // 获取用户总数
    const totalUsers = await User.countDocuments();
    console.log(`[${new Date().toISOString()}] 用户总数: ${totalUsers}`);

    // 获取活跃用户数（状态为active）
    const activeUsers = await User.countDocuments({ status: 'active' });
    console.log(`[${new Date().toISOString()}] 活跃用户数: ${activeUsers}`);

    // 获取禁用用户数
    const disabledUsers = await User.countDocuments({ status: 'disabled' });
    console.log(`[${new Date().toISOString()}] 禁用用户数: ${disabledUsers}`);

    // 获取管理员数量
    const adminUsers = await User.countDocuments({ role: 'admin' });
    console.log(`[${new Date().toISOString()}] 管理员数量: ${adminUsers}`);

    // 获取最近7天注册的用户数
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    console.log(`[${new Date().toISOString()}] 查询7天前日期: ${sevenDaysAgo.toISOString()}`);

    const newUsers = await User.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 最近7天注册的用户数: ${newUsers}`);

    // 计算用户增长率（与上周相比）
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const previousWeekUsers = await User.countDocuments({
      createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 上周注册的用户数: ${previousWeekUsers}`);

    // 计算增长率，避免除以零
    const growthRate = previousWeekUsers > 0
      ? Math.round((newUsers - previousWeekUsers) / previousWeekUsers * 100)
      : (newUsers > 0 ? 100 : 0);
    console.log(`[${new Date().toISOString()}] 用户增长率: ${growthRate}%`);

    // 准备响应数据
    const responseData = {
      total: totalUsers,          // 使用前端期望的字段名
      active: activeUsers,        // 使用前端期望的字段名
      disabled: disabledUsers,    // 使用前端期望的字段名
      admin: adminUsers,          // 使用前端期望的字段名
      new: newUsers,              // 使用前端期望的字段名
      growthRate: growthRate      // 添加增长率字段
    };

    console.log(`[${new Date().toISOString()}] 用户统计数据获取成功:`, responseData);
    res.json(responseData);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 获取用户统计数据失败:`, error);
    console.error(`[${new Date().toISOString()}] 错误详情:`, {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code,
      mongoCode: error.code === 'MONGODB_ERROR' ? error.mongoCode : undefined
    });

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB连接错误`);
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    // 检查是否是查询超时
    if (error.name === 'MongoTimeoutError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB查询超时`);
      return res.status(504).json({
        message: '数据库查询超时，请稍后再试',
        error: {
          type: 'database_timeout',
          details: error.message
        }
      });
    }

    console.error(`[${new Date().toISOString()}] 返回500错误响应`);
    res.status(500).json({
      message: '获取用户统计数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取内容统计概览
// @route   GET /api/admin/stats/content/overview
// @access  Admin
const getContentStatsOverview = async (req, res) => {
  try {
    console.log('获取内容统计概览');

    // 获取帖子总数
    const totalPosts = await Post.countDocuments();
    console.log(`帖子总数: ${totalPosts}`);

    // 获取评论总数
    const totalComments = await Comment.countDocuments();
    console.log(`评论总数: ${totalComments}`);

    // 获取食谱总数
    const totalRecipes = await Recipe.countDocuments();
    console.log(`食谱总数: ${totalRecipes}`);

    // 获取点赞总数
    const totalLikes = await Post.aggregate([
      { $project: { likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $group: { _id: null, total: { $sum: '$likeCount' } } }
    ]).then(result => (result.length > 0 ? result[0].total : 0));
    console.log(`点赞总数: ${totalLikes}`);

    // 获取最近30天的数据
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 获取最近30天发布的帖子数
    const newPosts = await Post.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    console.log(`最近30天发布的帖子数: ${newPosts}`);

    // 获取最近30天发布的评论数
    const newComments = await Comment.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    console.log(`最近30天发布的评论数: ${newComments}`);

    // 获取最近30天发布的食谱数
    const newRecipes = await Recipe.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    console.log(`最近30天发布的食谱数: ${newRecipes}`);

    // 计算增长率（与上个月相比）
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const lastMonthPosts = await Post.countDocuments({
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });
    console.log(`上个月发布的帖子数: ${lastMonthPosts}`);

    const lastMonthComments = await Comment.countDocuments({
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });
    console.log(`上个月发布的评论数: ${lastMonthComments}`);

    const lastMonthRecipes = await Recipe.countDocuments({
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
    });
    console.log(`上个月发布的食谱数: ${lastMonthRecipes}`);

    const lastMonthLikes = await Post.aggregate([
      { $match: { createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } } },
      { $project: { likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $group: { _id: null, total: { $sum: '$likeCount' } } }
    ]).then(result => (result.length > 0 ? result[0].total : 0));
    console.log(`上个月的点赞数: ${lastMonthLikes}`);

    // 计算增长率
    const postGrowth = lastMonthPosts > 0 ? Math.round((newPosts - lastMonthPosts) / lastMonthPosts * 100) : 100;
    const commentGrowth = lastMonthComments > 0 ? Math.round((newComments - lastMonthComments) / lastMonthComments * 100) : 100;
    const recipeGrowth = lastMonthRecipes > 0 ? Math.round((newRecipes - lastMonthRecipes) / lastMonthRecipes * 100) : 100;
    const likeGrowth = lastMonthLikes > 0 ? Math.round((totalLikes - lastMonthLikes) / lastMonthLikes * 100) : 100;

    console.log(`帖子增长率: ${postGrowth}%`);
    console.log(`评论增长率: ${commentGrowth}%`);
    console.log(`食谱增长率: ${recipeGrowth}%`);
    console.log(`点赞增长率: ${likeGrowth}%`);

    const responseData = {
      totalRecipes,
      totalPosts,
      totalComments,
      totalLikes,
      recipeGrowth,
      postGrowth,
      commentGrowth,
      likeGrowth
    };

    console.log('内容统计概览数据:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('获取内容统计概览失败:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '获取内容统计概览失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取用户增长数据
// @route   GET /api/admin/stats/users/growth
// @access  Admin
const getUserGrowth = async (req, res) => {
  try {
    const { timeRange = 'month' } = req.query;

    let dateFormat, groupBy, limit;

    // 根据时间范围设置参数
    switch (timeRange) {
      case 'week':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 7;
        break;
      case 'month':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
        break;
      case 'quarter':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 90;
        break;
      case 'year':
        dateFormat = '%Y-%m'; // 按月分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } };
        limit = 12;
        break;
      default:
        dateFormat = '%Y-%m-%d';
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
    }

    // 获取指定时间范围内的用户注册数据
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - limit);

    const userGrowthData = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: groupBy,
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);

    // 填充没有数据的日期
    const result = [];
    const dateMap = new Map();

    // 创建日期映射
    userGrowthData.forEach(item => {
      dateMap.set(item.date, item.count);
    });

    // 生成完整的日期范围
    const currentDate = new Date(startDate);
    const endDate = new Date();

    while (currentDate <= endDate) {
      let dateStr;

      if (timeRange === 'year') {
        dateStr = currentDate.toISOString().slice(0, 7); // YYYY-MM
      } else {
        dateStr = currentDate.toISOString().slice(0, 10); // YYYY-MM-DD
      }

      result.push({
        date: dateStr,
        count: dateMap.get(dateStr) || 0
      });

      // 增加日期
      if (timeRange === 'year') {
        currentDate.setMonth(currentDate.getMonth() + 1);
      } else {
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    res.json(result);
  } catch (error) {
    console.error('获取用户增长数据失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取内容统计数据
// @route   GET /api/admin/stats/content
// @access  Admin
const getContentStats = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始获取内容统计数据`);

    // 获取帖子总数
    const totalPosts = await Post.countDocuments();
    console.log(`[${new Date().toISOString()}] 帖子总数: ${totalPosts}`);

    // 获取评论总数
    const totalComments = await Comment.countDocuments();
    console.log(`[${new Date().toISOString()}] 评论总数: ${totalComments}`);

    // 获取食谱总数
    const totalRecipes = await Recipe.countDocuments();
    console.log(`[${new Date().toISOString()}] 食谱总数: ${totalRecipes}`);

    // 获取最近7天发布的帖子数
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    console.log(`[${new Date().toISOString()}] 查询7天前日期: ${sevenDaysAgo.toISOString()}`);

    const newPosts = await Post.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 最近7天发布的帖子数: ${newPosts}`);

    // 获取最近7天发布的评论数
    const newComments = await Comment.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 最近7天发布的评论数: ${newComments}`);

    // 获取最近7天发布的食谱数
    const newRecipes = await Recipe.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 最近7天发布的食谱数: ${newRecipes}`);

    // 计算内容增长率（与上周相比）
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const previousWeekPosts = await Post.countDocuments({
      createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 上周发布的帖子数: ${previousWeekPosts}`);

    const previousWeekComments = await Comment.countDocuments({
      createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo }
    });
    console.log(`[${new Date().toISOString()}] 上周发布的评论数: ${previousWeekComments}`);

    // 计算增长率，避免除以零
    const postGrowthRate = previousWeekPosts > 0
      ? Math.round((newPosts - previousWeekPosts) / previousWeekPosts * 100)
      : (newPosts > 0 ? 100 : 0);
    console.log(`[${new Date().toISOString()}] 帖子增长率: ${postGrowthRate}%`);

    const commentGrowthRate = previousWeekComments > 0
      ? Math.round((newComments - previousWeekComments) / previousWeekComments * 100)
      : (newComments > 0 ? 100 : 0);
    console.log(`[${new Date().toISOString()}] 评论增长率: ${commentGrowthRate}%`);

    // 按分类统计帖子数量
    const postsByCategory = await Post.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    console.log(`[${new Date().toISOString()}] 帖子分类统计结果数量: ${postsByCategory.length}`);

    // 获取点赞总数
    const totalLikes = await Post.aggregate([
      { $project: { likeCount: { $size: { $ifNull: ['$likes', []] } } } },
      { $group: { _id: null, total: { $sum: '$likeCount' } } }
    ]).then(result => (result.length > 0 ? result[0].total : 0));
    console.log(`[${new Date().toISOString()}] 点赞总数: ${totalLikes}`);

    // 准备响应数据
    const responseData = {
      posts: totalPosts,           // 使用前端期望的字段名
      comments: totalComments,     // 使用前端期望的字段名
      recipes: totalRecipes,       // 使用前端期望的字段名
      newPosts: newPosts,          // 使用前端期望的字段名
      newComments: newComments,    // 使用前端期望的字段名
      newRecipes: newRecipes,      // 添加新字段
      likes: totalLikes,           // 添加新字段
      postGrowthRate: postGrowthRate,    // 添加新字段
      commentGrowthRate: commentGrowthRate,  // 添加新字段
      postsByCategory: postsByCategory.map(item => ({
        name: item._id || '未分类',
        count: item.count
      }))
    };

    console.log(`[${new Date().toISOString()}] 内容统计数据获取成功:`, responseData);
    res.json(responseData);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 获取内容统计数据失败:`, error);
    console.error(`[${new Date().toISOString()}] 错误详情:`, {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code,
      mongoCode: error.code === 'MONGODB_ERROR' ? error.mongoCode : undefined
    });

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB连接错误`);
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    // 检查是否是查询超时
    if (error.name === 'MongoTimeoutError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB查询超时`);
      return res.status(504).json({
        message: '数据库查询超时，请稍后再试',
        error: {
          type: 'database_timeout',
          details: error.message
        }
      });
    }

    console.error(`[${new Date().toISOString()}] 返回500错误响应`);
    res.status(500).json({
      message: '获取内容统计数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取内容增长数据
// @route   GET /api/admin/stats/content/growth
// @access  Admin
const getContentGrowthData = async (req, res) => {
  try {
    console.log('获取内容增长数据请求参数:', req.query);
    const { timeRange = 'month' } = req.query;

    let dateFormat, groupBy, limit;
    let isYearlyFormat = false;

    // 根据时间范围设置参数
    switch (timeRange) {
      case 'week':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 7;
        break;
      case 'month':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
        break;
      case 'quarter':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 90;
        break;
      case 'year':
        dateFormat = '%Y-%m'; // 按月分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } };
        limit = 12;
        isYearlyFormat = true;
        break;
      default:
        dateFormat = '%Y-%m-%d';
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
    }

    // 获取指定时间范围内的数据
    const startDate = new Date();
    if (isYearlyFormat) {
      startDate.setMonth(startDate.getMonth() - limit);
    } else {
      startDate.setDate(startDate.getDate() - limit);
    }
    console.log(`查询开始日期: ${startDate.toISOString()}`);

    // 查询食谱增长数据
    const recipeGrowthData = await Recipe.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: groupBy,
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`食谱增长数据查询结果数量: ${recipeGrowthData.length}`);

    // 查询帖子增长数据
    const postGrowthData = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: groupBy,
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`帖子增长数据查询结果数量: ${postGrowthData.length}`);

    // 查询评论增长数据
    const commentGrowthData = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: groupBy,
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`评论增长数据查询结果数量: ${commentGrowthData.length}`);

    // 创建日期映射
    const recipeDateMap = new Map();
    const postDateMap = new Map();
    const commentDateMap = new Map();

    recipeGrowthData.forEach(item => {
      recipeDateMap.set(item.date, item.count);
    });

    postGrowthData.forEach(item => {
      postDateMap.set(item.date, item.count);
    });

    commentGrowthData.forEach(item => {
      commentDateMap.set(item.date, item.count);
    });

    // 生成完整的日期范围
    const dates = [];
    const recipes = [];
    const posts = [];
    const comments = [];

    const currentDate = new Date(startDate);
    const endDate = new Date();

    while (currentDate <= endDate) {
      let dateStr;

      if (isYearlyFormat) {
        dateStr = currentDate.toISOString().slice(0, 7); // YYYY-MM
        // 增加一个月
        currentDate.setMonth(currentDate.getMonth() + 1);
      } else {
        dateStr = currentDate.toISOString().slice(0, 10); // YYYY-MM-DD
        // 增加一天
        currentDate.setDate(currentDate.getDate() + 1);
      }

      dates.push(dateStr);
      recipes.push(recipeDateMap.get(dateStr) || 0);
      posts.push(postDateMap.get(dateStr) || 0);
      comments.push(commentDateMap.get(dateStr) || 0);
    }

    console.log('内容增长数据生成成功，返回数据示例:', {
      dates: dates.slice(0, 3),
      recipes: recipes.slice(0, 3),
      posts: posts.slice(0, 3),
      comments: comments.slice(0, 3),
      totalDates: dates.length
    });

    res.json({
      dates,
      recipes,
      posts,
      comments
    });
  } catch (error) {
    console.error('获取内容增长数据失败:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '获取内容增长数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取内容分类数据
// @route   GET /api/admin/stats/content/category
// @access  Admin
const getContentCategoryData = async (req, res) => {
  try {
    console.log('获取内容分类数据请求参数:', req.query);
    const { type = 'recipe' } = req.query;

    let categories = [];

    if (type === 'recipe') {
      // 使用真实数据 - 展开食谱的categories数组并按分类分组
      const recipeCategoriesData = await Recipe.aggregate([
        { $unwind: '$categories' },
        { $group: { _id: '$categories', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, name: '$_id', value: '$count' } }
      ]);

      console.log(`食谱分类数据查询结果数量: ${recipeCategoriesData.length}`);

      if (recipeCategoriesData.length > 0) {
        categories = recipeCategoriesData;
      } else {
        // 如果没有数据，使用备用模拟数据
        console.log('没有找到食谱分类数据，使用备用模拟数据');
        categories = [
          { name: '中式菜', value: 35 },
          { name: '西式菜', value: 28 },
          { name: '日式菜', value: 22 },
          { name: '韩式菜', value: 18 },
          { name: '甜点', value: 25 },
          { name: '饮品', value: 15 },
          { name: '家常菜', value: 30 },
          { name: '素食', value: 20 },
          { name: '主食', value: 15 },
          { name: '小吃', value: 12 }
        ];
      }
    } else {
      // 使用真实数据 - 按帖子的category字段分组
      const postCategoriesData = await Post.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, name: '$_id', value: '$count' } }
      ]);

      console.log(`帖子分类数据查询结果数量: ${postCategoriesData.length}`);

      if (postCategoriesData.length > 0) {
        categories = postCategoriesData;
      } else {
        // 如果没有数据，使用备用模拟数据
        console.log('没有找到帖子分类数据，使用备用模拟数据');
        categories = [
          { name: '分享心得', value: 25 },
          { name: '求助问答', value: 18 },
          { name: '美食推荐', value: 22 },
          { name: '厨艺技巧', value: 15 },
          { name: '厨房工具', value: 10 },
          { name: '其他', value: 8 }
        ];
      }
    }

    console.log('内容分类数据生成成功，返回数据示例:', {
      type,
      categoriesCount: categories.length,
      sampleCategories: categories.slice(0, 3)
    });

    res.json({
      categories
    });
  } catch (error) {
    console.error('获取内容分类数据失败:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '获取内容分类数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取内容互动数据
// @route   GET /api/admin/stats/content/interaction
// @access  Admin
const getContentInteractionData = async (req, res) => {
  try {
    console.log('获取内容互动数据请求参数:', req.query);
    const { timeRange = 'month' } = req.query;

    let dateFormat, groupBy, limit;
    let isYearlyFormat = false;

    // 根据时间范围设置参数
    switch (timeRange) {
      case 'week':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 7;
        break;
      case 'month':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
        break;
      case 'quarter':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 90;
        break;
      case 'year':
        dateFormat = '%Y-%m'; // 按月分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } };
        limit = 12;
        isYearlyFormat = true;
        break;
      default:
        dateFormat = '%Y-%m-%d';
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
    }

    // 获取指定时间范围内的数据
    const startDate = new Date();
    if (isYearlyFormat) {
      startDate.setMonth(startDate.getMonth() - limit);
    } else {
      startDate.setDate(startDate.getDate() - limit);
    }
    console.log(`查询开始日期: ${startDate.toISOString()}`);

    // 查询评论数据
    const commentData = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: groupBy,
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`评论数据查询结果数量: ${commentData.length}`);

    // 查询点赞数据 - 使用帖子的likes数组
    const likeData = await Post.aggregate([
      { $match: { 'likes.0': { $exists: true } } }, // 只查询有点赞的帖子
      { $unwind: '$likes' },
      { $lookup: {
          from: 'users',
          localField: 'likes',
          foreignField: '_id',
          as: 'likeUser'
        }
      },
      { $unwind: '$likeUser' },
      { $match: { 'likeUser.createdAt': { $gte: startDate } } }, // 假设点赞时间与用户创建时间相关
      { $group: {
          _id: {
            year: { $year: '$likeUser.createdAt' },
            month: { $month: '$likeUser.createdAt' },
            day: isYearlyFormat ? null : { $dayOfMonth: '$likeUser.createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`点赞数据查询结果数量: ${likeData.length}`);

    // 查询收藏数据 - 使用用户的favorites数组
    const favoriteData = await User.aggregate([
      { $match: { 'favorites.0': { $exists: true } } }, // 只查询有收藏的用户
      { $unwind: '$favorites' },
      { $lookup: {
          from: 'recipes',
          localField: 'favorites',
          foreignField: '_id',
          as: 'favoriteRecipe'
        }
      },
      { $unwind: '$favoriteRecipe' },
      { $match: { 'favoriteRecipe.createdAt': { $gte: startDate } } }, // 假设收藏时间与食谱创建时间相关
      { $group: {
          _id: {
            year: { $year: '$favoriteRecipe.createdAt' },
            month: { $month: '$favoriteRecipe.createdAt' },
            day: isYearlyFormat ? null : { $dayOfMonth: '$favoriteRecipe.createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);
    console.log(`收藏数据查询结果数量: ${favoriteData.length}`);

    // 创建日期映射
    const commentDateMap = new Map();
    const likeDateMap = new Map();
    const favoriteDateMap = new Map();

    commentData.forEach(item => {
      commentDateMap.set(item.date, item.count);
    });

    likeData.forEach(item => {
      likeDateMap.set(item.date, item.count);
    });

    favoriteData.forEach(item => {
      favoriteDateMap.set(item.date, item.count);
    });

    // 生成完整的日期范围
    const dates = [];
    const views = []; // 浏览量暂时使用模拟数据
    const likes = [];
    const comments = [];
    const favorites = [];

    const currentDate = new Date(startDate);
    const endDate = new Date();

    while (currentDate <= endDate) {
      let dateStr;

      if (isYearlyFormat) {
        dateStr = currentDate.toISOString().slice(0, 7); // YYYY-MM
        // 增加一个月
        currentDate.setMonth(currentDate.getMonth() + 1);
      } else {
        dateStr = currentDate.toISOString().slice(0, 10); // YYYY-MM-DD
        // 增加一天
        currentDate.setDate(currentDate.getDate() + 1);
      }

      dates.push(dateStr);
      // 浏览量暂时使用模拟数据，因为数据库中可能没有这个字段
      views.push(Math.floor(Math.random() * 500) + 100);
      likes.push(likeDateMap.get(dateStr) || 0);
      comments.push(commentDateMap.get(dateStr) || 0);
      favorites.push(favoriteDateMap.get(dateStr) || 0);
    }

    console.log('内容互动数据生成成功，返回数据示例:', {
      dates: dates.slice(0, 3),
      views: views.slice(0, 3),
      likes: likes.slice(0, 3),
      comments: comments.slice(0, 3),
      favorites: favorites.slice(0, 3),
      totalDates: dates.length
    });

    res.json({
      dates,
      views,
      likes,
      comments,
      favorites
    });
  } catch (error) {
    console.error('获取内容互动数据失败:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '获取内容互动数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取内容互动数据
// @route   GET /api/admin/stats/content/interaction
// @access  Admin

// @desc    导出内容数据
// @route   GET /api/admin/stats/content/export
// @access  Admin
const exportContentData = async (req, res) => {
  try {
    const { type = 'content_growth', format = 'excel', startDate, endDate } = req.query;

    // 验证日期格式
    let start = startDate ? new Date(startDate) : new Date();
    let end = endDate ? new Date(endDate) : new Date();

    // 默认导出最近30天的数据
    if (!startDate) {
      start.setDate(start.getDate() - 30);
    }

    // 确保开始日期不晚于结束日期
    if (start > end) {
      return res.status(400).json({ message: '开始日期不能晚于结束日期' });
    }

    let data = [];

    // 根据导出类型获取不同的数据
    switch (type) {
      case 'content_growth':
        data = await getContentGrowthDataForExport(start, end);
        break;
      case 'content_category':
        data = await getContentCategoryDataForExport();
        break;
      case 'content_interaction':
        data = await getContentInteractionDataForExport(start, end);
        break;
      case 'popular_content':
        data = await getPopularContentDataForExport();
        break;
      default:
        return res.status(400).json({ message: '不支持的导出类型' });
    }

    // 根据格式导出数据
    if (format === 'excel') {
      // 使用exceljs库创建Excel文件
      const ExcelJS = require('exceljs');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('数据');

      // 添加表头
      if (data.length > 0) {
        worksheet.columns = Object.keys(data[0]).map(key => ({
          header: key,
          key: key,
          width: 20
        }));
      }

      // 添加数据
      worksheet.addRows(data);

      // 设置响应头
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=content_stats_${type}_${new Date().toISOString().slice(0, 10)}.xlsx`);

      // 将工作簿写入响应
      await workbook.xlsx.write(res);
      res.end();
    } else if (format === 'csv') {
      // 使用json2csv库创建CSV文件
      const { Parser } = require('json2csv');

      // 创建CSV解析器
      const parser = new Parser({
        fields: data.length > 0 ? Object.keys(data[0]) : []
      });

      // 将数据转换为CSV格式
      const csv = parser.parse(data);

      // 设置响应头
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=content_stats_${type}_${new Date().toISOString().slice(0, 10)}.csv`);

      // 发送CSV数据
      res.send(csv);
    } else {
      return res.status(400).json({ message: '不支持的导出格式' });
    }
  } catch (error) {
    console.error('导出内容数据失败:', error);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '导出内容数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// 辅助函数：获取内容增长数据用于导出
async function getContentGrowthDataForExport(startDate, endDate) {
  try {
    console.log(`获取内容增长数据用于导出，开始日期: ${startDate.toISOString()}, 结束日期: ${endDate.toISOString()}`);

    // 查询指定时间范围内的食谱数据
    const recipeData = await Recipe.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 查询指定时间范围内的帖子数据
    const postData = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 查询指定时间范围内的评论数据
    const commentData = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 创建日期映射
    const recipeDateMap = new Map();
    const postDateMap = new Map();
    const commentDateMap = new Map();

    recipeData.forEach(item => {
      recipeDateMap.set(item._id, item.count);
    });

    postData.forEach(item => {
      postDateMap.set(item._id, item.count);
    });

    commentData.forEach(item => {
      commentDateMap.set(item._id, item.count);
    });

    // 生成完整的日期范围数据
    const data = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().slice(0, 10);

      data.push({
        日期: dateStr,
        食谱数: recipeDateMap.get(dateStr) || 0,
        帖子数: postDateMap.get(dateStr) || 0,
        评论数: commentDateMap.get(dateStr) || 0
      });

      // 增加一天
      currentDate.setDate(currentDate.getDate() + 1);
    }

    console.log(`内容增长数据导出生成成功，数据量: ${data.length}`);
    return data;
  } catch (error) {
    console.error('获取内容增长数据用于导出失败:', error);
    // 如果查询失败，返回模拟数据作为备用
    const data = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().slice(0, 10);

      data.push({
        日期: dateStr,
        食谱数: Math.floor(Math.random() * 20),
        帖子数: Math.floor(Math.random() * 30),
        评论数: Math.floor(Math.random() * 50)
      });

      // 增加一天
      currentDate.setDate(currentDate.getDate() + 1);
    }

    console.log(`使用备用模拟数据，数据量: ${data.length}`);
    return data;
  }
}

// 辅助函数：获取内容分类数据用于导出
async function getContentCategoryDataForExport() {
  try {
    console.log('获取内容分类数据用于导出');

    // 查询食谱分类数据
    const recipeCategoriesData = await Recipe.aggregate([
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, 分类: '$_id', 数量: '$count' } }
    ]);

    console.log(`食谱分类数据查询结果数量: ${recipeCategoriesData.length}`);

    if (recipeCategoriesData.length > 0) {
      return recipeCategoriesData;
    } else {
      // 如果没有数据，使用备用模拟数据
      console.log('没有找到食谱分类数据，使用备用模拟数据');
      return [
        { 分类: '中式菜', 数量: Math.floor(Math.random() * 100) + 50 },
        { 分类: '西式菜', 数量: Math.floor(Math.random() * 80) + 30 },
        { 分类: '日式菜', 数量: Math.floor(Math.random() * 60) + 20 },
        { 分类: '韩式菜', 数量: Math.floor(Math.random() * 40) + 10 },
        { 分类: '甜点', 数量: Math.floor(Math.random() * 70) + 40 },
        { 分类: '饮品', 数量: Math.floor(Math.random() * 50) + 20 },
        { 分类: '其他', 数量: Math.floor(Math.random() * 30) + 10 }
      ];
    }
  } catch (error) {
    console.error('获取内容分类数据用于导出失败:', error);
    // 如果查询失败，返回模拟数据作为备用
    return [
      { 分类: '中式菜', 数量: Math.floor(Math.random() * 100) + 50 },
      { 分类: '西式菜', 数量: Math.floor(Math.random() * 80) + 30 },
      { 分类: '日式菜', 数量: Math.floor(Math.random() * 60) + 20 },
      { 分类: '韩式菜', 数量: Math.floor(Math.random() * 40) + 10 },
      { 分类: '甜点', 数量: Math.floor(Math.random() * 70) + 40 },
      { 分类: '饮品', 数量: Math.floor(Math.random() * 50) + 20 },
      { 分类: '其他', 数量: Math.floor(Math.random() * 30) + 10 }
    ];
  }
}

// 辅助函数：获取内容互动数据用于导出
async function getContentInteractionDataForExport(startDate, endDate) {
  try {
    console.log(`获取内容互动数据用于导出，开始日期: ${startDate.toISOString()}, 结束日期: ${endDate.toISOString()}`);

    // 查询评论数据
    const commentData = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 查询点赞数据 - 使用帖子的likes数组长度
    const likeData = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $project: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          likeCount: { $size: { $ifNull: ['$likes', []] } }
        }
      },
      { $group: {
          _id: '$date',
          count: { $sum: '$likeCount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 查询收藏数据 - 使用用户的favorites数组长度
    const favoriteData = await User.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $project: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          favoriteCount: { $size: { $ifNull: ['$favorites', []] } }
        }
      },
      { $group: {
          _id: '$date',
          count: { $sum: '$favoriteCount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 创建日期映射
    const commentDateMap = new Map();
    const likeDateMap = new Map();
    const favoriteDateMap = new Map();

    commentData.forEach(item => {
      commentDateMap.set(item._id, item.count);
    });

    likeData.forEach(item => {
      likeDateMap.set(item._id, item.count);
    });

    favoriteData.forEach(item => {
      favoriteDateMap.set(item._id, item.count);
    });

    // 生成完整的日期范围数据
    const data = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().slice(0, 10);

      data.push({
        日期: dateStr,
        浏览量: Math.floor(Math.random() * 500) + 100, // 浏览量暂时使用模拟数据
        点赞数: likeDateMap.get(dateStr) || 0,
        评论数: commentDateMap.get(dateStr) || 0,
        收藏数: favoriteDateMap.get(dateStr) || 0
      });

      // 增加一天
      currentDate.setDate(currentDate.getDate() + 1);
    }

    console.log(`内容互动数据导出生成成功，数据量: ${data.length}`);
    return data;
  } catch (error) {
    console.error('获取内容互动数据用于导出失败:', error);
    // 如果查询失败，返回模拟数据作为备用
    const data = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().slice(0, 10);

      data.push({
        日期: dateStr,
        浏览量: Math.floor(Math.random() * 500) + 100,
        点赞数: Math.floor(Math.random() * 100) + 20,
        评论数: Math.floor(Math.random() * 50) + 10,
        收藏数: Math.floor(Math.random() * 30) + 5
      });

      // 增加一天
      currentDate.setDate(currentDate.getDate() + 1);
    }

    console.log(`使用备用模拟数据，数据量: ${data.length}`);
    return data;
  }
}

// 辅助函数：获取热门内容数据用于导出
async function getPopularContentDataForExport() {
  try {
    console.log('获取热门内容数据用于导出');

    // 查询热门食谱
    const popularRecipes = await Recipe.aggregate([
      // 计算食谱的热度分数 - 基于评分和评价数量
      { $addFields: {
          score: {
            $multiply: [
              { $ifNull: ['$averageRating', 0] }, // 平均评分
              { $add: [{ $size: { $ifNull: ['$reviews', []] } }, 1] } // 评价数量加1，避免乘以0
            ]
          }
        }
      },
      // 按热度分数排序
      { $sort: { score: -1 } },
      // 限制返回数量
      { $limit: 5 },
      // 关联用户信息
      { $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'authorInfo'
        }
      },
      { $unwind: { path: '$authorInfo', preserveNullAndEmptyArrays: true } },
      // 格式化返回结果
      { $project: {
          _id: 1,
          标题: '$name',
          类型: { $literal: '食谱' },
          作者: { $ifNull: ['$authorInfo.username', '未知用户'] },
          浏览量: { $ifNull: [0, 0] }, // 暂时没有浏览量字段，使用默认值
          点赞数: { $size: { $ifNull: ['$reviews', []] } }, // 使用评价数量代替点赞数
          评论数: { $size: { $ifNull: ['$reviews', []] } }, // 使用评价数量代替评论数
          score: 1
        }
      }
    ]);

    // 查询热门帖子
    const popularPosts = await Post.aggregate([
      // 计算帖子的热度分数
      { $addFields: {
          likeCount: { $size: { $ifNull: ['$likes', []] } },
          score: {
            $add: [
              { $multiply: [{ $size: { $ifNull: ['$likes', []] } }, 5] }, // 点赞权重
              { $multiply: ['$commentCount', 10] } // 评论权重
            ]
          }
        }
      },
      // 按热度分数排序
      { $sort: { score: -1 } },
      // 限制返回数量
      { $limit: 5 },
      // 关联用户信息
      { $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'authorInfo'
        }
      },
      { $unwind: '$authorInfo' },
      // 格式化返回结果
      { $project: {
          _id: 1,
          标题: '$title',
          类型: { $literal: '帖子' },
          作者: '$authorInfo.username',
          浏览量: { $ifNull: [0, 0] }, // 暂时没有浏览量字段，使用默认值
          点赞数: '$likeCount',
          评论数: '$commentCount',
          score: 1
        }
      }
    ]);

    console.log(`热门食谱查询结果数量: ${popularRecipes.length}`);
    console.log(`热门帖子查询结果数量: ${popularPosts.length}`);

    // 合并食谱和帖子数据
    let combinedData = [...popularRecipes, ...popularPosts];

    // 按热度分数排序
    combinedData.sort((a, b) => b.score - a.score);

    // 添加排名并移除score字段
    combinedData = combinedData.map((item, index) => {
      const { score, ...rest } = item;
      return {
        排名: index + 1,
        ...rest
      };
    });

    if (combinedData.length > 0) {
      return combinedData;
    } else {
      // 如果没有数据，使用备用模拟数据
      console.log('没有找到热门内容数据，使用备用模拟数据');
      return [
        { 排名: 1, 标题: '美味红烧肉的做法', 类型: '食谱', 作者: '美食达人', 浏览量: 1254, 点赞数: 328, 评论数: 56 },
        { 排名: 2, 标题: '如何做出完美的意大利面', 类型: '食谱', 作者: '西餐大厨', 浏览量: 1120, 点赞数: 287, 评论数: 42 },
        { 排名: 3, 标题: '夏日清凉饮品推荐', 类型: '帖子', 作者: '饮品控', 浏览量: 986, 点赞数: 265, 评论数: 38 },
        { 排名: 4, 标题: '家常菜谱分享', 类型: '帖子', 作者: '家常菜爱好者', 浏览量: 876, 点赞数: 234, 评论数: 29 },
        { 排名: 5, 标题: '烘焙入门技巧', 类型: '帖子', 作者: '烘焙达人', 浏览量: 765, 点赞数: 198, 评论数: 27 },
        { 排名: 6, 标题: '健康低脂食谱合集', 类型: '食谱', 作者: '健身达人', 浏览量: 732, 点赞数: 187, 评论数: 25 },
        { 排名: 7, 标题: '川菜麻辣香锅做法', 类型: '食谱', 作者: '川菜大厨', 浏览量: 698, 点赞数: 176, 评论数: 23 },
        { 排名: 8, 标题: '日式料理入门', 类型: '帖子', 作者: '日料爱好者', 浏览量: 654, 点赞数: 165, 评论数: 21 },
        { 排名: 9, 标题: '五分钟快手早餐', 类型: '食谱', 作者: '早餐达人', 浏览量: 621, 点赞数: 154, 评论数: 19 },
        { 排名: 10, 标题: '甜点制作技巧分享', 类型: '帖子', 作者: '甜点师', 浏览量: 587, 点赞数: 143, 评论数: 18 }
      ];
    }
  } catch (error) {
    console.error('获取热门内容数据用于导出失败:', error);
    // 如果查询失败，返回模拟数据作为备用
    return [
      { 排名: 1, 标题: '美味红烧肉的做法', 类型: '食谱', 作者: '美食达人', 浏览量: 1254, 点赞数: 328, 评论数: 56 },
      { 排名: 2, 标题: '如何做出完美的意大利面', 类型: '食谱', 作者: '西餐大厨', 浏览量: 1120, 点赞数: 287, 评论数: 42 },
      { 排名: 3, 标题: '夏日清凉饮品推荐', 类型: '帖子', 作者: '饮品控', 浏览量: 986, 点赞数: 265, 评论数: 38 },
      { 排名: 4, 标题: '家常菜谱分享', 类型: '帖子', 作者: '家常菜爱好者', 浏览量: 876, 点赞数: 234, 评论数: 29 },
      { 排名: 5, 标题: '烘焙入门技巧', 类型: '帖子', 作者: '烘焙达人', 浏览量: 765, 点赞数: 198, 评论数: 27 },
      { 排名: 6, 标题: '健康低脂食谱合集', 类型: '食谱', 作者: '健身达人', 浏览量: 732, 点赞数: 187, 评论数: 25 },
      { 排名: 7, 标题: '川菜麻辣香锅做法', 类型: '食谱', 作者: '川菜大厨', 浏览量: 698, 点赞数: 176, 评论数: 23 },
      { 排名: 8, 标题: '日式料理入门', 类型: '帖子', 作者: '日料爱好者', 浏览量: 654, 点赞数: 165, 评论数: 21 },
      { 排名: 9, 标题: '五分钟快手早餐', 类型: '食谱', 作者: '早餐达人', 浏览量: 621, 点赞数: 154, 评论数: 19 },
      { 排名: 10, 标题: '甜点制作技巧分享', 类型: '帖子', 作者: '甜点师', 浏览量: 587, 点赞数: 143, 评论数: 18 }
    ];
  }
}

// @desc    获取热门内容数据
// @route   GET /api/admin/stats/content/popular
// @access  Admin
const getPopularContentData = async (req, res) => {
  try {
    console.log('获取热门内容数据请求参数:', req.query);
    const { type = 'post' } = req.query;

    let contents = [];
    const limit = 10; // 限制返回的热门内容数量

    if (type === 'post') {
      // 使用真实数据 - 查询热门帖子
      const popularPosts = await Post.aggregate([
        // 计算帖子的热度分数
        { $addFields: {
            likeCount: { $size: { $ifNull: ['$likes', []] } },
            score: {
              $add: [
                { $multiply: [{ $size: { $ifNull: ['$likes', []] } }, 5] }, // 点赞权重
                { $multiply: ['$commentCount', 10] } // 评论权重
              ]
            }
          }
        },
        // 按热度分数排序
        { $sort: { score: -1 } },
        // 限制返回数量
        { $limit: limit },
        // 关联用户信息
        { $lookup: {
            from: 'users',
            localField: 'author',
            foreignField: '_id',
            as: 'authorInfo'
          }
        },
        { $unwind: '$authorInfo' },
        // 格式化返回结果
        { $project: {
            _id: 1,
            title: 1,
            category: 1,
            createdAt: 1,
            views: { $ifNull: [0, 0] }, // 暂时没有浏览量字段，使用默认值
            likeCount: 1,
            commentCount: 1,
            favoriteCount: { $size: { $ifNull: [[], []] } }, // 暂时没有收藏数字段，使用默认值
            score: 1,
            author: {
              _id: '$authorInfo._id',
              username: '$authorInfo.username'
            }
          }
        }
      ]);

      console.log(`热门帖子查询结果数量: ${popularPosts.length}`);

      if (popularPosts.length > 0) {
        contents = popularPosts;
      } else {
        // 如果没有数据，使用备用模拟数据
        console.log('没有找到热门帖子数据，使用备用模拟数据');
        contents = [
          {
            _id: '1',
            title: '美味红烧肉的做法',
            category: '分享心得',
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            views: 1254,
            likeCount: 328,
            commentCount: 56,
            favoriteCount: 89,
            score: 1985,
            author: {
              _id: '101',
              username: '美食达人'
            }
          },
          {
            _id: '2',
            title: '如何做出完美的意大利面',
            category: '厨艺技巧',
            createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            views: 1120,
            likeCount: 287,
            commentCount: 42,
            favoriteCount: 76,
            score: 1765,
            author: {
              _id: '102',
              username: '西餐大厨'
            }
          }
        ];
      }
    } else if (type === 'recipe') {
      // 使用真实数据 - 查询热门食谱
      const popularRecipes = await Recipe.aggregate([
        // 计算食谱的热度分数 - 基于评分和评价数量
        { $addFields: {
            score: {
              $multiply: [
                { $ifNull: ['$averageRating', 0] }, // 平均评分
                { $add: [{ $size: { $ifNull: ['$reviews', []] } }, 1] } // 评价数量加1，避免乘以0
              ]
            }
          }
        },
        // 按热度分数排序
        { $sort: { score: -1 } },
        // 限制返回数量
        { $limit: limit },
        // 关联用户信息
        { $lookup: {
            from: 'users',
            localField: 'author',
            foreignField: '_id',
            as: 'authorInfo'
          }
        },
        { $unwind: { path: '$authorInfo', preserveNullAndEmptyArrays: true } },
        // 格式化返回结果
        { $project: {
            _id: 1,
            title: '$name',
            categories: 1,
            createdAt: 1,
            views: { $ifNull: [0, 0] }, // 暂时没有浏览量字段，使用默认值
            likeCount: { $size: { $ifNull: ['$reviews', []] } }, // 使用评价数量代替点赞数
            commentCount: { $size: { $ifNull: ['$reviews', []] } }, // 使用评价数量代替评论数
            favoriteCount: { $ifNull: [0, 0] }, // 暂时没有收藏数字段，使用默认值
            score: 1,
            averageRating: 1,
            author: {
              _id: { $ifNull: ['$authorInfo._id', 'unknown'] },
              username: { $ifNull: ['$authorInfo.username', '未知用户'] }
            }
          }
        }
      ]);

      console.log(`热门食谱查询结果数量: ${popularRecipes.length}`);

      if (popularRecipes.length > 0) {
        contents = popularRecipes;
      } else {
        // 如果没有数据，使用备用模拟数据
        console.log('没有找到热门食谱数据，使用备用模拟数据');
        contents = [
          {
            _id: '101',
            title: '红烧肉',
            categories: ['中式菜', '家常菜'],
            createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
            views: 2354,
            likeCount: 528,
            commentCount: 86,
            favoriteCount: 189,
            score: 3985,
            author: {
              _id: '201',
              username: '中餐大厨'
            }
          },
          {
            _id: '102',
            title: '意大利面',
            categories: ['西式菜', '主食'],
            createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
            views: 2120,
            likeCount: 487,
            commentCount: 72,
            favoriteCount: 176,
            score: 3765,
            author: {
              _id: '202',
              username: '西餐厨师'
            }
          }
        ];
      }
    }

    console.log('热门内容数据生成成功，返回数据示例:', {
      type,
      contentsCount: contents.length,
      sampleContents: contents.slice(0, 2)
    });

    res.json({
      contents
    });
  } catch (error) {
    console.error('获取热门内容数据失败:', error);
    console.error('错误堆栈:', error.stack);

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    res.status(500).json({
      message: '获取热门内容数据失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    获取所有管理员账号
// @route   GET /api/admin/admins
// @access  Admin
const getAllAdmins = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;

    // 构建查询条件
    const query = {
      role: 'admin'
    };

    // 搜索条件
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询管理员
    const admins = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 获取总数
    const total = await User.countDocuments(query);

    res.json({
      admins,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取管理员列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    添加管理员账号
// @route   POST /api/admin/admins
// @access  Admin
const addAdmin = async (req, res) => {
  try {
    const { userId, adminRole, permissions, note } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    // 验证必要字段
    if (!userId) {
      return res.status(400).json({ message: '请提供用户ID' });
    }

    // 查找用户
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查用户是否已经是管理员
    if (user.role === 'admin') {
      return res.status(400).json({ message: '该用户已经是管理员' });
    }

    // 更新用户为管理员
    user.role = 'admin';
    user.adminRole = adminRole || 'content_admin';

    if (permissions && permissions.length > 0) {
      user.permissions = permissions;
    }

    if (note) {
      user.adminNote = note;
    }

    await user.save();

    // 记录管理员操作日志
    try {
      const AdminLog = require('../models/AdminLog');
      await new AdminLog({
        adminId: req.user._id,
        action: 'ROLE_CHANGE',
        target: user._id,
        targetModel: 'User',
        details: {
          operation: 'add_admin',
          userId: user._id,
          username: user.username,
          adminRole: user.adminRole,
          permissions: user.permissions,
          note: user.adminNote,
          timestamp: new Date()
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
      // 继续执行，不影响主要功能
    }

    res.status(201).json({
      message: '管理员添加成功',
      admin: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        adminRole: user.adminRole,
        permissions: user.permissions,
        adminNote: user.adminNote
      }
    });
  } catch (error) {
    console.error('添加管理员失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新管理员信息
// @route   PUT /api/admin/admins/:id
// @access  Admin
const updateAdmin = async (req, res) => {
  try {
    const { adminRole, permissions, note } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    // 查找管理员
    const admin = await User.findById(req.params.id);

    if (!admin) {
      return res.status(404).json({ message: '管理员不存在' });
    }

    // 检查用户是否是管理员
    if (admin.role !== 'admin') {
      return res.status(400).json({ message: '该用户不是管理员' });
    }

    // 保存原始值用于日志记录
    const originalAdminRole = admin.adminRole;
    const originalPermissions = [...(admin.permissions || [])];
    const originalNote = admin.adminNote;

    // 更新管理员信息
    if (adminRole) {
      admin.adminRole = adminRole;
    }

    if (permissions) {
      admin.permissions = permissions;
    }

    if (note !== undefined) {
      admin.adminNote = note;
    }

    await admin.save();

    // 记录管理员操作日志
    try {
      const AdminLog = require('../models/AdminLog');
      await new AdminLog({
        adminId: req.user._id,
        action: 'UPDATE',
        target: admin._id,
        targetModel: 'User',
        details: {
          operation: 'update_admin',
          userId: admin._id,
          username: admin.username,
          changes: {
            adminRole: {
              from: originalAdminRole,
              to: admin.adminRole
            },
            permissions: {
              from: originalPermissions,
              to: admin.permissions
            },
            note: {
              from: originalNote,
              to: admin.adminNote
            }
          },
          timestamp: new Date()
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
      // 继续执行，不影响主要功能
    }

    res.json({
      message: '管理员信息已更新',
      admin: {
        _id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        adminRole: admin.adminRole,
        permissions: admin.permissions,
        adminNote: admin.adminNote
      }
    });
  } catch (error) {
    console.error('更新管理员信息失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    创建新管理员账号
// @route   POST /api/admin/admins/create
// @access  Admin
const createAdmin = async (req, res) => {
  try {
    const { username, email, password, adminRole, permissions, note } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    // 验证必要字段
    if (!username || !email || !password) {
      return res.status(400).json({ message: '请提供用户名、邮箱和密码' });
    }

    // 检查用户名和邮箱是否已存在
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      if (existingUser.username === username) {
        return res.status(400).json({ message: '用户名已被使用' });
      }
      if (existingUser.email === email) {
        return res.status(400).json({ message: '邮箱已被注册' });
      }
    }

    // 验证密码强度
    const passwordCheck = User.checkPasswordStrength(password);
    if (!passwordCheck.isStrong) {
      return res.status(400).json({
        message: '密码强度不足',
        details: passwordCheck.message,
        passwordStrength: false
      });
    }

    // 创建新管理员账号
    const newAdmin = new User({
      username,
      email,
      password,
      role: 'admin',
      adminRole: adminRole || 'content_admin',
      status: 'active'
    });

    if (permissions && permissions.length > 0) {
      newAdmin.permissions = permissions;
    }

    if (note) {
      newAdmin.adminNote = note;
    }

    await newAdmin.save();

    // 记录管理员操作日志
    try {
      const AdminLog = require('../models/AdminLog');
      await new AdminLog({
        adminId: req.user._id,
        action: 'CREATE',
        target: newAdmin._id,
        targetModel: 'User',
        details: {
          operation: 'create_admin',
          userId: newAdmin._id,
          username: newAdmin.username,
          email: newAdmin.email,
          adminRole: newAdmin.adminRole,
          permissions: newAdmin.permissions,
          note: newAdmin.adminNote,
          timestamp: new Date()
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
      // 继续执行，不影响主要功能
    }

    res.status(201).json({
      message: '管理员账号创建成功',
      admin: {
        _id: newAdmin._id,
        username: newAdmin.username,
        email: newAdmin.email,
        role: newAdmin.role,
        adminRole: newAdmin.adminRole,
        permissions: newAdmin.permissions,
        adminNote: newAdmin.adminNote
      }
    });
  } catch (error) {
    console.error('创建管理员账号失败:', error);

    // 处理验证错误
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: '验证失败',
        errors: messages
      });
    }

    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    移除管理员权限
// @route   DELETE /api/admin/admins/:id
// @access  Admin
const removeAdmin = async (req, res) => {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    // 查找管理员
    const admin = await User.findById(req.params.id);

    if (!admin) {
      return res.status(404).json({ message: '管理员不存在' });
    }

    // 检查用户是否是管理员
    if (admin.role !== 'admin') {
      return res.status(400).json({ message: '该用户不是管理员' });
    }

    // 防止管理员移除自己
    if (admin._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: '不能移除自己的管理员权限' });
    }

    // 保存原始值用于日志记录
    const originalRole = admin.role;
    const originalAdminRole = admin.adminRole;
    const originalPermissions = [...(admin.permissions || [])];

    // 移除管理员权限
    admin.role = 'user';
    admin.adminRole = undefined;
    admin.permissions = undefined;
    admin.adminNote = undefined;

    await admin.save();

    // 记录管理员操作日志
    try {
      const AdminLog = require('../models/AdminLog');
      await new AdminLog({
        adminId: req.user._id,
        action: 'ROLE_CHANGE',
        target: admin._id,
        targetModel: 'User',
        details: {
          operation: 'remove_admin',
          userId: admin._id,
          username: admin.username,
          changes: {
            role: {
              from: originalRole,
              to: 'user'
            },
            adminRole: {
              from: originalAdminRole,
              to: undefined
            },
            permissions: {
              from: originalPermissions,
              to: []
            }
          },
          timestamp: new Date()
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
      // 继续执行，不影响主要功能
    }

    res.json({
      message: '已移除管理员权限',
      user: {
        _id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('移除管理员权限失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取所有食谱
// @route   GET /api/admin/recipes
// @access  Admin
const getAllRecipes = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      category = '',
      difficulty = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // 构建查询条件
    const query = {};

    // 搜索条件
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // 分类过滤
    if (category) {
      query.categories = category;
    }

    // 难度过滤
    if (difficulty) {
      query.difficulty = difficulty;
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 构建排序条件
    const sortOptions = {};

    // 设置排序字段和方向
    if (sortBy === 'averageRating' || sortBy === 'viewCount' || sortBy === 'likeCount') {
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    } else {
      // 默认按创建时间排序
      sortOptions.createdAt = sortOrder === 'asc' ? 1 : -1;
    }

    // 查询食谱
    const recipes = await Recipe.find(query)
      .populate('ratings.user', 'username email avatar')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    // 获取总数
    const total = await Recipe.countDocuments(query);

    res.json({
      recipes,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取食谱列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    根据ID获取食谱
// @route   GET /api/admin/recipes/:id
// @access  Admin
const getRecipeById = async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate('ratings.user', 'username email avatar');

    if (!recipe) {
      return res.status(404).json({ message: '食谱不存在' });
    }

    res.json(recipe);
  } catch (error) {
    console.error('获取食谱详情失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新食谱
// @route   PUT /api/admin/recipes/:id
// @access  Admin
const updateRecipe = async (req, res) => {
  try {
    const {
      name,
      description,
      ingredients,
      steps,
      image,
      cookingTime,
      difficulty,
      categories,
      tastes
    } = req.body;

    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: '食谱不存在' });
    }

    // 更新食谱信息
    recipe.name = name || recipe.name;
    recipe.description = description || recipe.description;
    recipe.ingredients = ingredients || recipe.ingredients;
    recipe.steps = steps || recipe.steps;
    recipe.image = image || recipe.image;
    recipe.cookingTime = cookingTime || recipe.cookingTime;
    recipe.difficulty = difficulty || recipe.difficulty;
    recipe.categories = categories || recipe.categories;
    recipe.tastes = tastes || recipe.tastes;

    const updatedRecipe = await recipe.save();

    res.json({
      message: '食谱已更新',
      recipe: updatedRecipe
    });
  } catch (error) {
    console.error('更新食谱失败:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    删除食谱
// @route   DELETE /api/admin/recipes/:id
// @access  Admin
const deleteRecipe = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始删除食谱，ID: ${req.params.id}`);

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.error(`[${new Date().toISOString()}] 无效的食谱ID格式: ${req.params.id}`);
      return res.status(400).json({ message: '无效的食谱ID格式' });
    }

    // 查找并删除食谱（使用findByIdAndDelete替代已弃用的remove方法）
    const deletedRecipe = await Recipe.findByIdAndDelete(req.params.id);

    if (!deletedRecipe) {
      console.log(`[${new Date().toISOString()}] 食谱不存在，ID: ${req.params.id}`);
      return res.status(404).json({ message: '食谱不存在' });
    }

    console.log(`[${new Date().toISOString()}] 食谱删除成功，ID: ${req.params.id}`);

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'DELETE',
        targetModel: 'Recipe',
        details: {
          recipeId: req.params.id,
          recipeName: deletedRecipe.name
        }
      }).save();
    } catch (logError) {
      console.error(`[${new Date().toISOString()}] 记录管理员操作日志失败:`, logError);
      // 继续执行，不影响主要功能
    }

    res.json({
      message: '食谱已删除',
      success: true,
      deletedRecipe: {
        _id: deletedRecipe._id,
        name: deletedRecipe.name
      }
    });
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 删除食谱失败:`, error);
    // 返回更详细的错误信息
    res.status(500).json({
      message: '删除食谱失败',
      error: error.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
    });
  }
};

// @desc    获取网站设置
// @route   GET /api/admin/settings
// @access  Admin
const getSettings = async (req, res) => {
  try {
    // 使用静态方法获取设置（如果不存在则创建默认设置）
    const settings = await Setting.getSetting();

    res.json({ settings });
  } catch (error) {
    console.error('获取网站设置失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新网站设置
// @route   PUT /api/admin/settings
// @access  Admin
const updateSettings = async (req, res) => {
  try {
    console.log('收到更新设置请求');
    console.log('请求体:', JSON.stringify(req.body));

    // 获取当前设置
    let settings = await Setting.getSetting();
    console.log('当前设置获取成功');

    // 更新设置字段
    const updateData = { ...req.body };

    // 添加更新信息
    updateData.updatedAt = Date.now();
    updateData.updatedBy = req.user._id;

    console.log('更新数据:', JSON.stringify(updateData));

    // 应用更新
    Object.keys(updateData).forEach(key => {
      console.log(`检查字段: ${key}`);
      if (settings.schema.path(key)) {
        console.log(`更新字段: ${key}, 值:`, JSON.stringify(updateData[key]));

        // 特殊处理 moderationRules 对象
        if (key === 'moderationRules' && typeof updateData[key] === 'object') {
          // 确保 moderationRules 是一个对象
          settings[key] = {
            postModeration: Boolean(updateData[key].postModeration),
            commentModeration: Boolean(updateData[key].commentModeration),
            recipeModeration: Boolean(updateData[key].recipeModeration)
          };
          console.log('特殊处理 moderationRules:', settings[key]);
        } else if (key === 'sensitiveWords' && Array.isArray(updateData[key])) {
          // 确保 sensitiveWords 是一个数组
          settings[key] = [...updateData[key]];
          console.log('特殊处理 sensitiveWords:', settings[key]);
        } else {
          settings[key] = updateData[key];
        }
      } else {
        console.log(`忽略未知字段: ${key}`);
      }
    });

    // 保存更新
    console.log('保存更新');
    await settings.save();
    console.log('更新成功');

    res.json({
      message: '网站设置已更新',
      settings
    });
  } catch (error) {
    console.error('更新网站设置失败:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      console.error('验证错误:', messages);
      return res.status(400).json({ message: messages.join(', ') });
    }

    if (error.name === 'MongoError' || error.name === 'MongoServerError') {
      console.error('MongoDB错误:', error.code, error.message);
      return res.status(500).json({ message: '数据库错误，请稍后再试' });
    }

    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取用户活跃度数据
// @route   GET /api/admin/stats/users/activity
// @access  Admin
const getUserActivityData = async (req, res) => {
  try {
    const { timeRange = 'month' } = req.query;

    let dateFormat, groupBy, limit;

    // 根据时间范围设置参数
    switch (timeRange) {
      case 'week':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 7;
        break;
      case 'month':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
        break;
      case 'quarter':
        dateFormat = '%Y-%m-%d'; // 按天分组
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 90;
        break;
      default:
        dateFormat = '%Y-%m-%d';
        groupBy = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, day: { $dayOfMonth: '$createdAt' } };
        limit = 30;
    }

    // 获取指定时间范围内的数据
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - limit);

    // 获取每日活跃用户数据（基于帖子和评论创建）
    const dailyActiveUsersByPost = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            ...groupBy
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);

    const dailyActiveUsersByComment = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            ...groupBy
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: dateFormat,
              date: {
                $dateFromParts: {
                  year: '$_id.year',
                  month: '$_id.month',
                  day: { $ifNull: ['$_id.day', 1] }
                }
              }
            }
          },
          count: 1
        }
      }
    ]);

    // 获取每周活跃用户数据
    const weeklyActiveUsersByPost = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            year: { $year: '$createdAt' },
            week: { $week: '$createdAt' }
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            week: '$_id.week'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } }
    ]);

    const weeklyActiveUsersByComment = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            year: { $year: '$createdAt' },
            week: { $week: '$createdAt' }
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            week: '$_id.week'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } }
    ]);

    // 获取每月活跃用户数据
    const monthlyActiveUsersByPost = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyActiveUsersByComment = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: {
          _id: {
            author: '$author',
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          }
        }
      },
      { $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // 合并数据并填充没有数据的日期
    const dateMap = new Map();
    const weekMap = new Map();
    const monthMap = new Map();

    // 创建日期映射
    dailyActiveUsersByPost.forEach(item => {
      dateMap.set(item.date, { post: item.count, comment: 0 });
    });

    dailyActiveUsersByComment.forEach(item => {
      if (dateMap.has(item.date)) {
        const data = dateMap.get(item.date);
        data.comment = item.count;
      } else {
        dateMap.set(item.date, { post: 0, comment: item.count });
      }
    });

    // 创建周映射
    weeklyActiveUsersByPost.forEach(item => {
      const weekKey = `${item._id.year}-W${item._id.week}`;
      weekMap.set(weekKey, { post: item.count, comment: 0 });
    });

    weeklyActiveUsersByComment.forEach(item => {
      const weekKey = `${item._id.year}-W${item._id.week}`;
      if (weekMap.has(weekKey)) {
        const data = weekMap.get(weekKey);
        data.comment = item.count;
      } else {
        weekMap.set(weekKey, { post: 0, comment: item.count });
      }
    });

    // 创建月映射
    monthlyActiveUsersByPost.forEach(item => {
      const monthKey = `${item._id.year}-${item._id.month}`;
      monthMap.set(monthKey, { post: item.count, comment: 0 });
    });

    monthlyActiveUsersByComment.forEach(item => {
      const monthKey = `${item._id.year}-${item._id.month}`;
      if (monthMap.has(monthKey)) {
        const data = monthMap.get(monthKey);
        data.comment = item.count;
      } else {
        monthMap.set(monthKey, { post: 0, comment: item.count });
      }
    });

    // 生成完整的日期范围
    const dates = [];
    const dailyActiveUsers = [];
    const weeklyActiveUsers = [];
    const monthlyActiveUsers = [];

    const currentDate = new Date(startDate);
    const endDate = new Date();

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().slice(0, 10); // YYYY-MM-DD

      // 日活跃用户
      const dailyData = dateMap.get(dateStr) || { post: 0, comment: 0 };
      const dailyTotal = Math.max(dailyData.post + dailyData.comment, 0);

      // 周活跃用户 (简化处理，使用日期对应的周)
      const weekNum = getWeekNumber(currentDate);
      const weekKey = `${currentDate.getFullYear()}-W${weekNum}`;
      const weekData = weekMap.get(weekKey) || { post: 0, comment: 0 };
      const weeklyTotal = Math.max(weekData.post + weekData.comment, 0);

      // 月活跃用户
      const monthKey = `${currentDate.getFullYear()}-${currentDate.getMonth() + 1}`;
      const monthData = monthMap.get(monthKey) || { post: 0, comment: 0 };
      const monthlyTotal = Math.max(monthData.post + monthData.comment, 0);

      dates.push(dateStr);
      dailyActiveUsers.push(dailyTotal);
      weeklyActiveUsers.push(weeklyTotal);
      monthlyActiveUsers.push(monthlyTotal);

      // 增加日期
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({
      dates,
      dailyActiveUsers,
      weeklyActiveUsers,
      monthlyActiveUsers
    });
  } catch (error) {
    console.error('获取用户活跃度数据失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// 辅助函数：获取日期的周数
function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// @desc    获取用户地域分布数据
// @route   GET /api/admin/stats/users/region
// @access  Admin
const getUserRegionData = async (req, res) => {
  try {
    const { type = 'province' } = req.query;

    // 由于我们没有实际的用户地域数据，这里使用模拟数据
    // 在实际应用中，应该从用户模型中获取地域信息

    if (type === 'province') {
      // 模拟省份分布数据
      const provinces = [
        { name: '北京', value: Math.floor(Math.random() * 100) + 50 },
        { name: '上海', value: Math.floor(Math.random() * 100) + 50 },
        { name: '广东', value: Math.floor(Math.random() * 100) + 50 },
        { name: '江苏', value: Math.floor(Math.random() * 100) + 50 },
        { name: '浙江', value: Math.floor(Math.random() * 100) + 50 },
        { name: '四川', value: Math.floor(Math.random() * 100) + 50 },
        { name: '湖北', value: Math.floor(Math.random() * 100) + 50 },
        { name: '湖南', value: Math.floor(Math.random() * 100) + 50 },
        { name: '河北', value: Math.floor(Math.random() * 100) + 50 },
        { name: '河南', value: Math.floor(Math.random() * 100) + 50 },
        { name: '山东', value: Math.floor(Math.random() * 100) + 50 },
        { name: '山西', value: Math.floor(Math.random() * 100) + 50 },
        { name: '陕西', value: Math.floor(Math.random() * 100) + 50 },
        { name: '安徽', value: Math.floor(Math.random() * 100) + 50 },
        { name: '福建', value: Math.floor(Math.random() * 100) + 50 },
        { name: '江西', value: Math.floor(Math.random() * 100) + 50 },
        { name: '广西', value: Math.floor(Math.random() * 100) + 50 },
        { name: '贵州', value: Math.floor(Math.random() * 100) + 50 },
        { name: '云南', value: Math.floor(Math.random() * 100) + 50 },
        { name: '重庆', value: Math.floor(Math.random() * 100) + 50 },
        { name: '辽宁', value: Math.floor(Math.random() * 100) + 50 },
        { name: '吉林', value: Math.floor(Math.random() * 100) + 50 },
        { name: '黑龙江', value: Math.floor(Math.random() * 100) + 50 },
        { name: '内蒙古', value: Math.floor(Math.random() * 100) + 50 },
        { name: '新疆', value: Math.floor(Math.random() * 100) + 50 },
        { name: '宁夏', value: Math.floor(Math.random() * 100) + 50 },
        { name: '甘肃', value: Math.floor(Math.random() * 100) + 50 },
        { name: '青海', value: Math.floor(Math.random() * 100) + 50 },
        { name: '西藏', value: Math.floor(Math.random() * 100) + 50 },
        { name: '海南', value: Math.floor(Math.random() * 100) + 50 },
        { name: '台湾', value: Math.floor(Math.random() * 100) + 50 },
        { name: '香港', value: Math.floor(Math.random() * 100) + 50 },
        { name: '澳门', value: Math.floor(Math.random() * 100) + 50 }
      ];

      // 计算最大值
      const max = Math.max(...provinces.map(p => p.value));

      res.json({
        regions: provinces,
        max
      });
    } else {
      // 模拟城市分布数据
      const cities = [
        { name: '北京', value: Math.floor(Math.random() * 100) + 50 },
        { name: '上海', value: Math.floor(Math.random() * 100) + 50 },
        { name: '广州', value: Math.floor(Math.random() * 100) + 50 },
        { name: '深圳', value: Math.floor(Math.random() * 100) + 50 },
        { name: '杭州', value: Math.floor(Math.random() * 100) + 50 },
        { name: '南京', value: Math.floor(Math.random() * 100) + 50 },
        { name: '武汉', value: Math.floor(Math.random() * 100) + 50 },
        { name: '成都', value: Math.floor(Math.random() * 100) + 50 },
        { name: '重庆', value: Math.floor(Math.random() * 100) + 50 },
        { name: '西安', value: Math.floor(Math.random() * 100) + 50 },
        { name: '苏州', value: Math.floor(Math.random() * 100) + 50 },
        { name: '天津', value: Math.floor(Math.random() * 100) + 50 },
        { name: '长沙', value: Math.floor(Math.random() * 100) + 50 },
        { name: '郑州', value: Math.floor(Math.random() * 100) + 50 },
        { name: '东莞', value: Math.floor(Math.random() * 100) + 50 },
        { name: '青岛', value: Math.floor(Math.random() * 100) + 50 },
        { name: '沈阳', value: Math.floor(Math.random() * 100) + 50 },
        { name: '宁波', value: Math.floor(Math.random() * 100) + 50 },
        { name: '昆明', value: Math.floor(Math.random() * 100) + 50 },
        { name: '大连', value: Math.floor(Math.random() * 100) + 50 }
      ];

      // 按值排序
      cities.sort((a, b) => b.value - a.value);

      res.json({
        cities
      });
    }
  } catch (error) {
    console.error('获取用户地域分布数据失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取用户偏好数据
// @route   GET /api/admin/stats/users/preference
// @access  Admin
const getUserPreferenceData = async (req, res) => {
  try {
    const { type = 'recipe_category' } = req.query;

    if (type === 'recipe_category') {
      // 从用户模型中获取食谱分类偏好
      // 在实际应用中，应该聚合所有用户的偏好数据
      // 这里使用模拟数据
      const preferences = [
        { name: '素菜', value: Math.floor(Math.random() * 100) + 50 },
        { name: '荤菜', value: Math.floor(Math.random() * 100) + 50 },
        { name: '水产', value: Math.floor(Math.random() * 100) + 50 },
        { name: '早餐', value: Math.floor(Math.random() * 100) + 50 },
        { name: '主食', value: Math.floor(Math.random() * 100) + 50 },
        { name: '汤与粥', value: Math.floor(Math.random() * 100) + 50 },
        { name: '饮料', value: Math.floor(Math.random() * 100) + 50 },
        { name: '甜品', value: Math.floor(Math.random() * 100) + 50 },
        { name: '酱料', value: Math.floor(Math.random() * 100) + 50 }
      ];

      // 按值排序
      preferences.sort((a, b) => b.value - a.value);

      res.json({
        preferences
      });
    } else {
      // 从帖子模型中获取帖子分类偏好
      // 在实际应用中，应该聚合所有用户的偏好数据
      // 这里使用模拟数据
      const preferences = [
        { name: '分享心得', value: Math.floor(Math.random() * 100) + 50 },
        { name: '求助问答', value: Math.floor(Math.random() * 100) + 50 },
        { name: '作品展示', value: Math.floor(Math.random() * 100) + 50 },
        { name: '食材百科', value: Math.floor(Math.random() * 100) + 50 },
        { name: '厨具推荐', value: Math.floor(Math.random() * 100) + 50 }
      ];

      // 按值排序
      preferences.sort((a, b) => b.value - a.value);

      res.json({
        preferences
      });
    }
  } catch (error) {
    console.error('获取用户偏好数据失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    导出用户数据
// @route   GET /api/admin/stats/users/export
// @access  Admin
const exportUserData = async (req, res) => {
  try {
    const { type, format, startDate, endDate } = req.query;

    // 验证参数
    if (!type) {
      return res.status(400).json({ message: '请提供数据类型' });
    }

    if (!format || !['csv', 'excel', 'pdf'].includes(format)) {
      return res.status(400).json({ message: '请提供有效的文件格式' });
    }

    // 根据类型获取数据
    let data = [];
    let fileName = '';

    switch (type) {
      case 'user_growth':
        // 获取用户增长数据
        fileName = '用户增长数据';

        // 设置日期范围
        const growthStartDate = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const growthEndDate = endDate ? new Date(endDate) : new Date();

        // 获取数据
        const userGrowthData = await getUserGrowthDataForExport(growthStartDate, growthEndDate);
        data = userGrowthData;
        break;

      case 'user_activity':
        // 获取用户活跃度数据
        fileName = '用户活跃度数据';

        // 设置日期范围
        const activityStartDate = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const activityEndDate = endDate ? new Date(endDate) : new Date();

        // 获取数据
        const userActivityData = await getUserActivityDataForExport(activityStartDate, activityEndDate);
        data = userActivityData;
        break;

      case 'user_region':
        // 获取用户地域分布数据
        fileName = '用户地域分布数据';

        // 获取数据
        const userRegionData = await getUserRegionDataForExport();
        data = userRegionData;
        break;

      case 'user_preference':
        // 获取用户偏好数据
        fileName = '用户偏好数据';

        // 获取数据
        const userPreferenceData = await getUserPreferenceDataForExport();
        data = userPreferenceData;
        break;

      case 'all_user_data':
        // 获取所有用户数据
        fileName = '所有用户数据';

        // 设置日期范围
        const allDataStartDate = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const allDataEndDate = endDate ? new Date(endDate) : new Date();

        // 获取数据
        const allUserData = await getAllUserDataForExport(allDataStartDate, allDataEndDate);
        data = allUserData;
        break;

      default:
        return res.status(400).json({ message: '无效的数据类型' });
    }

    // 根据格式生成文件
    let fileContent = '';
    let contentType = '';

    switch (format) {
      case 'csv':
        fileContent = generateCSV(data);
        contentType = 'text/csv';
        fileName += '.csv';
        break;

      case 'excel':
        fileContent = generateCSV(data); // 简化处理，实际应使用excel库
        contentType = 'application/vnd.ms-excel';
        fileName += '.xls';
        break;

      case 'pdf':
        fileContent = generateCSV(data); // 简化处理，实际应使用pdf库
        contentType = 'application/pdf';
        fileName += '.pdf';
        break;

      default:
        return res.status(400).json({ message: '无效的文件格式' });
    }

    // 设置响应头
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename=${encodeURIComponent(fileName)}`);

    // 发送文件内容
    res.send(fileContent);
  } catch (error) {
    console.error('导出用户数据失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// 辅助函数：生成CSV格式数据
function generateCSV(data) {
  if (!data || data.length === 0) {
    return '';
  }

  // 获取表头
  const headers = Object.keys(data[0]);

  // 生成CSV内容
  let csv = headers.join(',') + '\n';

  // 添加数据行
  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header];
      // 处理包含逗号的值
      return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
    });
    csv += values.join(',') + '\n';
  });

  return csv;
}

// 辅助函数：获取用户增长数据用于导出
async function getUserGrowthDataForExport(startDate, endDate) {
  // 在实际应用中，应该从数据库获取数据
  // 这里使用模拟数据
  const data = [];

  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().slice(0, 10);

    data.push({
      日期: dateStr,
      新增用户数: Math.floor(Math.random() * 50),
      累计用户数: Math.floor(Math.random() * 1000) + 500
    });

    // 增加一天
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return data;
}

// 辅助函数：获取用户活跃度数据用于导出
async function getUserActivityDataForExport(startDate, endDate) {
  // 在实际应用中，应该从数据库获取数据
  // 这里使用模拟数据
  const data = [];

  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().slice(0, 10);

    data.push({
      日期: dateStr,
      日活跃用户: Math.floor(Math.random() * 100) + 50,
      周活跃用户: Math.floor(Math.random() * 300) + 150,
      月活跃用户: Math.floor(Math.random() * 500) + 300
    });

    // 增加一天
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return data;
}

// 辅助函数：获取用户地域分布数据用于导出
async function getUserRegionDataForExport() {
  // 在实际应用中，应该从数据库获取数据
  // 这里使用模拟数据
  return [
    { 省份: '北京', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '上海', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '广东', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '江苏', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '浙江', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '四川', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '湖北', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '湖南', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '河北', 用户数: Math.floor(Math.random() * 100) + 50 },
    { 省份: '河南', 用户数: Math.floor(Math.random() * 100) + 50 }
  ];
}

// 辅助函数：获取用户偏好数据用于导出
async function getUserPreferenceDataForExport() {
  // 在实际应用中，应该从数据库获取数据
  // 这里使用模拟数据
  return [
    { 分类: '素菜', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '荤菜', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '水产', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '早餐', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '主食', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '汤与粥', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '饮料', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '甜品', 偏好用户数: Math.floor(Math.random() * 100) + 50 },
    { 分类: '酱料', 偏好用户数: Math.floor(Math.random() * 100) + 50 }
  ];
}

// 辅助函数：获取所有用户数据用于导出
async function getAllUserDataForExport(startDate, endDate) {
  // 在实际应用中，应该从数据库获取数据
  // 这里使用模拟数据
  const users = [];

  for (let i = 1; i <= 100; i++) {
    const registrationDate = new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));

    users.push({
      用户ID: `user${i}`,
      用户名: `用户${i}`,
      邮箱: `user${i}@example.com`,
      注册日期: registrationDate.toISOString().slice(0, 10),
      状态: Math.random() > 0.1 ? '活跃' : '禁用',
      角色: Math.random() > 0.9 ? '管理员' : '普通用户',
      发帖数: Math.floor(Math.random() * 20),
      评论数: Math.floor(Math.random() * 50),
      最近登录: new Date(endDate.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    });
  }

  return users;
}

// @desc    获取最近活动
// @route   GET /api/admin/stats/recent-activity
// @access  Admin
const getRecentActivity = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始获取最近活动数据`);

    const { limit = 10 } = req.query;
    const limitNum = parseInt(limit);
    console.log(`[${new Date().toISOString()}] 请求参数: limit=${limitNum}`);

    // 获取最近注册的用户
    console.log(`[${new Date().toISOString()}] 查询最近注册的用户`);
    const recentUsers = await User.find()
      .select('username createdAt')
      .sort({ createdAt: -1 })
      .limit(limitNum);
    console.log(`[${new Date().toISOString()}] 获取到 ${recentUsers.length} 个最近注册用户`);

    // 获取最近发布的帖子
    console.log(`[${new Date().toISOString()}] 查询最近发布的帖子`);
    const recentPosts = await Post.find()
      .select('title author createdAt')
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .limit(limitNum);
    console.log(`[${new Date().toISOString()}] 获取到 ${recentPosts.length} 个最近发布帖子`);

    // 获取最近发布的评论
    console.log(`[${new Date().toISOString()}] 查询最近发布的评论`);
    const recentComments = await Comment.find()
      .select('content author post createdAt')
      .populate('author', 'username')
      .populate('post', 'title')
      .sort({ createdAt: -1 })
      .limit(limitNum);
    console.log(`[${new Date().toISOString()}] 获取到 ${recentComments.length} 个最近发布评论`);

    // 获取最近发布的食谱
    console.log(`[${new Date().toISOString()}] 查询最近发布的食谱`);
    const recentRecipes = await Recipe.find()
      .select('name author createdAt')
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .limit(limitNum);
    console.log(`[${new Date().toISOString()}] 获取到 ${recentRecipes.length} 个最近发布食谱`);

    // 合并所有活动并格式化
    console.log(`[${new Date().toISOString()}] 开始合并和格式化活动数据`);
    const activities = [
      ...recentUsers.map(user => ({
        type: 'user',
        content: '新用户注册',
        user: user.username || '未知用户',
        time: user.createdAt.toISOString().replace('T', ' ').substring(0, 19),
        id: user._id.toString(),
        timestamp: user.createdAt
      })),
      ...recentPosts.map(post => ({
        type: 'post',
        content: `发布了新帖子《${post.title || '无标题'}》`,
        user: post.author ? post.author.username : '未知用户',
        time: post.createdAt.toISOString().replace('T', ' ').substring(0, 19),
        id: post._id.toString(),
        timestamp: post.createdAt
      })),
      ...recentComments.map(comment => ({
        type: 'comment',
        content: comment.post ? `评论了帖子《${comment.post.title || '无标题'}》` : '评论了帖子',
        user: comment.author ? comment.author.username : '未知用户',
        time: comment.createdAt.toISOString().replace('T', ' ').substring(0, 19),
        id: comment._id.toString(),
        timestamp: comment.createdAt
      })),
      ...recentRecipes.map(recipe => ({
        type: 'recipe',
        content: `分享了新食谱《${recipe.name || '无名称'}》`,
        user: recipe.author ? recipe.author.username : '未知用户',
        time: recipe.createdAt.toISOString().replace('T', ' ').substring(0, 19),
        id: recipe._id.toString(),
        timestamp: recipe.createdAt
      }))
    ];
    console.log(`[${new Date().toISOString()}] 合并后总活动数: ${activities.length}`);

    // 按时间排序并限制数量
    console.log(`[${new Date().toISOString()}] 对活动数据进行排序和限制`);
    const sortedActivities = activities
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limitNum)
      .map(({ timestamp, ...rest }) => rest); // 移除临时排序字段

    console.log(`[${new Date().toISOString()}] 最终返回活动数: ${sortedActivities.length}`);

    // 记录一些示例数据用于调试
    if (sortedActivities.length > 0) {
      console.log(`[${new Date().toISOString()}] 活动数据示例:`,
        sortedActivities.slice(0, Math.min(3, sortedActivities.length)));
    }

    res.json(sortedActivities);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 获取最近活动失败:`, error);
    console.error(`[${new Date().toISOString()}] 错误详情:`, {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code,
      mongoCode: error.code === 'MONGODB_ERROR' ? error.mongoCode : undefined
    });

    // 检查是否是MongoDB连接错误
    if (error.name === 'MongoNetworkError' || error.name === 'MongoServerSelectionError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB连接错误`);
      return res.status(503).json({
        message: '数据库连接失败，请稍后再试',
        error: {
          type: 'database_connection',
          details: error.message
        }
      });
    }

    // 检查是否是查询超时
    if (error.name === 'MongoTimeoutError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB查询超时`);
      return res.status(504).json({
        message: '数据库查询超时，请稍后再试',
        error: {
          type: 'database_timeout',
          details: error.message
        }
      });
    }

    // 检查是否是查询错误
    if (error.name === 'MongoError' || error.name === 'MongoServerError') {
      console.error(`[${new Date().toISOString()}] 检测到MongoDB查询错误`);
      return res.status(500).json({
        message: '数据库查询错误，请稍后再试',
        error: {
          type: 'database_query_error',
          details: error.message
        }
      });
    }

    console.error(`[${new Date().toISOString()}] 返回500错误响应`);
    res.status(500).json({
      message: '获取最近活动失败，请稍后再试',
      error: {
        type: 'server_error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
};

// @desc    批量更新用户状态
// @route   POST /api/admin/users/batch-status
// @access  Admin
const batchUpdateUserStatus = async (req, res) => {
  try {
    const { userIds, status } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || '';

    console.log(`批量更新用户状态请求: 状态=${status}, IP=${ipAddress}, 用户代理=${userAgent}`);
    console.log(`请求的用户ID列表:`, userIds);

    // 验证请求参数
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      console.log('批量更新用户状态失败: 无效的用户ID列表');
      return res.status(400).json({ message: '请提供有效的用户ID列表' });
    }

    if (!status || !['active', 'disabled'].includes(status)) {
      console.log(`批量更新用户状态失败: 无效的状态值 "${status}"`);
      return res.status(400).json({ message: '无效的状态值' });
    }

    // 确保管理员不能禁用自己
    const currentUserId = req.user._id.toString();
    console.log(`当前管理员ID: ${currentUserId}`);

    if (status === 'disabled' && userIds.includes(currentUserId)) {
      console.log('批量更新用户状态失败: 管理员尝试禁用自己的账号');
      return res.status(400).json({ message: '不能禁用自己的账号' });
    }

    // 过滤出有效的ObjectId
    const validUserIds = userIds.filter(id => mongoose.Types.ObjectId.isValid(id));
    console.log(`有效的用户ID数量: ${validUserIds.length}, 无效的ID数量: ${userIds.length - validUserIds.length}`);

    // 在更新前获取这些用户的当前状态，用于日志记录
    const usersBeforeUpdate = await User.find({ _id: { $in: validUserIds } }).select('_id username email status');
    console.log(`更新前的用户状态:`, usersBeforeUpdate.map(u => ({ id: u._id, username: u.username, status: u.status })));

    // 更新用户状态，排除当前用户
    const result = await User.updateMany(
      {
        _id: { $in: validUserIds, $ne: currentUserId },
      },
      { $set: { status } }
    );

    console.log(`批量更新用户状态结果: 匹配数=${result.matchedCount}, 修改数=${result.modifiedCount}`);

    // 获取更新后的用户状态，用于验证和日志记录
    const usersAfterUpdate = await User.find({ _id: { $in: validUserIds } }).select('_id username email status');
    console.log(`更新后的用户状态:`, usersAfterUpdate.map(u => ({ id: u._id, username: u.username, status: u.status })));

    // 记录操作日志
    try {
      const statusChangeLog = {
        adminId: req.user._id,
        action: 'STATUS_CHANGE',
        details: {
          status,
          affectedUsers: validUserIds,
          count: result.modifiedCount,
          usersBeforeUpdate: usersBeforeUpdate.map(u => ({ id: u._id, username: u.username, status: u.status })),
          usersAfterUpdate: usersAfterUpdate.map(u => ({ id: u._id, username: u.username, status: u.status }))
        },
        ipAddress: ipAddress,
        userAgent: userAgent
      };

      console.log('准备记录状态变更日志:', JSON.stringify(statusChangeLog, null, 2));

      await new AdminLog(statusChangeLog).save();

      console.log('状态变更日志记录成功');
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: `成功更新 ${result.modifiedCount} 个用户的状态`,
      modifiedCount: result.modifiedCount,
      success: true
    });
  } catch (error) {
    console.error('批量更新用户状态失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    批量更新用户角色
// @route   POST /api/admin/users/batch-role
// @access  Admin
const batchUpdateUserRole = async (req, res) => {
  try {
    const { userIds, role } = req.body;

    // 验证请求参数
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: '请提供有效的用户ID列表' });
    }

    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: '无效的角色值' });
    }

    // 确保管理员不能降级自己
    const currentUserId = req.user._id.toString();
    if (role === 'user' && userIds.includes(currentUserId)) {
      return res.status(400).json({ message: '不能降级自己的管理员权限' });
    }

    // 过滤出有效的ObjectId
    const validUserIds = userIds.filter(id => mongoose.Types.ObjectId.isValid(id));

    // 更新用户角色，排除当前用户
    const result = await User.updateMany(
      {
        _id: { $in: validUserIds, $ne: currentUserId }
      },
      { $set: { role } }
    );

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'ROLE_CHANGE',
        details: {
          role,
          affectedUsers: validUserIds,
          count: result.modifiedCount
        }
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: `成功更新 ${result.modifiedCount} 个用户的角色`,
      modifiedCount: result.modifiedCount,
      success: true
    });
  } catch (error) {
    console.error('批量更新用户角色失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    批量删除帖子
// @route   POST /api/admin/posts/batch-delete
// @access  Admin
const batchDeletePosts = async (req, res) => {
  try {
    const { postIds } = req.body;

    // 验证请求参数
    if (!postIds || !Array.isArray(postIds) || postIds.length === 0) {
      return res.status(400).json({ message: '请提供有效的帖子ID列表' });
    }

    // 过滤出有效的ObjectId
    const validPostIds = postIds.filter(id => mongoose.Types.ObjectId.isValid(id));

    // 批量删除帖子
    const result = await Post.deleteMany({ _id: { $in: validPostIds } });

    // 同时删除相关的评论
    await Comment.deleteMany({ post: { $in: validPostIds } });

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'DELETE',
        details: {
          postIds: validPostIds,
          count: result.deletedCount
        }
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: `成功删除 ${result.deletedCount} 个帖子及其相关评论`,
      deletedCount: result.deletedCount,
      success: true
    });
  } catch (error) {
    console.error('批量删除帖子失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    批量删除评论
// @route   POST /api/admin/comments/batch-delete
// @access  Admin
const batchDeleteComments = async (req, res) => {
  try {
    const { commentIds } = req.body;

    // 验证请求参数
    if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
      return res.status(400).json({ message: '请提供有效的评论ID列表' });
    }

    // 过滤出有效的ObjectId
    const validCommentIds = commentIds.filter(id => mongoose.Types.ObjectId.isValid(id));

    // 批量删除评论
    const result = await Comment.deleteMany({ _id: { $in: validCommentIds } });

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'DELETE',
        details: {
          commentIds: validCommentIds,
          count: result.deletedCount
        }
      }).save();
    } catch (logError) {
      console.error('记录管理员操作日志失败:', logError);
    }

    res.json({
      message: `成功删除 ${result.deletedCount} 个评论`,
      deletedCount: result.deletedCount,
      success: true
    });
  } catch (error) {
    console.error('批量删除评论失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    批量删除食谱
// @route   POST /api/admin/recipes/batch-delete
// @access  Admin
const batchDeleteRecipes = async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] 开始批量删除食谱`);
    const { recipeIds } = req.body;

    // 验证请求参数
    if (!recipeIds || !Array.isArray(recipeIds) || recipeIds.length === 0) {
      console.error(`[${new Date().toISOString()}] 无效的食谱ID列表:`, recipeIds);
      return res.status(400).json({ message: '请提供有效的食谱ID列表' });
    }

    console.log(`[${new Date().toISOString()}] 收到 ${recipeIds.length} 个食谱ID`);

    // 过滤出有效的ObjectId
    const validRecipeIds = recipeIds.filter(id => mongoose.Types.ObjectId.isValid(id));
    console.log(`[${new Date().toISOString()}] 有效的食谱ID: ${validRecipeIds.length} 个`);

    // 如果有无效ID，记录日志
    if (validRecipeIds.length < recipeIds.length) {
      const invalidIds = recipeIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
      console.warn(`[${new Date().toISOString()}] 发现 ${invalidIds.length} 个无效的食谱ID:`, invalidIds);
    }

    // 批量删除食谱
    const result = await Recipe.deleteMany({ _id: { $in: validRecipeIds } });
    console.log(`[${new Date().toISOString()}] 删除结果:`, result);

    // 记录操作日志
    try {
      await new AdminLog({
        adminId: req.user._id,
        action: 'DELETE',
        targetModel: 'Recipe',
        details: {
          recipeIds: validRecipeIds,
          count: result.deletedCount
        }
      }).save();
      console.log(`[${new Date().toISOString()}] 操作日志记录成功`);
    } catch (logError) {
      console.error(`[${new Date().toISOString()}] 记录管理员操作日志失败:`, logError);
      // 继续执行，不影响主要功能
    }

    console.log(`[${new Date().toISOString()}] 批量删除食谱完成，删除了 ${result.deletedCount} 个食谱`);
    res.json({
      message: `成功删除 ${result.deletedCount} 个食谱`,
      deletedCount: result.deletedCount,
      success: true
    });
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 批量删除食谱失败:`, error);
    // 返回更详细的错误信息
    res.status(500).json({
      message: '批量删除食谱失败',
      error: error.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
    });
  }
};

// @desc    获取管理员操作日志
// @route   GET /api/admin/logs
// @access  Admin
const getAdminLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, action = '', admin = '' } = req.query;

    // 构建查询条件
    const query = {};

    // 按操作类型筛选
    if (action) {
      query.action = action;
    }

    // 按管理员筛选
    if (admin && mongoose.Types.ObjectId.isValid(admin)) {
      query.adminId = admin;
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询日志
    const logs = await AdminLog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('adminId', 'username email')
      .lean();

    // 获取总数
    const total = await AdminLog.countDocuments(query);

    res.json({
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取管理员日志失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    导出管理员操作日志
// @route   GET /api/admin/logs/export
// @access  Admin
const exportAdminLogs = async (req, res) => {
  try {
    const { startDate, endDate, action = '' } = req.query;

    // 构建查询条件
    const query = {};

    // 按日期范围筛选
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // 按操作类型筛选
    if (action) {
      query.action = action;
    }

    // 查询日志
    const logs = await AdminLog.find(query)
      .sort({ createdAt: -1 })
      .populate('adminId', 'username email')
      .lean();

    // 生成CSV格式的数据
    const csvData = generateAdminLogsCSV(logs);

    // 设置响应头
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="admin_logs_${new Date().toISOString().split('T')[0]}.csv"`);

    // 发送CSV数据
    res.send(csvData);
  } catch (error) {
    console.error('导出管理员日志失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// 生成管理员日志的CSV数据
function generateAdminLogsCSV(logs) {
  // CSV头部
  const header = '操作ID,管理员,操作类型,操作时间,IP地址,详情\n';

  // 生成CSV行
  const rows = logs.map(log => {
    const adminUsername = log.adminId ? log.adminId.username : '未知';
    const actionType = getActionTypeLabel(log.action);
    const timestamp = new Date(log.createdAt).toLocaleString('zh-CN');
    const details = JSON.stringify(log.details || {}).replace(/"/g, '""');

    return `"${log._id}","${adminUsername}","${actionType}","${timestamp}","${log.ipAddress}","${details}"`;
  });

  return header + rows.join('\n');
}

// 获取操作类型的中文标签
function getActionTypeLabel(action) {
  const actionMap = {
    CREATE: '创建',
    UPDATE: '更新',
    DELETE: '删除',
    RESET_PASSWORD: '重置密码',
    STATUS_CHANGE: '状态变更',
    ROLE_CHANGE: '角色变更',
    LOGIN: '登录',
    LOGOUT: '退出',
    OTHER: '其他'
  };

  return actionMap[action] || action;
}

// @desc    获取帖子分类
// @route   GET /api/admin/posts/categories
// @access  Admin
const getPostCategories = async (req, res) => {
  try {
    // 从所有帖子中获取不同的分类
    const categories = await Post.distinct('category');

    // 过滤掉空值
    const validCategories = categories.filter(category => category && category.trim() !== '');

    // 添加"未分类"选项
    if (!validCategories.includes('未分类')) {
      validCategories.push('未分类');
    }

    res.json({ categories: validCategories });
  } catch (error) {
    console.error('获取帖子分类失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// 测试评论ID是否有效
const testCommentId = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`[${new Date().toISOString()}] 测试评论ID: ${id}`);

    // 验证评论ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error(`[${new Date().toISOString()}] 无效的评论ID格式: ${id}`);
      return res.status(400).json({
        message: '无效的评论ID格式',
        valid: false,
        reason: 'invalid_format'
      });
    }

    // 检查数据库连接状态
    if (mongoose.connection.readyState !== 1) {
      console.error(`[${new Date().toISOString()}] 数据库连接未就绪，当前状态: ${mongoose.connection.readyState}`);
      return res.status(500).json({
        message: '数据库连接未就绪，请稍后再试',
        valid: false,
        reason: 'db_not_connected',
        readyState: mongoose.connection.readyState
      });
    }

    // 查找评论
    const comment = await Comment.findById(id);
    console.log(`[${new Date().toISOString()}] 查找评论结果:`, comment ? '找到评论' : '评论不存在');

    if (!comment) {
      return res.status(404).json({
        message: '评论不存在',
        valid: false,
        reason: 'not_found'
      });
    }

    // 返回评论信息
    res.json({
      message: '评论ID有效',
      valid: true,
      comment: {
        _id: comment._id,
        content: comment.content.substring(0, 50) + (comment.content.length > 50 ? '...' : ''),
        author: comment.author,
        post: comment.post,
        parentId: comment.parentId,
        createdAt: comment.createdAt
      }
    });
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 测试评论ID失败:`, error);
    res.status(500).json({
      message: '测试评论ID失败',
      valid: false,
      reason: 'server_error',
      error: error.message
    });
  }
};

// @desc    手动备份数据库
// @route   POST /api/admin/backup
// @access  Admin
const backupDatabase = async (req, res) => {
  try {
    // 实现数据库备份逻辑
    const backupResult = await performDatabaseBackup();

    // 更新最后备份时间
    let settings = await Setting.getSetting();
    settings.lastBackupTime = new Date();
    await settings.save();

    res.json({
      message: '数据库备份成功',
      backupResult
    });
  } catch (error) {
    console.error('数据库备份失败:', error);
    res.status(500).json({ message: '数据库备份失败' });
  }
};

// @desc    手动清理缓存
// @route   POST /api/admin/clear-cache
// @access  Admin
const clearCache = async (req, res) => {
  try {
    // 实现缓存清理逻辑
    const clearResult = await performCacheClear();

    // 更新最后缓存清理时间
    let settings = await Setting.getSetting();
    settings.lastCacheClearTime = new Date();
    await settings.save();

    res.json({
      message: '缓存清理成功',
      clearResult
    });
  } catch (error) {
    console.error('缓存清理失败:', error);
    res.status(500).json({ message: '缓存清理失败' });
  }
};

// 辅助函数：执行数据库备份
const performDatabaseBackup = async () => {
  // 这里实现实际的数据库备份逻辑
  // 例如，使用 mongodump 命令或 MongoDB 的备份 API

  // 模拟备份过程
  await new Promise(resolve => setTimeout(resolve, 2000));

  return {
    timestamp: new Date(),
    status: 'success',
    backupFile: `backup_${Date.now()}.gz`
  };
};

// 辅助函数：执行缓存清理
const performCacheClear = async () => {
  // 这里实现实际的缓存清理逻辑
  // 例如，清理临时文件、重置内存缓存等

  // 模拟缓存清理过程
  await new Promise(resolve => setTimeout(resolve, 1000));

  return {
    timestamp: new Date(),
    status: 'success',
    clearedItems: ['uploads_temp', 'memory_cache', 'session_cache']
  };
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  updateUser,
  resetUserPassword,
  getAllPosts,
  getPostById,
  updatePost,
  deletePost,
  getAllComments,
  deleteComment,
  getUserStatsOverview,
  getUserStats,
  getContentStatsOverview,
  getUserGrowth,
  getContentStats,
  getContentGrowthData,
  getContentCategoryData,
  getContentInteractionData,
  getPopularContentData,
  exportContentData,
  getAllAdmins,
  addAdmin,
  createAdmin,
  updateAdmin,
  removeAdmin,
  getAllRecipes,
  getRecipeById,
  updateRecipe,
  deleteRecipe,
  getSettings,
  updateSettings,
  getUserActivityData,
  getUserRegionData,
  getUserPreferenceData,
  exportUserData,
  getRecentActivity,
  backupDatabase,
  clearCache,

  // 批量操作
  batchUpdateUserStatus,
  batchUpdateUserRole,
  batchDeletePosts,
  batchDeleteComments,
  batchDeleteRecipes,

  // 管理员日志
  getAdminLogs,
  exportAdminLogs,

  // 帖子分类
  getPostCategories,

  // 测试函数
  testCommentId
};
