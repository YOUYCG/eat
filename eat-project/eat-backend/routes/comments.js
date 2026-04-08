const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');

/**
 * @route   GET /api/comments/:postId
 * @desc    获取帖子的所有评论
 * @access  公开
 */
router.get('/:postId', commentController.getComments);

/**
 * @route   POST /api/comments/:postId
 * @desc    添加评论
 * @access  私有
 */
router.post('/:postId', authenticate, commentController.addComment);

/**
 * @route   DELETE /api/comments/:postId/:commentId
 * @desc    删除评论
 * @access  私有（评论作者或管理员）
 */
router.delete('/:postId/:commentId', authenticate, commentController.deleteComment);

module.exports = router; 