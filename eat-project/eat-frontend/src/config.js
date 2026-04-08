// 生成环境变量配置
const isDev = process.env.NODE_ENV === 'development';

// API基础URL
export const API_URL = isDev
    ? 'http://localhost:5001/api' // 开发环境，指向本地后端API
    : '/api'; // 生产环境，使用相对路径，依赖反向代理

// 图片基础URL
export const IMAGES_URL = isDev
    ? 'http://localhost:5001/uploads' // 开发环境，指向本地上传目录
    : '/uploads'; // 生产环境，使用相对路径，依赖反向代理

// 每页数量
export const PAGE_SIZE = 10;

// 默认头像
export const DEFAULT_AVATAR = '/images/default-avatar.png';

// 默认食物图片
export const DEFAULT_FOOD_IMAGE = '/images/default-food.jpg';

// 允许的文件类型
export const ALLOWED_FILE_TYPES = {
  IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  VIDEO: ['video/mp4', 'video/webm', 'video/ogg']
};

// 最大文件大小 (字节)
export const MAX_FILE_SIZE = {
  IMAGE: 5 * 1024 * 1024, // 5MB
  VIDEO: 50 * 1024 * 1024 // 50MB
};
