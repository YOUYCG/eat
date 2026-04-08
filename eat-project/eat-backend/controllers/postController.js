const Post = require('../models/Post');
const Comment = require('../models/Comment');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const mime = require('mime-types');

// 获取帖子列表
exports.getPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, sortBy = 'createdAt', order = 'desc' } = req.query;

    // 构建查询条件
    const query = {};
    if (category) {
      query.category = category;
    }

    // 构建排序条件
    const sort = {};
    sort[sortBy] = order === 'asc' ? 1 : -1;

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 查询帖子
    const posts = await Post.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('author', 'username avatar')
      .lean();

    // 获取总数
    const total = await Post.countDocuments(query);

    // 如果当前用户已登录，标记用户是否已点赞
    if (req.user) {
      for (const post of posts) {
        post.isLiked = post.likes.some(like => like.toString() === req.user._id.toString());
      }
    }

    res.json({
      posts,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('获取帖子列表失败:', error);
    res.status(500).json({ message: '获取帖子列表失败' });
  }
};

// 获取单个帖子
exports.getPostById = async (req, res) => {
  try {
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }

    // 查询帖子
    const post = await Post.findById(id)
      .populate('author', 'username avatar')
      .lean();

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 如果当前用户已登录，标记用户是否已点赞
    if (req.user) {
      post.isLiked = post.likes.some(like => like.toString() === req.user._id.toString());
    }

    res.json(post);
  } catch (error) {
    console.error('获取帖子详情失败:', error);
    res.status(500).json({ message: '获取帖子详情失败' });
  }
};

// 创建帖子
exports.createPost = async (req, res) => {
  try {
    console.log('收到创建帖子请求');
    console.log('请求头:', req.headers);
    console.log('请求体:', req.body);

    // 详细记录文件信息
    if (req.files) {
      console.log('文件字段:', Object.keys(req.files));

      // 检查图片文件
      if (req.files.images && req.files.images.length > 0) {
        const imageFiles = req.files.images;
        console.log('图片文件数量:', imageFiles.length);

        imageFiles.forEach((file, index) => {
          console.log(`图片文件 ${index}:`, {
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            sizeInMB: (file.size / 1024 / 1024).toFixed(2) + 'MB',
            path: file.path
          });
        });
      } else {
        console.log('没有上传图片文件');
      }

      // 检查视频文件
      if (req.files.videos && req.files.videos.length > 0) {
        const videoFiles = req.files.videos;
        console.log('视频文件数量:', videoFiles.length);

        videoFiles.forEach((file, index) => {
          console.log(`视频文件 ${index}:`, {
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            sizeInMB: (file.size / 1024 / 1024).toFixed(2) + 'MB',
            path: file.path
          });
        });
      } else {
        console.log('没有上传视频文件');
      }
    } else {
      console.log('没有上传文件');
    }

    console.log('用户信息:', req.user);

    const { title, content, category } = req.body;

    // 验证必填字段
    if (!title || !content || !category) {
      console.error('缺少必填字段:', { title, content, category });
      return res.status(400).json({ message: '标题、内容和分类为必填项' });
    }

    // 验证用户信息
    if (!req.user || !req.user._id) {
      console.error('用户未认证或缺少用户ID');
      return res.status(401).json({ message: '用户未认证' });
    }

    console.log('创建帖子对象，作者ID:', req.user._id);

    // 创建帖子对象
    const newPost = new Post({
      title,
      content,
      category,
      author: req.user._id
    });

    // 如果有上传文件，分类处理图片和视频
    if (req.files) {
      console.log('处理上传的文件:', req.files);

      // 处理图片文件
      if (req.files.images && req.files.images.length > 0) {
        console.log('处理上传的图片，数量:', req.files.images.length);
        newPost.images = req.files.images.map(file => {
          const path = file.path.replace(/\\/g, '/');
          console.log('图片路径:', path);
          return path;
        });
      }

      // 处理视频文件
      if (req.files.videos && req.files.videos.length > 0) {
        console.log('处理上传的视频，数量:', req.files.videos.length);

        try {
          newPost.videos = req.files.videos.map(file => {
            const path = file.path.replace(/\\/g, '/');
            console.log('视频路径:', path);

            // 验证文件是否存在
            if (fs.existsSync(file.path)) {
              console.log(`视频文件存在: ${file.path}`);

              // 获取文件信息
              const stats = fs.statSync(file.path);
              console.log('视频文件信息:', {
                size: stats.size,
                sizeInMB: (stats.size / 1024 / 1024).toFixed(2) + 'MB',
                created: stats.birthtime,
                modified: stats.mtime,
                isFile: stats.isFile()
              });
            } else {
              console.error(`视频文件不存在: ${file.path}`);
            }

            return path;
          });
        } catch (fileError) {
          console.error('处理视频文件时出错:', fileError);
          throw new Error(`处理视频文件时出错: ${fileError.message}`);
        }
      }
    }

    // 保存帖子
    console.log('保存帖子到数据库');
    await newPost.save();
    console.log('帖子保存成功，ID:', newPost._id);

    // 返回创建的帖子（包含作者信息）
    console.log('获取包含作者信息的帖子');
    const populatedPost = await Post.findById(newPost._id)
      .populate('author', 'username avatar')
      .lean();

    console.log('返回创建的帖子');
    res.status(201).json(populatedPost);
  } catch (error) {
    console.error('创建帖子失败:', error);
    console.error('错误名称:', error.name);
    console.error('错误消息:', error.message);
    console.error('错误堆栈:', error.stack);

    // 如果有上传的文件，删除这些文件
    if (req.files) {
      console.log('删除上传的文件');

      // 删除图片文件
      if (req.files.images && req.files.images.length > 0) {
        req.files.images.forEach(file => {
          fs.unlink(file.path, err => {
            if (err) console.error('删除图片文件失败:', err);
          });
        });
      }

      // 删除视频文件
      if (req.files.videos && req.files.videos.length > 0) {
        req.files.videos.forEach(file => {
          fs.unlink(file.path, err => {
            if (err) console.error('删除视频文件失败:', err);
          });
        });
      }
    }

    // 返回更详细的错误信息
    let errorMessage = '创建帖子失败';
    let statusCode = 500;

    if (error.name === 'ValidationError') {
      console.error('验证错误:', error.errors);
      const messages = Object.values(error.errors).map(err => err.message);
      errorMessage = messages.join(', ');
      statusCode = 400;
    } else if (error.name === 'MulterError') {
      console.error('Multer错误:', error);
      if (error.code === 'LIMIT_FILE_SIZE') {
        errorMessage = '文件太大，无法上传。请尝试上传小于100MB的文件。';
        statusCode = 413;
      } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        errorMessage = '意外的文件字段。请使用正确的字段名称上传文件。';
        statusCode = 400;
      } else {
        errorMessage = error.message;
      }
    } else if (error.message.includes('Unsupported file type')) {
      errorMessage = '不支持的文件类型。请上传MP4或WebM格式的视频文件。';
      statusCode = 415;
    } else {
      errorMessage = error.message;
    }

    res.status(statusCode).json({
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? {
        name: error.name,
        code: error.code,
        message: error.message
      } : undefined
    });
  }
};

// 更新帖子
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, existingImages, existingVideos } = req.body;

    console.log('更新帖子请求:', {
      id,
      title,
      content,
      category,
      existingImages: existingImages ? '已提供' : '未提供',
      existingVideos: existingVideos ? '已提供' : '未提供',
      hasFiles: req.files ? '有文件' : '无文件'
    });

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }

    // 查找帖子
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 验证权限（只有作者可以更新帖子）
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '没有权限更新此帖子' });
    }

    // 更新帖子字段
    post.title = title || post.title;
    post.content = content || post.content;
    post.category = category || post.category;
    post.updatedAt = Date.now();

    // 处理已有图片和新上传图片
    let existingImagePaths = [];
    if (existingImages) {
      try {
        // 解析已有图片路径数组
        existingImagePaths = JSON.parse(existingImages);
        console.log('已有图片路径:', existingImagePaths);
      } catch (e) {
        console.error('解析existingImages失败:', e);
        return res.status(400).json({ message: 'existingImages格式无效' });
      }
    }

    // 处理已有视频和新上传视频
    let existingVideoPaths = [];
    if (existingVideos) {
      try {
        // 解析已有视频路径数组
        existingVideoPaths = JSON.parse(existingVideos);
        console.log('已有视频路径:', existingVideoPaths);
      } catch (e) {
        console.error('解析existingVideos失败:', e);
        return res.status(400).json({ message: 'existingVideos格式无效' });
      }
    }

    // 如果有新上传的文件
    if (req.files) {
      // 处理图片文件
      if (req.files.images && req.files.images.length > 0) {
        console.log('处理新上传的图片，数量:', req.files.images.length);

        // 删除不在existingImagePaths中的旧图片
        if (post.images && post.images.length > 0) {
          post.images.forEach(imagePath => {
            if (!existingImagePaths.includes(imagePath)) {
              const fullPath = path.join(__dirname, '..', imagePath);
              console.log('删除不再使用的图片:', imagePath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧图片失败:', err, fullPath);
              });
            }
          });
        }

        // 获取新上传图片的路径
        const newImagePaths = req.files.images.map(file => file.path.replace(/\\/g, '/'));
        console.log('新上传图片路径:', newImagePaths);

        // 合并保留的已有图片和新上传的图片
        post.images = [...existingImagePaths, ...newImagePaths];
        console.log('更新后的图片路径:', post.images);
      } else if (existingImagePaths.length > 0) {
        // 如果没有新上传的图片，但有保留的已有图片
        console.log('没有新上传图片，使用保留的已有图片');

        // 删除不在existingImagePaths中的旧图片
        if (post.images && post.images.length > 0) {
          post.images.forEach(imagePath => {
            if (!existingImagePaths.includes(imagePath)) {
              const fullPath = path.join(__dirname, '..', imagePath);
              console.log('删除不再使用的图片:', imagePath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧图片失败:', err, fullPath);
              });
            }
          });
        }

        // 更新为保留的已有图片
        post.images = existingImagePaths;
      } else if (post.images && post.images.length > 0 && !existingImages) {
        // 如果没有新上传的图片，也没有保留的已有图片，但原帖子有图片
        console.log('删除所有旧图片');
        post.images.forEach(imagePath => {
          const fullPath = path.join(__dirname, '..', imagePath);
          fs.unlink(fullPath, err => {
            if (err) console.error('删除旧图片失败:', err, fullPath);
          });
        });
        post.images = [];
      }

      // 处理视频文件
      if (req.files.videos && req.files.videos.length > 0) {
        console.log('处理新上传的视频，数量:', req.files.videos.length);

        // 删除不在existingVideoPaths中的旧视频
        if (post.videos && post.videos.length > 0) {
          post.videos.forEach(videoPath => {
            if (!existingVideoPaths.includes(videoPath)) {
              const fullPath = path.join(__dirname, '..', videoPath);
              console.log('删除不再使用的视频:', videoPath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧视频失败:', err, fullPath);
              });
            }
          });
        }

        // 获取新上传视频的路径
        const newVideoPaths = req.files.videos.map(file => file.path.replace(/\\/g, '/'));
        console.log('新上传视频路径:', newVideoPaths);

        // 合并保留的已有视频和新上传的视频
        post.videos = [...existingVideoPaths, ...newVideoPaths];
        console.log('更新后的视频路径:', post.videos);
      } else if (existingVideoPaths.length > 0) {
        // 如果没有新上传的视频，但有保留的已有视频
        console.log('没有新上传视频，使用保留的已有视频');

        // 删除不在existingVideoPaths中的旧视频
        if (post.videos && post.videos.length > 0) {
          post.videos.forEach(videoPath => {
            if (!existingVideoPaths.includes(videoPath)) {
              const fullPath = path.join(__dirname, '..', videoPath);
              console.log('删除不再使用的视频:', videoPath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧视频失败:', err, fullPath);
              });
            }
          });
        }

        // 更新为保留的已有视频
        post.videos = existingVideoPaths;
      } else if (post.videos && post.videos.length > 0 && !existingVideos) {
        // 如果没有新上传的视频，也没有保留的已有视频，但原帖子有视频
        console.log('删除所有旧视频');
        post.videos.forEach(videoPath => {
          const fullPath = path.join(__dirname, '..', videoPath);
          fs.unlink(fullPath, err => {
            if (err) console.error('删除旧视频失败:', err, fullPath);
          });
        });
        post.videos = [];
      }
    } else {
      // 如果没有新上传的文件，只处理已有文件

      // 处理已有图片
      if (existingImagePaths.length > 0 || existingImages === '[]') {
        console.log('没有新上传图片，处理已有图片');

        // 删除不在existingImagePaths中的旧图片
        if (post.images && post.images.length > 0) {
          post.images.forEach(imagePath => {
            if (!existingImagePaths.includes(imagePath)) {
              const fullPath = path.join(__dirname, '..', imagePath);
              console.log('删除不再使用的图片:', imagePath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧图片失败:', err, fullPath);
              });
            }
          });
        }

        // 更新为保留的已有图片
        post.images = existingImagePaths;
      }

      // 处理已有视频
      if (existingVideoPaths.length > 0 || existingVideos === '[]') {
        console.log('没有新上传视频，处理已有视频');

        // 删除不在existingVideoPaths中的旧视频
        if (post.videos && post.videos.length > 0) {
          post.videos.forEach(videoPath => {
            if (!existingVideoPaths.includes(videoPath)) {
              const fullPath = path.join(__dirname, '..', videoPath);
              console.log('删除不再使用的视频:', videoPath);
              fs.unlink(fullPath, err => {
                if (err) console.error('删除旧视频失败:', err, fullPath);
              });
            }
          });
        }

        // 更新为保留的已有视频
        post.videos = existingVideoPaths;
      }
    }

    // 保存更新后的帖子
    await post.save();

    // 返回更新后的帖子（包含作者信息）
    const updatedPost = await Post.findById(id)
      .populate('author', 'username avatar')
      .lean();

    res.json(updatedPost);
  } catch (error) {
    console.error('更新帖子失败:', error);

    // 如果有上传的文件，删除这些文件
    if (req.files) {
      // 删除图片文件
      if (req.files.images && req.files.images.length > 0) {
        req.files.images.forEach(file => {
          fs.unlink(file.path, err => {
            if (err) console.error('删除图片文件失败:', err);
          });
        });
      }

      // 删除视频文件
      if (req.files.videos && req.files.videos.length > 0) {
        req.files.videos.forEach(file => {
          fs.unlink(file.path, err => {
            if (err) console.error('删除视频文件失败:', err);
          });
        });
      }
    }

    // 返回更详细的错误信息
    let errorMessage = '更新帖子失败';
    let statusCode = 500;

    if (error.name === 'ValidationError') {
      console.error('验证错误:', error.errors);
      const messages = Object.values(error.errors).map(err => err.message);
      errorMessage = messages.join(', ');
      statusCode = 400;
    } else if (error.name === 'MulterError') {
      console.error('Multer错误:', error);
      if (error.code === 'LIMIT_FILE_SIZE') {
        errorMessage = '文件太大，无法上传。请尝试上传小于100MB的文件。';
        statusCode = 413;
      } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        errorMessage = '意外的文件字段。请使用正确的字段名称上传文件。';
        statusCode = 400;
      } else {
        errorMessage = error.message;
      }
    } else if (error.message.includes('Unsupported file type')) {
      errorMessage = '不支持的文件类型。请上传MP4或WebM格式的视频文件。';
      statusCode = 415;
    } else {
      errorMessage = error.message;
    }

    res.status(statusCode).json({
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? {
        name: error.name,
        code: error.code,
        message: error.message
      } : undefined
    });
  }
};

// 删除帖子
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }

    // 查找帖子
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 验证权限（只有作者可以删除帖子）
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '没有权限删除此帖子' });
    }

    // 删除帖子关联的评论
    await Comment.deleteMany({ post: id });

    // 删除帖子关联的图片
    if (post.images && post.images.length > 0) {
      post.images.forEach(imagePath => {
        const fullPath = path.join(__dirname, '..', imagePath);
        fs.unlink(fullPath, err => {
          if (err) console.error('删除图片失败:', err);
        });
      });
    }

    // 删除帖子关联的视频
    if (post.videos && post.videos.length > 0) {
      post.videos.forEach(videoPath => {
        const fullPath = path.join(__dirname, '..', videoPath);
        fs.unlink(fullPath, err => {
          if (err) console.error('删除视频失败:', err);
        });
      });
    }

    // 删除帖子
    await Post.findByIdAndDelete(id);

    res.json({ message: '帖子删除成功' });
  } catch (error) {
    console.error('删除帖子失败:', error);
    res.status(500).json({ message: '删除帖子失败' });
  }
};

// 点赞帖子
exports.likePost = async (req, res) => {
  try {
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }

    // 查找帖子
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 检查用户是否已点赞
    const isLiked = post.likes.includes(req.user._id);

    if (isLiked) {
      return res.status(400).json({ message: '您已经点赞过此帖子' });
    }

    // 添加点赞
    post.likes.push(req.user._id);
    await post.save();

    res.json({
      message: '点赞成功',
      likes: post.likes
    });
  } catch (error) {
    console.error('点赞帖子失败:', error);
    res.status(500).json({ message: '点赞帖子失败' });
  }
};

// 取消点赞帖子
exports.unlikePost = async (req, res) => {
  try {
    const { id } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: '无效的帖子ID' });
    }

    // 查找帖子
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: '帖子不存在' });
    }

    // 检查用户是否已点赞
    const isLiked = post.likes.includes(req.user._id);

    if (!isLiked) {
      return res.status(400).json({ message: '您尚未点赞此帖子' });
    }

    // 移除点赞
    post.likes = post.likes.filter(like => like.toString() !== req.user._id.toString());
    await post.save();

    res.json({
      message: '取消点赞成功',
      likes: post.likes
    });
  } catch (error) {
    console.error('取消点赞帖子失败:', error);
    res.status(500).json({ message: '取消点赞帖子失败' });
  }
};

// 获取用户的帖子
exports.getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;

    // 验证ID格式
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: '无效的用户ID' });
    }

    // 查询用户的帖子
    const posts = await Post.find({ author: userId })
      .sort({ createdAt: -1 })
      .populate('author', 'username avatar')
      .lean();

    // 如果当前用户已登录，标记用户是否已点赞
    if (req.user) {
      for (const post of posts) {
        post.isLiked = post.likes.some(like => like.toString() === req.user._id.toString());
      }
    }

    res.json(posts);
  } catch (error) {
    console.error('获取用户帖子失败:', error);
    res.status(500).json({ message: '获取用户帖子失败' });
  }
};

// 检查图片文件是否存在
exports.checkImage = async (req, res) => {
  try {
    const { imagePath } = req.query;

    if (!imagePath) {
      return res.status(400).json({
        status: 'error',
        message: '缺少图片路径参数',
        exists: false
      });
    }

    console.log('检查图片文件:', imagePath);

    // 处理direct-file格式的路径
    let processedPath = imagePath;
    if (imagePath.includes('/direct-file/')) {
      processedPath = imagePath.replace('/direct-file/', '');
      console.log('处理direct-file路径:', processedPath);
    }

    // 提取文件名
    const fileName = processedPath.split(/[/\\]/).pop();
    console.log('提取的文件名:', fileName);

    // 尝试多种可能的路径格式
    const possiblePaths = [];

    // 1. 首先尝试原始路径（包含uploads前缀）
    if (processedPath.includes('uploads/')) {
      possiblePaths.push(path.join(__dirname, '..', processedPath));
    }

    // 2. 尝试仅文件名添加到uploads/posts目录中
    possiblePaths.push(path.join(__dirname, '..', 'uploads', 'posts', fileName));

    // 3. 如果imagePath包含子目录但不包含uploads，添加uploads前缀
    if (processedPath.includes('/') && !processedPath.includes('uploads/')) {
      possiblePaths.push(path.join(__dirname, '..', 'uploads', processedPath));
    }

    // 4. 尝试uploads/videos目录（对视频文件）
    possiblePaths.push(path.join(__dirname, '..', 'uploads', 'videos', fileName));

    // 5. 尝试uploads/avatars目录（对头像文件）
    possiblePaths.push(path.join(__dirname, '..', 'uploads', 'avatars', fileName));

    // 6. 尝试完整路径（处理Windows格式的完整路径）
    if (processedPath.includes(':\\') || processedPath.includes(':/')) {
      const windowsFullPath = processedPath.replace(/\//g, '\\');
      console.log('尝试Windows完整路径:', windowsFullPath);
      possiblePaths.push(windowsFullPath);

      // 提取文件名并尝试在标准目录中查找
      const fileNameFromFull = windowsFullPath.split('\\').pop();
      possiblePaths.push(path.join(__dirname, '..', 'uploads', 'posts', fileNameFromFull));
    }

    // 检查所有路径，返回第一个存在的文件
    let existingFilePath = null;
    let fullPath = null;
    let normalizedPath = null;

    for (const testPath of possiblePaths) {
      console.log('测试路径:', testPath);
      if (fs.existsSync(testPath)) {
        existingFilePath = testPath;
        fullPath = testPath;
        
        // 将绝对路径转换为相对于服务器根目录的路径
        normalizedPath = existingFilePath.replace(path.join(__dirname, '..'), '').replace(/\\/g, '/');
        if (normalizedPath.startsWith('/')) {
          normalizedPath = normalizedPath.substring(1);
        }
        
        console.log('找到文件:', existingFilePath);
        console.log('规范化路径:', normalizedPath);
        break;
      }
    }

    // 如果没有找到文件
    if (!existingFilePath) {
      console.log('所有测试路径都不存在文件');
      return res.json({
        status: 'error',
        message: '文件不存在',
        exists: false,
        testedPaths: possiblePaths
      });
    }

    // 获取文件信息
    const stats = fs.statSync(existingFilePath);
    const mimeType = mime.lookup(existingFilePath) || 'application/octet-stream';

    const fileInfo = {
      size: stats.size,
      sizeInKB: Math.round(stats.size / 1024),
      created: stats.birthtime,
      modified: stats.mtime,
      isFile: stats.isFile(),
      mimeType: mimeType
    };

    console.log('文件信息:', fileInfo);

    // 返回结果
    res.json({
      status: 'success',
      message: '文件存在',
      exists: true,
      path: normalizedPath,
      fullPath: fullPath,
      fileInfo: fileInfo,
      accessUrl: `/${normalizedPath}`
    });
  } catch (error) {
    console.error('检查图片文件失败:', error);
    res.status(500).json({
      status: 'error',
      message: '检查图片文件失败',
      error: error.message
    });
  }
};