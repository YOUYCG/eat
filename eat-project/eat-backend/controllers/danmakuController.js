const Danmaku = require('../models/Danmaku');
const Post = require('../models/Post');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');

/**
 * 添加弹幕
 * @route POST /api/danmakus
 * @access 需要登录
 */
exports.addDanmaku = async (req, res) => {
  try {
    // 验证请求数据
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('弹幕添加验证失败:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { postId, videoIndex, danmaku } = req.body;
    console.log('接收到弹幕数据:', { postId, videoIndex, danmaku });
    
    // 详细记录认证信息
    console.log('认证状态:', req.user ? '已认证' : '未认证');
    if (req.user) {
      console.log('认证用户ID:', req.user.id);
      console.log('认证用户名:', req.user.username);
    } else {
      console.log('用户未认证');
      return res.status(401).json({
        success: false,
        message: '请先登录',
        refreshRequired: true,
        error: 'auth_required'
      });
    }
    
    // 创建弹幕记录
    const newDanmaku = new Danmaku({
      postId,
      videoIndex: parseInt(videoIndex),
      userId: req.user.id,
      text: danmaku.text,
      time: danmaku.time,
      color: danmaku.color || '#FFFFFF',
      type: danmaku.type || 'scroll',
      fontSize: danmaku.fontSize || 20,
      fontWeight: danmaku.fontWeight || 'normal'
    });

    console.log('准备保存弹幕:', newDanmaku);
    await newDanmaku.save();
    console.log('弹幕已保存:', newDanmaku._id);

    res.status(201).json({
      success: true,
      data: newDanmaku
    });
  } catch (err) {
    console.error('弹幕添加失败:', err);
    
    // 简化错误处理
    res.status(500).json({
      success: false,
      message: '弹幕发送失败，请稍后重试',
      error: err.message
    });
  }
};

/**
 * 获取帖子某个视频的弹幕
 * @route GET /api/danmakus
 * @access 公开
 */
exports.getDanmakus = async (req, res) => {
  try {
    const { postId, videoIndex } = req.query;

    if (!postId || videoIndex === undefined) {
      return res.status(400).json({ message: '缺少必要参数' });
    }

    // 查询弹幕
    const danmakus = await Danmaku.find({ 
      postId, 
      videoIndex: parseInt(videoIndex)
    })
    .sort({ time: 1 })
    .populate('userId', 'username avatar');

    res.json(danmakus);
  } catch (err) {
    console.error('获取弹幕失败:', err);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取弹幕失败'
    });
  }
};

/**
 * 获取帖子所有视频的弹幕
 * @route GET /api/danmakus/all
 * @access 公开
 */
exports.getAllDanmakusForPost = async (req, res) => {
  try {
    const { postId } = req.query;

    if (!postId) {
      return res.status(400).json({ message: '缺少帖子ID' });
    }

    // 查询该帖子的所有弹幕
    const danmakus = await Danmaku.find({ postId })
      .sort({ videoIndex: 1, time: 1 })
      .populate('userId', 'username avatar');

    // 按videoIndex分组
    const groupedDanmakus = {};
    
    danmakus.forEach(danmaku => {
      const videoIndex = danmaku.videoIndex;
      
      if (!groupedDanmakus[videoIndex]) {
        groupedDanmakus[videoIndex] = [];
      }
      
      groupedDanmakus[videoIndex].push({
        id: danmaku._id,
        text: danmaku.text,
        time: danmaku.time,
        color: danmaku.color,
        type: danmaku.type,
        fontSize: danmaku.fontSize,
        fontWeight: danmaku.fontWeight,
        username: danmaku.userId ? danmaku.userId.username : '匿名用户',
        createdAt: danmaku.createdAt
      });
    });

    res.json(groupedDanmakus);
  } catch (err) {
    console.error('获取所有弹幕失败:', err);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取所有弹幕失败'
    });
  }
};

/**
 * 根据时间范围获取弹幕
 * @route GET /api/danmakus/time
 * @access 公开
 */
exports.getDanmakusByTime = async (req, res) => {
  try {
    const { postId, videoIndex, time, range = 5 } = req.query;
    
    if (!postId || videoIndex === undefined || time === undefined) {
      return res.status(400).json({ message: '缺少必要参数' });
    }
    
    const timeNum = parseFloat(time);
    const rangeNum = parseFloat(range);
    
    if (isNaN(timeNum) || isNaN(rangeNum)) {
      return res.status(400).json({ message: '时间参数格式错误' });
    }
    
    // 查询指定时间范围内的弹幕
    const danmakus = await Danmaku.find({
      postId,
      videoIndex: parseInt(videoIndex),
      time: { $gte: timeNum - rangeNum, $lte: timeNum + rangeNum }
    })
    .sort({ time: 1 })
    .populate('userId', 'username avatar');
    
    res.json(danmakus);
  } catch (err) {
    console.error('获取时间范围弹幕失败:', err);
    res.status(500).json({
      success: false,
      message: '服务器错误，获取弹幕失败'
    });
  }
};

/**
 * 删除弹幕
 * @route DELETE /api/danmakus/:id
 * @access 管理员或自己发送的弹幕
 */
exports.deleteDanmaku = async (req, res) => {
  try {
    const danmakuId = req.params.id;
    
    // 查找弹幕
    const danmaku = await Danmaku.findById(danmakuId);
    
    if (!danmaku) {
      return res.status(404).json({ message: '弹幕不存在' });
    }
    
    // 检查权限（只有发送者或管理员可以删除）
    if (danmaku.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: '没有权限删除此弹幕' });
    }
    
    // 删除弹幕
    await danmaku.remove();
    
    res.json({ success: true, message: '弹幕已删除' });
  } catch (err) {
    console.error('删除弹幕失败:', err);
    res.status(500).json({
      success: false,
      message: '服务器错误，删除弹幕失败'
    });
  }
}; 