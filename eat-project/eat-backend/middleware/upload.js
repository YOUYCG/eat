const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads/posts');
const videoDir = path.join(__dirname, '../uploads/videos');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

if (!fs.existsSync(videoDir)) {
  fs.mkdirSync(videoDir, { recursive: true });
}

// 配置存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // 根据文件类型选择不同的存储目录
    if (file.mimetype.startsWith('video/')) {
      cb(null, videoDir);
    } else {
      cb(null, uploadDir);
    }
  },
  filename: function (req, file, cb) {
    // 生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);

    // 根据文件类型添加不同的前缀
    const prefix = file.mimetype.startsWith('video/') ? 'video-' : 'post-';
    cb(null, prefix + uniqueSuffix + ext);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
  // 接受图片和视频文件
  if (file.mimetype.startsWith('image/') ||
      file.mimetype === 'video/mp4' ||
      file.mimetype === 'video/webm') {
    cb(null, true);
  } else {
    cb(new Error('只能上传图片(jpg/png/gif)或视频(mp4/webm)文件！'), false);
  }
};

// 创建multer实例
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 限制文件大小为100MB，适应视频文件
  }
});

module.exports = upload;