import { IMAGES_URL } from '../config';

/**
 * 统一处理图片URL
 * @param {string} imagePath - 图片路径
 * @returns {string} 完整的图片URL
 */
export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  
  // 如果已经是完整URL（以http或https开头），则直接返回
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  
  // 如果是相对路径且不是以/开头，添加/
  if (!imagePath.startsWith('/')) {
    imagePath = `/${imagePath}`;
  }
  
  // 如果路径已经包含/uploads，则去掉IMAGES_URL中的/uploads
  if (imagePath.startsWith('/uploads/')) {
    return `${IMAGES_URL.replace('/uploads', '')}${imagePath}`;
  }
  
  return `${IMAGES_URL}${imagePath}`;
};

/**
 * 统一处理视频URL
 * @param {string} videoPath - 视频路径
 * @returns {string} 完整的视频URL
 */
export const getVideoUrl = (videoPath) => {
  // 视频URL处理与图片类似
  return getImageUrl(videoPath);
};

/**
 * 统一处理头像URL
 * @param {string} avatarPath - 头像路径
 * @returns {string} 完整的头像URL
 */
export const getAvatarUrl = (avatarPath) => {
  return getImageUrl(avatarPath);
};

/**
 * 规范化API路径
 * @param {string} path - API路径
 * @returns {string} 规范化后的API路径
 */
export const normalizeApiPath = (path) => {
  if (!path) return '';
  
  // 确保路径以/开头
  if (!path.startsWith('/')) {
    path = `/${path}`;
  }
  
  return path;
}; 