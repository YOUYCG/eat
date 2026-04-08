const Comment = require('../models/Comment');
const Post = require('../models/Post');
const mongoose = require('mongoose');

// 获取帖子的评论
exports.getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    
    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }
    
    // 查询所有评论
    const allComments = await Comment.find({ post: postId })
      .sort({ createdAt: -1 })
      .populate('author', 'username avatar')
      .populate('replyToUser', 'username avatar')
      .lean();
    
    // 将评论组织成嵌套结构
    const topLevelComments = [];
    const commentReplies = {};
    
    // 首先找出所有顶级评论和回复
    allComments.forEach(comment => {
      // 为每个评论添加children数组
      comment.children = [];
      
      // 如果是顶级评论
      if (!comment.parentId) {
        topLevelComments.push(comment);
      } else {
        // 如果是回复，添加到对应父评论的children中
        if (!commentReplies[comment.parentId]) {
          commentReplies[comment.parentId] = [];
        }
        commentReplies[comment.parentId].push(comment);
      }
    });
    
    // 将回复添加到对应的父评论中
    topLevelComments.forEach(comment => {
      if (commentReplies[comment._id]) {
        comment.children = commentReplies[comment._id];
      }
    });
    
    res.json(topLevelComments);
  } catch (error) {
    console.error('获取评论失败:', error);
    res.status(500).json({ message: '获取评论失败' });
  }
};

// 添加评论
exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentId, replyToId } = req.body;
    
    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }
    
    // 验证评论内容
    if (!content || content.trim() === '') {
      return res.status(400).json({ message: '评论内容不能为空' });
    }
    
    // 检查帖子是否存在
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }
    
    // 创建评论对象
    const commentData = {
      content,
      author: req.user._id,
      post: postId
    };
    
    // 如果是回复评论，添加相关字段
    if (parentId && mongoose.Types.ObjectId.isValid(parentId)) {
      // 验证父评论是否存在
      const parentComment = await Comment.findById(parentId);
      if (!parentComment) {
        return res.status(404).json({ message: '父评论不存在' });
      }
      
      commentData.parentId = parentId;
      
      // 如果指定了回复目标评论
      if (replyToId && mongoose.Types.ObjectId.isValid(replyToId)) {
        // 验证回复目标评论是否存在
        const replyToComment = await Comment.findById(replyToId);
        if (!replyToComment) {
          return res.status(404).json({ message: '回复目标评论不存在' });
        }
        
        commentData.replyToId = replyToId;
        commentData.replyToUser = replyToComment.author;
      } else {
        // 如果没有指定回复目标，默认回复父评论
        commentData.replyToId = parentId;
        commentData.replyToUser = parentComment.author;
      }
    }
    
    // 创建评论
    const newComment = new Comment(commentData);
    
    // 保存评论
    await newComment.save();
    
    // 更新帖子的评论计数
    post.commentCount = (post.commentCount || 0) + 1;
    await post.save();
    
    // 返回创建的评论（包含作者信息和回复信息）
    const populatedComment = await Comment.findById(newComment._id)
      .populate('author', 'username avatar')
      .populate('replyToUser', 'username avatar')
      .lean();
    
    // 如果是回复，添加children数组以保持前端结构一致
    populatedComment.children = [];
    
    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('添加评论失败:', error);
    
    // 返回错误信息
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    res.status(500).json({ message: '添加评论失败' });
  }
};

// 删除评论
exports.deleteComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    
    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(postId) || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: '无效的ID' });
    }
    
    // 查找评论
    const comment = await Comment.findById(commentId);
    
    if (!comment) {
      return res.status(404).json({ message: '评论不存在' });
    }
    
    // 验证评论是否属于指定的帖子
    if (comment.post.toString() !== postId) {
      return res.status(400).json({ message: '评论不属于指定的帖子' });
    }
    
    // 验证权限（只有评论作者或管理员可以删除评论）
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: '没有权限删除此评论' });
    }
    
    // 查找所有需要删除的评论（包括回复）
    let commentsToDelete = [commentId];
    
    // 如果是顶级评论，查找并删除所有回复
    if (!comment.parentId) {
      const replies = await Comment.find({ parentId: commentId });
      commentsToDelete = commentsToDelete.concat(replies.map(reply => reply._id));
    }
    
    // 删除所有相关评论
    await Comment.deleteMany({ _id: { $in: commentsToDelete } });
    
    // 更新帖子的评论计数
    const post = await Post.findById(postId);
    if (post) {
      // 减去删除的评论数量
      post.commentCount = Math.max(0, (post.commentCount || 0) - commentsToDelete.length);
      await post.save();
    }
    
    res.json({ 
      message: '评论删除成功',
      deletedCount: commentsToDelete.length
    });
  } catch (error) {
    console.error('删除评论失败:', error);
    res.status(500).json({ message: '删除评论失败' });
  }
};