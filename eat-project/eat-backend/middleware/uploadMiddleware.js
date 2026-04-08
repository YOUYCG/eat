const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 确保上传目录存在
const ensureDirectoryExists = (directory) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
    console.log(`创建目录: ${directory}`);
  }
};

// 初始化上传目录
const initUploadDirectories = () => {
  const directories = [
    'uploads/avatars',
    'uploads/recipes',
    'uploads/recipes/steps'
  ];

  directories.forEach(dir => ensureDirectoryExists(dir));
};

// 初始化目录
initUploadDirectories();

// 头像存储配置
const avatarStorage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/avatars/');
  },
  filename: function(req, file, cb) {
    // 使用用户ID和时间戳命名文件，避免重名
    const userId = req.user._id;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `${userId}-${timestamp}${ext}`);
  }
});

// 食谱图片存储配置
const recipeStorage = multer.diskStorage({
  destination: function(req, file, cb) {
    // 根据字段名确定存储路径
    let uploadPath = 'uploads/recipes/';

    if (file.fieldname.startsWith('stepImages')) {
      uploadPath = 'uploads/recipes/steps/';
    }

    cb(null, uploadPath);
  },
  filename: function(req, file, cb) {
    // 使用用户ID、时间戳和字段名命名文件，避免重名
    const userId = req.user._id;
    const timestamp = Date.now();
    const fieldIdentifier = file.fieldname.replace(/\[|\]/g, '-');
    const ext = path.extname(file.originalname);
    cb(null, `${userId}-${fieldIdentifier}-${timestamp}${ext}`);
  }
});

// 文件过滤器
const imageFileFilter = (req, file, cb) => {
  // 只接受图片文件
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('只能上传图片文件！'), false);
  }
};

// 创建头像上传中间件
const upload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 1024 * 1024 * 2 // 限制文件大小为2MB
  },
  fileFilter: imageFileFilter
});

// 创建食谱图片上传中间件
const recipeUpload = multer({
  storage: recipeStorage,
  limits: {
    fileSize: 1024 * 1024 * 5 // 限制文件大小为5MB
  },
  fileFilter: imageFileFilter
});

module.exports = { upload, recipeUpload };
