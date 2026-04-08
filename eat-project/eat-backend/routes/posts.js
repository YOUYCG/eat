const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');
const Comment = require('../models/Comment');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

// 测试认证端点
router.get('/auth-test', authenticate, (req, res) => {
  console.log('认证测试端点被访问');
  console.log('认证用户:', req.user);
  res.json({
    message: '认证成功',
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email
    }
  });
});

// 帖子路由
router.get('/', postController.getPosts);
router.get('/:id', postController.getPostById);

// 使用中间件处理文件上传
const imagesAndVideosUpload = upload.fields([
  { name: 'images', maxCount: 5 },
  { name: 'videos', maxCount: 1 }
]);

router.post('/', authenticate, imagesAndVideosUpload, postController.createPost);
router.put('/:id', authenticate, imagesAndVideosUpload, postController.updatePost);
router.delete('/:id', authenticate, postController.deletePost);

// 点赞路由
router.post('/:id/like', authenticate, postController.likePost);
router.post('/:id/unlike', authenticate, postController.unlikePost);

// 评论路由
router.get('/:postId/comments', commentController.getComments);
router.post('/:postId/comments', authenticate, commentController.addComment);
router.delete('/:postId/comments/:commentId', authenticate, commentController.deleteComment);

// 单独的评论删除路由（兼容前端调用）
router.delete('/comments/:commentId', authenticate, async (req, res) => {
  try {
    const { commentId } = req.params;

    console.log('收到删除评论请求，评论ID:', commentId);

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      console.error('无效的评论ID:', commentId);
      return res.status(400).json({ message: '无效的评论ID' });
    }

    // 查找评论
    const comment = await Comment.findById(commentId);

    if (!comment) {
      console.error('评论不存在:', commentId);
      return res.status(404).json({ message: '评论不存在' });
    }

    // 获取帖子ID
    const postId = comment.post;
    console.log('找到评论所属的帖子ID:', postId);

    // 验证权限（只有评论作者或管理员可以删除评论）
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      console.error('用户无权删除此评论:', req.user._id);
      return res.status(403).json({ message: '没有权限删除此评论' });
    }

    // 调用原有的删除方法
    req.params.postId = postId.toString();
    console.log('调用评论删除控制器，参数:', req.params);
    return commentController.deleteComment(req, res);
  } catch (error) {
    console.error('删除评论失败:', error);
    res.status(500).json({ message: '删除评论失败' });
  }
});

// 用户帖子路由
router.get('/user/:userId', postController.getUserPosts);

// 图片检查路由
router.get('/check-image', postController.checkImage);

module.exports = router;