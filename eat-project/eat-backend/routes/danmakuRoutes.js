const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const danmakuController = require('../controllers/danmakuController');
const { authenticate, optionalAuth } = require('../middleware/auth');

// @route   POST /api/danmakus
// @desc    添加弹幕
// @access  需要登录
router.post('/', 
  authenticate,
  [
    check('postId', '帖子ID不能为空').notEmpty(),
    check('videoIndex', '视频索引必须是数字').isNumeric(),
    check('danmaku.text', '弹幕内容不能为空').notEmpty(),
    check('danmaku.text', '弹幕内容不能超过50个字符').isLength({ max: 50 }),
    check('danmaku.time', '弹幕时间必须是数字').isNumeric()
  ], 
  danmakuController.addDanmaku
);

// @route   GET /api/danmakus
// @desc    获取视频弹幕
// @access  公开
router.get('/', optionalAuth, danmakuController.getDanmakus);

// @route   GET /api/danmakus/all
// @desc    获取帖子所有视频的弹幕
// @access  公开
router.get('/all', optionalAuth, danmakuController.getAllDanmakusForPost);

// @route   GET /api/danmakus/time
// @desc    根据时间范围获取弹幕
// @access  公开
router.get('/time', optionalAuth, danmakuController.getDanmakusByTime);

// @route   DELETE /api/danmakus/:id
// @desc    删除弹幕
// @access  需要登录
router.delete('/:id', authenticate, danmakuController.deleteDanmaku);

// @route   GET /api/danmakus/test
// @desc    测试弹幕API是否正常工作
// @access  公开
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: '弹幕API服务正常',
    timestamp: new Date().toISOString()
  });
});

// @route   GET /api/danmakus/auth-test
// @desc    测试弹幕认证状态
// @access  需要登录
router.get('/auth-test', authenticate, (req, res) => {
  console.log('弹幕认证测试端点被访问');
  console.log('认证用户:', req.user);
  
  res.json({
    success: true,
    message: '认证成功',
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email
    },
    timestamp: new Date().toISOString()
  });
});

module.exports = router;