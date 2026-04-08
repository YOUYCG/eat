import { API_URL } from '../config';

/**
 * 处理图片URL，根据不同的图片路径格式返回完整的URL
 * @param {string} image 图片路径
 * @param {boolean} debug 是否打印调试信息
 * @returns {string} 完整的图片URL
 */
export function getImageUrl(image, debug = false) {
  // 增强错误处理，确保image是有效值
  if (!image || typeof image !== 'string') {
    if (debug) console.log('无效的图片路径:', image);
    // 返回默认图片而非空字符串
    return getDefaultImageUrl('/images/default-food.jpg');
  }

  if (debug) console.log('处理图片URL:', image);

  try {
    // 如果是完整URL，直接返回
    if (image.startsWith('http')) {
      if (debug) console.log('完整URL，直接返回:', image);
      return image;
    }

    // 判断是否是默认图片路径（以/images开头）
    if (image.startsWith('/images/')) {
      return getDefaultImageUrl(image);
    }

    // 使用配置文件中的后端服务器地址，而不是硬编码
    const backendServer = API_URL.replace('/api', '');

    // 提取文件名 - 从路径中获取最后一个斜杠后的部分
    const fileName = image.split(/[/\\]/).pop();

    if (debug) console.log('提取的文件名:', fileName);

    // 使用新的直接帖子图片访问路径 - 优先使用直接文件服务而不是重定向
    const imageUrl = `${backendServer}/direct-posts-img/${fileName}`;
    if (debug) console.log('使用直接图片路径:', imageUrl);
    return imageUrl;
  } catch (error) {
    console.error('处理图片URL时出错:', error);
    return getDefaultImageUrl('/images/default-food.jpg');
  }
}

/**
 * 获取默认图片的完整URL（确保默认图片能够正确加载）
 * @param {string} defaultImagePath 默认图片路径
 * @returns {string} 完整的默认图片URL
 */
export function getDefaultImageUrl(defaultImagePath) {
  // 如果已经是完整URL，直接返回
  if (defaultImagePath.startsWith('http')) {
    return defaultImagePath;
  }
  
  // 确保路径以/开头
  const normalizedPath = defaultImagePath.startsWith('/') ? 
    defaultImagePath : `/${defaultImagePath}`;
  
  // 获取基本URL
  const backendServer = API_URL.replace('/api', '');
  
  // 创建完整URL
  const fullUrl = `${backendServer}${normalizedPath}`;
  
  console.log('处理默认图片URL:', defaultImagePath, '->', fullUrl);
  return fullUrl;
}

/**
 * 获取多个可能的图片URL尝试列表
 * @param {string} image 图片路径
 * @param {boolean} debug 是否打印调试信息
 * @returns {Array} URL尝试列表
 */
export function getImageUrls(image, debug = false) {
  // 增强错误处理，确保image是有效值
  if (!image || typeof image !== 'string') {
    if (debug) console.log('无效的图片路径:', image);
    return ['/images/default-food.jpg'];
  }

  if (debug) console.log('生成图片URL列表:', image);

  try {
    // 如果是完整URL，直接返回
    if (image.startsWith('http')) {
      if (debug) console.log('完整URL，直接返回:', image);
      return [image];
    }

    // 使用配置文件中的后端服务器地址 (解决端口不匹配问题)
    const backendServer = API_URL.replace('/api', '');

    // 提取文件名 - 从路径中获取最后一个斜杠后的部分
    const fileName = image.split(/[/\\]/).pop();

    // 使用时间戳作为缓存清除参数
    const cacheBuster = `?t=${Date.now()}`;

    // 尝试提取ID部分 (对于post-1234-5678.jpg格式)
    let idPart = '';
    const idMatch = fileName.match(/post-(\d+)/);
    if (idMatch && idMatch[1]) {
      idPart = idMatch[1];
      if (debug) console.log('提取的ID部分:', idPart);
    }

    // 提取文件扩展名
    const fileExt = fileName.includes('.') ? fileName.substring(fileName.lastIndexOf('.')) : '';

    if (debug) {
      console.log('提取的文件名:', fileName);
      console.log('文件扩展名:', fileExt);
    }

    // 生成不同的URL尝试列表
    const urls = [
      // 1. 优先使用direct-posts-img路径（新增，直接文件服务）
      `${backendServer}/direct-posts-img/${fileName}`,

      // 2. 使用direct-posts-img路径带缓存清除参数（新增）
      `${backendServer}/direct-posts-img/${fileName}${cacheBuster}`,

      // 3. 使用posts-img路径（重定向方式）
      `${backendServer}/posts-img/${fileName}`,

      // 4. 使用test-posts-image路径
      `${backendServer}/test-posts-image/${fileName}`,

      // 5. 使用direct-file路径
      `${backendServer}/direct-file/${fileName}`,

      // 6. 如果有ID部分，尝试使用ID部分构建URL
      idPart ? `${backendServer}/direct-posts-img/post-${idPart}${fileExt}` : null,

      // 7. 尝试普通的uploads/posts路径
      `${backendServer}/uploads/posts/${fileName}`,

      // 8. 如果原始路径中包含uploads，使用原始路径
      image.includes('uploads/') ? `${backendServer}/${image}` : null,

      // 9. 尝试原始路径（不修改）
      `${backendServer}${image.startsWith('/') ? '' : '/'}${image}`,

      // 10. 最后尝试默认图片
      '/images/default-food.jpg'
    ].filter(Boolean); // 移除空值

    if (debug) {
      console.log('生成的URL尝试列表:');
      urls.forEach((url, index) => console.log(`  ${index + 1}. ${url}`));
    }

    return urls;
  } catch (error) {
    console.error('处理图片URL列表时出错:', error);
    return ['/images/default-food.jpg'];
  }
}

/**
 * 验证图片URL是否有效
 * @param {string} imageUrl 图片URL
 * @param {Function} onSuccess 成功回调
 * @param {Function} onError 失败回调
 */
export function validateImageUrl(imageUrl, onSuccess, onError) {
  const img = new Image();

  img.onload = function() {
    if (typeof onSuccess === 'function') {
      onSuccess(imageUrl);
    }
  };

  img.onerror = function() {
    if (typeof onError === 'function') {
      onError(imageUrl);
    }
  };

  img.src = imageUrl;
}