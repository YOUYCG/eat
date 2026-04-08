const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const Recipe = require('./models/Recipe');
const seedDatabase = require('./seeds/seedDB');
const fs = require('fs');
const mime = require('mime-types');

// 加载环境变量
const envPath = path.resolve(__dirname, '.env');
console.log('尝试加载.env文件:', envPath);
const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('加载.env文件失败:', result.error);
  // 设置默认的JWT_SECRET
  process.env.JWT_SECRET = 'eat_app_jwt_secret_key_2025_05_08_secure_random_string';
  console.log('使用默认的JWT_SECRET');
} else {
  console.log('成功加载.env文件');
}

console.log('环境变量: PORT =', process.env.PORT);
console.log('环境变量: MONGODB_URI 已配置 =', !!process.env.MONGODB_URI);
console.log('环境变量: JWT_SECRET 已配置 =', !!process.env.JWT_SECRET);
console.log('环境变量: AUTO_SEED =', process.env.AUTO_SEED);

// 创建Express应用
const app = express();

// 请求日志中间件
app.use((req, res, next) => {
  const start = Date.now();
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);

  if (Object.keys(req.query).length > 0) {
    console.log('查询参数:', req.query);
  }

  // 捕获响应完成事件
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
  });

  next();
});

// 中间件
app.use(cors({
  origin: function(origin, callback) {
    // 允许所有来源访问API
    callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'Cache-Control', 'Pragma'],
  exposedHeaders: ['Content-Length', 'X-File-Path'],
  credentials: true, // 允许携带凭证
  maxAge: 86400 // 预检请求缓存时间，单位秒
}));

// 中间件
app.use(express.json());

// SPECIAL AUTH MIDDLEWARE
const { specialAuth } = require('./middleware/specialAuth');
app.use(specialAuth);

// 添加密码保护中间件
const { checkPasswordModification } = require('./middleware/passwordProtection');
app.use(checkPasswordModification);

// 添加OPTIONS请求预检响应
app.options('*', cors());

// 静态文件服务
app.use('/public', express.static(path.join(__dirname, 'public')));

// 添加专门的图片静态服务路径
app.use('/images', express.static(path.join(__dirname, 'public/images'), {
  maxAge: '1d',
  etag: true,
  lastModified: true,
  setHeaders: (res, path) => {
    // 设置内容类型
    if (path.endsWith('.jpg') || path.endsWith('.jpeg')) {
      res.setHeader('Content-Type', 'image/jpeg');
    } else if (path.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/png');
    } else if (path.endsWith('.gif')) {
      res.setHeader('Content-Type', 'image/gif');
    }

    // 添加调试信息到响应头
    res.setHeader('X-File-Path', path);

    // 设置强缓存，提高性能
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 缓存24小时
  }
}));

// 上传文件服务 - 强化配置
const uploadsPath = path.join(__dirname, 'uploads');
console.log('配置上传文件路径:', uploadsPath);

// 确保uploads目录存在
if (!fs.existsSync(uploadsPath)) {
  console.log('创建uploads目录');
  fs.mkdirSync(uploadsPath, { recursive: true });
}

// 确保uploads/posts目录存在
const postsUploadsPath = path.join(uploadsPath, 'posts');
if (!fs.existsSync(postsUploadsPath)) {
  console.log('创建uploads/posts目录');
  fs.mkdirSync(postsUploadsPath, { recursive: true });
}

// 确保uploads/videos目录存在
const videosUploadsPath = path.join(uploadsPath, 'videos');
if (!fs.existsSync(videosUploadsPath)) {
  console.log('创建uploads/videos目录');
  fs.mkdirSync(videosUploadsPath, { recursive: true });
}

// 确保uploads/avatars目录存在
const avatarsUploadsPath = path.join(uploadsPath, 'avatars');
if (!fs.existsSync(avatarsUploadsPath)) {
  console.log('创建uploads/avatars目录');
  fs.mkdirSync(avatarsUploadsPath, { recursive: true });
}

// 添加请求日志中间件
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 配置静态文件中间件 - 使用增强的Express静态文件服务配置
app.use('/uploads', (req, res, next) => {
  const fullPath = path.join(uploadsPath, req.url);
  const exists = fs.existsSync(fullPath);
  console.log(`[访问静态文件] 路径: ${fullPath}, 文件存在: ${exists ? '是' : '否'}`);

  // 如果是posts下的图片文件，添加更详细的日志
  if (req.url.startsWith('/posts/') && (req.url.endsWith('.jpg') || req.url.endsWith('.png') || req.url.endsWith('.jpeg') || req.url.endsWith('.gif'))) {
    console.log(`[帖子图片访问] 文件路径: ${fullPath}`);
    console.log(`[帖子图片访问] URL: ${req.url}`);
    console.log(`[帖子图片访问] 完整URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);

    // 如果文件不存在，尝试在posts目录下查找类似文件名
    if (!exists) {
      try {
        const fileName = req.url.split('/').pop();
        const postsDir = path.join(uploadsPath, 'posts');
        const files = fs.readdirSync(postsDir);

        console.log(`[帖子图片访问] 尝试查找类似文件: ${fileName}`);
        console.log(`[帖子图片访问] 目录内有 ${files.length} 个文件`);

        // 如果有文件，列出前5个供参考
        if (files.length > 0) {
          console.log(`[帖子图片访问] 目录内文件示例: ${files.slice(0, 5).join(', ')}`);
        }
      } catch (err) {
        console.error(`[帖子图片访问] 查找类似文件失败:`, err);
      }
    }
  }

  // 添加详细的CORS头 - 修改为特定域名而不是通配符
  res.header('Access-Control-Allow-Origin', req.headers.origin || 'http://localhost:8080');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control, Pragma');

  next();
}, express.static(uploadsPath, {
  maxAge: '1d',
  etag: true,
  lastModified: true,
  setHeaders: (res, path) => {
    // 设置内容类型
    if (path.endsWith('.jpg') || path.endsWith('.jpeg')) {
      res.setHeader('Content-Type', 'image/jpeg');
    } else if (path.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/png');
    } else if (path.endsWith('.gif')) {
      res.setHeader('Content-Type', 'image/gif');
    }

    // 添加调试信息到响应头
    res.setHeader('X-File-Path', path);
  }
}));

// 添加一个测试路由，用于专门处理帖子图片
app.get('/test-posts-image/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsPath, 'posts', filename);

  console.log(`[测试帖子图片] 请求文件: ${filename}`);
  console.log(`[测试帖子图片] 完整路径: ${filePath}`);

  // 检查文件是否存在
  const fileExists = fs.existsSync(filePath);
  console.log(`[测试帖子图片] 文件存在: ${fileExists ? '是' : '否'}`);

  if (fileExists) {
    // 设置正确的MIME类型
    let contentType = 'application/octet-stream';
    if (filename.endsWith('.jpg') || filename.endsWith('.jpeg')) {
      contentType = 'image/jpeg';
    } else if (filename.endsWith('.png')) {
      contentType = 'image/png';
    } else if (filename.endsWith('.gif')) {
      contentType = 'image/gif';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('X-File-Path', filePath);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 缓存24小时
    res.sendFile(filePath);
  } else {
    // 如果文件不存在，尝试列出目录内容
    try {
      const postsDir = path.join(uploadsPath, 'posts');
      const files = fs.readdirSync(postsDir);

      res.status(404).json({
        status: 'error',
        message: '文件不存在',
        requestedFile: filename,
        postsDirectory: postsDir,
        filesCount: files.length,
        filesSample: files.slice(0, 10) // 返回前10个文件名
      });
    } catch (err) {
      res.status(500).json({
        status: 'error',
        message: '查找文件失败',
        error: err.message
      });
    }
  }
});

// 添加直接文件重定向处理程序 - 确保前端可以通过简化的URL访问图片
app.get('/posts-img/:filename', (req, res) => {
  const filename = req.params.filename;

  console.log(`[帖子图片重定向] 请求: ${filename}`);

  // 对URL进行处理 - 直接重定向到正确的静态文件路径
  res.redirect(`/uploads/posts/${filename}`);
});

// 添加一个直接服务路由，不使用重定向 - 新增
app.get('/direct-posts-img/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsPath, 'posts', filename);

  console.log(`[直接帖子图片] 请求: ${filename}`);
  console.log(`[直接帖子图片] 路径: ${filePath}`);

  // 检查文件是否存在
  const fileExists = fs.existsSync(filePath);
  console.log(`[直接帖子图片] 文件存在: ${fileExists ? '是' : '否'}`);

  if (fileExists) {
    // 设置正确的MIME类型
    let contentType = 'application/octet-stream';
    if (filename.endsWith('.jpg') || filename.endsWith('.jpeg')) {
      contentType = 'image/jpeg';
    } else if (filename.endsWith('.png')) {
      contentType = 'image/png';
    } else if (filename.endsWith('.gif')) {
      contentType = 'image/gif';
    }

    // 设置更全面的响应头，确保图片正确加载
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-File-Path', filePath);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://localhost:8080');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    // 直接发送文件而不是重定向
    return res.sendFile(filePath);
  } else {
    // 如果文件不存在，尝试在posts目录中查找所有文件，看是否有相似名称
    try {
      const postsDir = path.join(uploadsPath, 'posts');
      const files = fs.readdirSync(postsDir);

      console.log(`[直接帖子图片] 文件不存在，搜索相似文件，目录中有 ${files.length} 个文件`);

      // 提取关键ID部分
      const idMatch = filename.match(/post-(\d+)/);
      if (idMatch && idMatch[1]) {
        const idPart = idMatch[1];
        const similarFiles = files.filter(file => file.includes(idPart));

        if (similarFiles.length > 0) {
          const bestMatch = similarFiles[0];
          const bestMatchPath = path.join(postsDir, bestMatch);

          console.log(`[直接帖子图片] 找到相似文件: ${bestMatch}`);

          // 设置MIME类型
          let contentType = 'application/octet-stream';
          if (bestMatch.endsWith('.jpg') || bestMatch.endsWith('.jpeg')) {
            contentType = 'image/jpeg';
          } else if (bestMatch.endsWith('.png')) {
            contentType = 'image/png';
          } else if (bestMatch.endsWith('.gif')) {
            contentType = 'image/gif';
          }

          res.setHeader('Content-Type', contentType);
          res.setHeader('X-File-Path', bestMatchPath);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://localhost:8080');
          res.setHeader('Access-Control-Allow-Credentials', 'true');

          return res.sendFile(bestMatchPath);
        }
      }

      // 如果没有找到相似文件，返回404错误
      return res.status(404).json({
        status: 'error',
        message: '文件不存在',
        requestedFile: filename,
        filesCount: files.length
      });
    } catch (err) {
      console.error(`[直接帖子图片] 错误:`, err);
      return res.status(500).json({
        status: 'error',
        message: '服务器错误',
        error: err.message
      });
    }
  }
});

// 添加专门的直接文件访问路由 - 简化版
app.get('/direct-file/:filename', (req, res) => {
  const filename = req.params.filename;

  console.log(`[直接文件访问] 请求文件: ${filename}`);

  // 确定文件类型和存储目录
  let directory = 'posts'; // 默认在posts目录查找

  if (filename.startsWith('video-')) {
    directory = 'videos';
  } else if (filename.includes('avatar')) {
    directory = 'avatars';
  }

  const filePath = path.join(uploadsPath, directory, filename);
  console.log(`[直接文件访问] 尝试路径: ${filePath}`);

  // 检查文件是否存在
  if (fs.existsSync(filePath)) {
    console.log(`[直接文件访问] 文件存在，发送文件`);

    // 设置MIME类型
    let contentType = 'application/octet-stream';
    if (filename.endsWith('.jpg') || filename.endsWith('.jpeg')) {
      contentType = 'image/jpeg';
    } else if (filename.endsWith('.png')) {
      contentType = 'image/png';
    } else if (filename.endsWith('.gif')) {
      contentType = 'image/gif';
    } else if (filename.endsWith('.mp4')) {
      contentType = 'video/mp4';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('X-File-Path', filePath);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://localhost:8080');
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    return res.sendFile(filePath);
  }

  // 如果找不到文件，尝试重定向
  console.log(`[直接文件访问] 文件不存在，重定向`);
  return res.redirect(`/uploads/${directory}/${filename}`);
});

// 添加日志中间件，记录静态文件访问
app.use('/uploads', (req, res, next) => {
  const startTime = Date.now();
  const fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;
  const filePath = path.join(uploadsPath, req.url);

  // 检查文件是否存在
  const fileExists = fs.existsSync(filePath);

  console.log(`[${new Date().toISOString()}] 静态文件请求开始:`, {
    url: req.url,
    fullUrl: fullUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    filePath: filePath,
    fileExists: fileExists
  });

  // 如果文件不存在，但有可能是使用了错误的路径模式，尝试重定向到正确的路径
  if (!fileExists && req.url) {
    // 提取文件名
    const fileName = req.url.split('/').pop();

    // 检查文件是否存在于uploads/posts目录中
    const postsFilePath = path.join(uploadsPath, 'posts', fileName);
    const postsFileExists = fs.existsSync(postsFilePath);

    if (postsFileExists) {
      console.log(`[${new Date().toISOString()}] 文件在posts目录中找到，重定向到:`, `/uploads/posts/${fileName}`);
      return res.redirect(`/uploads/posts/${fileName}`);
    }

    // 检查文件是否存在于uploads/videos目录中
    const videosFilePath = path.join(uploadsPath, 'videos', fileName);
    const videosFileExists = fs.existsSync(videosFilePath);

    if (videosFileExists) {
      console.log(`[${new Date().toISOString()}] 文件在videos目录中找到，重定向到:`, `/uploads/videos/${fileName}`);
      return res.redirect(`/uploads/videos/${fileName}`);
    }

    // 检查文件是否存在于uploads/avatars目录中
    const avatarsFilePath = path.join(uploadsPath, 'avatars', fileName);
    const avatarsFileExists = fs.existsSync(avatarsFilePath);

    if (avatarsFileExists) {
      console.log(`[${new Date().toISOString()}] 文件在avatars目录中找到，重定向到:`, `/uploads/avatars/${fileName}`);
      return res.redirect(`/uploads/avatars/${fileName}`);
    }
  }

  // 捕获响应完成事件
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] 静态文件请求完成:`, {
      url: req.url,
      statusCode: res.statusCode,
      duration: duration + 'ms',
      fileExists: fileExists
    });
  });

  // 捕获响应错误事件
  res.on('error', (err) => {
    console.error(`[${new Date().toISOString()}] 静态文件请求错误:`, {
      url: req.url,
      error: err.message,
      filePath: filePath,
      fileExists: fileExists
    });
  });

  next();
});

// 添加路径映射中间件，将post/1/格式的请求重定向到uploads/posts/目录
// 使用express.Router()创建一个新的路由器，避免使用path-to-regexp
const postRedirectRouter = express.Router();
postRedirectRouter.get('/*', (req, res) => {
  console.log(`[${new Date().toISOString()}] 检测到post文件请求:`, req.url);

  // 提取文件名
  const fileName = req.url.split('/').pop();

  // 构建新的URL
  const newUrl = `/uploads/posts/${fileName}`;
  console.log(`[${new Date().toISOString()}] 重定向到:`, newUrl);

  // 重定向到新的URL
  res.redirect(newUrl);
});
app.use('/post-files', postRedirectRouter);

// 添加图片文件存在性检查API
app.get('/api/check-file-existence', (req, res) => {
  const { filename } = req.query;

  if (!filename) {
    return res.status(400).json({
      error: '缺少文件名参数',
      status: 'error'
    });
  }

  console.log(`[图片检查API] 收到请求，文件名: ${filename}`);

  // 检查不同目录
  const results = {};
  const directories = ['posts', 'videos', 'avatars', ''];

  // 检查每个目录
  directories.forEach(dir => {
    const dirPath = dir ? path.join(uploadsPath, dir) : uploadsPath;
    const filePath = dir ? path.join(dirPath, filename) : path.join(uploadsPath, filename);
    const exists = fs.existsSync(filePath);

    results[dir || 'root'] = {
      path: filePath.replace(/\\/g, '/'),
      exists: exists
    };

    console.log(`[图片检查API] 检查 ${dir || 'root'} 目录: ${exists ? '文件存在' : '文件不存在'}`);

    // 如果文件存在，获取额外信息
    if (exists) {
      try {
        const stats = fs.statSync(filePath);
        const mimeType = mime.lookup(filePath) || 'application/octet-stream';

        results[dir || 'root'].stats = {
          size: stats.size,
          sizeInKB: Math.round(stats.size / 1024),
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime,
          isFile: stats.isFile(),
          mimeType: mimeType
        };

        // 构建可访问的URL
        const accessUrl = dir
          ? `/uploads/${dir}/${filename}`
          : `/uploads/${filename}`;

        results[dir || 'root'].accessUrl = accessUrl;
      } catch (err) {
        console.error(`[图片检查API] 获取文件信息失败:`, err);
        results[dir || 'root'].error = err.message;
      }
    }
  });

  // 如果文件名以post-开头，尝试查找类似文件
  const similarFiles = [];
  if (filename.startsWith('post-')) {
    try {
      const postsDir = path.join(uploadsPath, 'posts');
      if (fs.existsSync(postsDir)) {
        const files = fs.readdirSync(postsDir);

        // 查找类似文件
        const matches = files.filter(file =>
          file.startsWith('post-') &&
          (file.includes(filename.substring(5, 15)) ||
           file.endsWith(filename.substring(filename.lastIndexOf('.'))))
        );

        matches.forEach(match => {
          const matchPath = path.join(postsDir, match);
          const accessUrl = `/uploads/posts/${match}`;

          similarFiles.push({
            filename: match,
            path: matchPath.replace(/\\/g, '/'),
            accessUrl: accessUrl
          });
        });
      }
    } catch (err) {
      console.error(`[图片检查API] 查找类似文件失败:`, err);
    }
  }

  // 返回结果
  res.json({
    status: 'success',
    filename: filename,
    results: results,
    uploadsPath: uploadsPath.replace(/\\/g, '/'),
    similarFiles: similarFiles.length > 0 ? similarFiles : undefined
  });
});

// 添加静态文件错误处理中间件
app.use('/uploads', (err, req, res, next) => {
  const filePath = path.join(uploadsPath, req.url);
  const fileExists = fs.existsSync(filePath);

  console.error(`[${new Date().toISOString()}] 静态文件服务错误:`, {
    url: req.url,
    error: err.message,
    stack: err.stack,
    filePath: filePath,
    fileExists: fileExists
  });

  // 继续传递错误
  next(err);
});

// MongoDB Atlas连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';

// 连接到MongoDB并检查数据
const connectAndSeedDB = async () => {
  // 设置重试参数
  const maxRetries = 5;
  const retryDelay = 3000; // 3秒
  let retryCount = 0;
  let connected = false;

  // 设置更详细的连接选项
  const mongooseOptions = {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 10000, // 增加超时时间到10秒
    socketTimeoutMS: 45000, // 套接字超时
  };

  console.log('MongoDB连接选项:', mongooseOptions);

  while (retryCount < maxRetries && !connected) {
    try {
      // 连接到MongoDB
      console.log(`正在连接到MongoDB (尝试 ${retryCount + 1}/${maxRetries}):`, MONGODB_URI);

      await mongoose.connect(MONGODB_URI, mongooseOptions);
      console.log('MongoDB连接成功');
      connected = true;

      // 监听连接事件
      mongoose.connection.on('connected', () => {
        console.log('Mongoose连接已建立');
      });

      mongoose.connection.on('error', (err) => {
        console.error('Mongoose连接错误:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.log('Mongoose连接已断开');
      });
    } catch (err) {
      console.error(`MongoDB连接失败 (尝试 ${retryCount + 1}/${maxRetries}):`, err.message);

      if (err.name === 'MongoServerSelectionError') {
        console.error('无法连接到MongoDB服务器，请检查连接字符串和网络连接');
      } else if (err.name === 'MongoParseError') {
        console.error('MongoDB连接字符串格式错误');
        break; // 如果是连接字符串格式错误，不再重试
      }

      retryCount++;

      if (retryCount < maxRetries) {
        console.log(`等待 ${retryDelay}ms 后重试...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }
  }

  if (!connected) {
    console.error(`MongoDB连接失败，已尝试 ${maxRetries} 次`);
    return; // 不再继续执行后续代码
  }

  try {
    // 检查数据库中是否有食谱数据
    const recipeCount = await Recipe.countDocuments();
    console.log(`数据库中有 ${recipeCount} 个食谱`);

    // 检查数据库中是否有用户数据
    try {
      const User = mongoose.model('User');
      const userCount = await User.countDocuments();
      console.log(`数据库中有 ${userCount} 个用户`);
    } catch (err) {
      console.log('User模型不存在或查询失败:', err.message);
    }

    // 检查数据库中是否有帖子数据
    try {
      const Post = mongoose.model('Post');
      const postCount = await Post.countDocuments();
      console.log(`数据库中有 ${postCount} 个帖子`);
    } catch (err) {
      console.log('Post模型不存在或查询失败:', err.message);
    }

    // 如果没有食谱数据且启用了自动种子功能，则导入初始数据
    if (recipeCount === 0 && process.env.AUTO_SEED === 'true') {
      console.log('数据库为空，开始导入初始数据...');
      await seedDatabase();
      console.log('初始数据导入完成');
    }
  } catch (err) {
    console.error('数据库初始化失败:', err);
    console.error('错误详情:', err.message);
    console.error('错误堆栈:', err.stack);
  }
};

// 调用连接和种子函数
connectAndSeedDB();

// 添加测试API端点
app.get('/api/test', (req, res) => {
  console.log('测试API端点被访问');
  res.json({
    status: 'success',
    message: 'API服务器正常工作',
    timestamp: new Date().toISOString()
  });
});

// 添加数据库测试端点
app.get('/api/db-test', async (req, res) => {
  try {
    console.log('数据库测试端点被访问');

    // 检查MongoDB连接状态
    const isConnected = mongoose.connection.readyState === 1;

    if (!isConnected) {
      return res.status(500).json({
        status: 'error',
        message: 'MongoDB未连接',
        readyState: mongoose.connection.readyState
      });
    }

    // 尝试简单查询
    const recipeCount = await Recipe.countDocuments();

    // 尝试获取一个食谱
    const sampleRecipe = await Recipe.findOne().select('name description');

    res.json({
      status: 'success',
      message: 'MongoDB连接正常',
      data: {
        recipeCount,
        sampleRecipe: sampleRecipe || null
      }
    });
  } catch (error) {
    console.error('数据库测试失败:', error);
    res.status(500).json({
      status: 'error',
      message: '数据库测试失败',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    });
  }
});

// 添加一个安全的URL重定向处理，不使用Router，避免path-to-regexp错误
app.get('/post/:id/*', (req, res) => {
  const fileName = req.params[0];
  if (fileName) {
    res.redirect(`/uploads/posts/${fileName}`);
  } else {
    res.status(404).send('文件未找到');
  }
});

// 路由
app.get('/', (req, res) => {
  res.send('欢迎使用吃啥好呢API');
});

// 导入路由
const recipeRoutes = require('./routes/recipes');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const danmakuRoutes = require('./routes/danmakuRoutes');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');

// 使用路由
app.use('/api/recipes', recipeRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/danmakus', danmakuRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);

// 添加直接的登录和注册路由 - 使用loginController统一处理所有登录请求
const { login } = require('./controllers/loginController');
const { registerUser, forgotPassword, resetPassword } = require('./controllers/userController');

// 标准路由及直接路由兼容 - 使用loginController.login处理所有登录请求
app.post('/api/login', (req, res) => {
  console.log('直接登录路由 /api/login 被调用');
  return login(req, res);
});
app.post('/api/register', registerUser);
app.post('/api/forgot-password', forgotPassword);
app.put('/api/reset-password/:token', resetPassword);

// 添加数据库状态API
app.get('/api/db-status', async (req, res) => {
  try {
    const recipeCount = await Recipe.countDocuments();
    let userCount = 0;

    try {
      const User = mongoose.model('User');
      userCount = await User.countDocuments();
    } catch (err) {
      console.log('User模型不存在或查询失败:', err.message);
    }

    res.json({
      status: 'success',
      data: {
        recipes: recipeCount,
        users: userCount,
        connected: mongoose.connection.readyState === 1
      }
    });
  } catch (error) {
    console.error('获取数据库状态失败:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});

// 添加帮助端点用于调试静态文件
app.get('/api/uploads-check', (req, res) => {
  console.log('检查上传文件目录');
  const postsDir = path.join(__dirname, 'uploads/posts');

  try {
    // 检查目录是否存在
    if (!fs.existsSync(postsDir)) {
      return res.status(404).json({
        status: 'error',
        message: '上传目录不存在',
        path: postsDir
      });
    }

    // 列出目录中的文件
    const files = fs.readdirSync(postsDir);

    // 返回文件列表和相关信息
    return res.json({
      status: 'success',
      message: '上传目录检查成功',
      directory: {
        path: postsDir,
        url: '/uploads/posts/'
      },
      files: files.map(file => ({
        name: file,
        url: `/uploads/posts/${file}`,
        fullPath: path.join(postsDir, file)
      }))
    });
  } catch (error) {
    console.error('检查上传目录失败:', error);
    return res.status(500).json({
      status: 'error',
      message: '检查上传目录失败',
      error: error.message
    });
  }
});

// 添加测试端点以验证静态文件服务
app.get('/api/test-static', (req, res) => {
  console.log('测试静态文件服务端点被访问');

  // 获取上传目录中的第一个图片文件
  const postsDir = path.join(__dirname, 'uploads/posts');

  try {
    // 检查目录是否存在
    if (!fs.existsSync(postsDir)) {
      return res.status(404).send('上传目录不存在');
    }

    // 列出目录中的文件
    const files = fs.readdirSync(postsDir);

    if (files.length === 0) {
      return res.status(404).send('上传目录中没有文件');
    }

    // 获取第一个图片文件
    const firstImage = files[0];

    // 返回一个简单的测试页面链接
    return res.send('静态文件服务测试。请访问 /test-image.html 查看测试页面。');
  } catch (error) {
    console.error('测试静态文件服务失败:', error);
    res.status(500).send('测试静态文件服务失败: ' + error.message);
  }
});

// 404处理中间件
app.use((req, res, next) => {
  console.log(`[404] 未找到路由: ${req.method} ${req.url}`);
  res.status(404).json({
    status: 'error',
    message: '未找到请求的资源'
  });
});

// 检查数据库连接
const checkDBConnection = async () => {
  try {
    const isConnected = mongoose.connection.readyState === 1;
    console.log(`数据库连接状态: ${isConnected ? '已连接' : '未连接'}`);

    if (isConnected) {
      // 尝试执行一个简单的查询，确保连接正常工作
      const settingCount = await mongoose.connection.db.collection('settings').countDocuments();
      console.log(`数据库中有 ${settingCount} 个设置文档`);
    }

    return isConnected;
  } catch (error) {
    console.error('检查数据库连接失败:', error);
    return false;
  }
};

// 启动服务器
const PORT = process.env.PORT || 5001; // 修改为5001端口
app.listen(PORT, async () => {
  console.log(`服务器正在运行在端口 ${PORT}`);

  // 检查数据库连接
  const isConnected = await checkDBConnection();
  if (!isConnected) {
    console.error('数据库未连接，尝试重新连接...');
    try {
      // 断开当前连接
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }

      // 重新连接
      console.log('尝试重新连接到MongoDB...');
      await connectAndSeedDB();

      // 再次检查连接
      const reconnected = await checkDBConnection();
      if (reconnected) {
        console.log('数据库重新连接成功');
      } else {
        console.error('数据库重新连接失败');
      }
    } catch (error) {
      console.error('重新连接数据库失败:', error);
    }
  }
});
