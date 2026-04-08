<template>
  <div class="post-card theme-card" @click="navigateToPost">
    <!-- 删除按钮 -->
    <div
      v-if="showRemoveButton && onRemove"
      class="post-remove-button"
      @click.stop="handleRemove"
    >
      <el-icon><Delete /></el-icon>
    </div>

    <div class="post-header">
      <div class="user-info">
        <div class="user-avatar" v-if="post.author.avatar">
          <img :src="getAvatarUrl(post.author.avatar)" alt="用户头像" />
        </div>
        <div class="user-avatar" v-else>
          {{ post.author.username.charAt(0) }}
        </div>
        <div class="user-details">
          <div class="username">{{ post.author.username }}</div>
          <div class="post-time">{{ formatDate(post.createdAt) }}</div>
        </div>
      </div>
      <div class="post-category" v-if="post.category">
        {{ post.category }}
      </div>
    </div>

    <div class="post-content">
      <h3 class="post-title">{{ post.title }}</h3>
      <p class="post-text">{{ truncateText(post.content) }}</p>

      <div class="post-videos" v-if="post.videos && post.videos.length > 0">
        <div class="post-video-container">
          <div class="video-badge">
            <el-icon><video-camera /></el-icon>
            视频
          </div>
          <div class="video-thumbnail">
            <!-- 加载状态 -->
            <div v-if="videoLoading && !videoThumbnail" class="thumbnail-loading">
              <el-icon class="loading-icon"><Loading /></el-icon>
              <span>生成缩略图...</span>
            </div>

            <!-- 错误状态 -->
            <div v-else-if="videoError && !videoThumbnail" class="thumbnail-error">
              <el-icon><VideoPlay /></el-icon>
              <span>视频预览</span>
            </div>

            <!-- 缩略图 -->
            <img
              v-else
              :src="videoThumbnail || '/video-thumbnail.jpg'"
              alt="视频缩略图"
              class="video-image"
            />

            <div class="play-icon">
              <el-icon><video-play /></el-icon>
            </div>
          </div>

          <!-- 隐藏的视频元素用于生成缩略图 -->
          <video
            ref="videoElement"
            :src="getVideoUrl(post.videos[0])"
            style="display: none;"
            preload="metadata"
            @loadedmetadata="generateVideoThumbnail"
            @error="handleVideoError"
            @timeupdate="handleTimeUpdate"
            crossorigin="anonymous"
          ></video>
        </div>
      </div>

      <div class="post-images" v-if="post.images && post.images.length > 0">
        <div
          v-for="(image, index) in post.images.slice(0, 3)"
          :key="index"
          class="post-image-container"
        >
          <div v-if="imageLoading[index]" class="image-loading">
            <el-icon class="loading-icon"><Loading /></el-icon>
            <span>加载中...</span>
          </div>
          <div v-if="imageErrors[index]" class="image-error">
            <el-icon><Picture /></el-icon>
            <span>图片加载失败</span>
            <div class="error-path" v-if="debugMode">
              路径: {{ image }}
            </div>
            <div class="error-buttons">
              <el-button
                size="small"
                type="primary"
                @click.stop="retryLoadImage(index, image)"
                class="retry-button"
              >
                重试
              </el-button>
              <el-button
                size="small"
                type="info"
                @click.stop="toggleDebugMode"
                class="debug-button"
              >
                {{ debugMode ? '隐藏调试' : '显示调试' }}
              </el-button>
            </div>
          </div>
          <img
            :src="getImageUrl(image)"
            :alt="`帖子图片 ${index + 1}`"
            class="post-image"
            @error="(e) => handleImageError(e, index)"
            @load="(e) => handleImageLoad(e, index)"
            :class="{ 'image-hidden': imageLoading[index] || imageErrors[index] }"
          />
          <div class="image-count" v-if="index === 2 && post.images.length > 3">
            +{{ post.images.length - 3 }}
          </div>
        </div>
      </div>

      <div class="recipe-preview" v-if="post.recipe">
        <div class="recipe-preview-image">
          <img v-lazy="getImageUrl(post.recipe.image)" :alt="post.recipe.name" />
        </div>
        <div class="recipe-preview-info">
          <h4>{{ post.recipe.name }}</h4>
          <p>{{ truncateText(post.recipe.description, 50) }}</p>
        </div>
      </div>
    </div>

    <div class="post-footer">
      <div class="post-actions">
        <div
          class="action-item"
          :class="{ liked: post.isLiked }"
          @click.stop="handleLike"
        >
          <span class="like-icon">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              :fill="post.isLiked ? '#ff4d6d' : 'none'"
              :stroke="post.isLiked ? '#ff4d6d' : '#bbb'"
              stroke-width="2"
              style="display: block;"
            >
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              />
            </svg>
          </span>
          <span class="like-count">{{ formatLikeCount(Array.isArray(post.likes) ? post.likes.length : 0) }}</span>
        </div>
        <div class="action-item">
          <el-icon><ChatDotRound /></el-icon>
          <span>{{ post.commentCount || 0 }}</span>
        </div>
        <div class="action-item" @click.stop="handleFavorite">
          <el-icon :class="{ 'is-favorited': isFavorited }"><StarFilled v-if="isFavorited" /><Star v-else /></el-icon>
          <span>收藏</span>
        </div>
        <div class="action-item" @click.stop="handleShare">
          <el-icon><Share /></el-icon>
          <span>分享</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, computed, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Star, StarFilled, ChatDotRound, Share, VideoCamera, VideoPlay, Loading, Picture, Delete } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { useCommunityStore } from '../../stores/community';
import { useUserStore } from '../../stores/user';
import { API_URL } from '../../config';
import { getImageUrl } from '../../utils/imageUtils';
// eslint-disable-next-line no-unused-vars
import axios from 'axios';

export default defineComponent({
  name: 'PostCard',
  components: {
    Star,
    StarFilled,
    ChatDotRound,
    Share,
    VideoCamera,
    VideoPlay,
    Loading,
    Picture,
    Delete
  },
  props: {
    post: {
      type: Object,
      required: true
    },
    showRemoveButton: {
      type: Boolean,
      default: false
    },
    onRemove: {
      type: Function,
      default: null
    }
  },
  setup(props) {
    const router = useRouter();
    const communityStore = useCommunityStore();
    const userStore = useUserStore();
    const videoElement = ref(null);
    const videoThumbnail = ref('');
    const videoLoading = ref(false);
    const videoError = ref(false);

    // 图片加载状态
    const imageLoading = ref({});
    const imageErrors = ref({});

    // 调试模式
    const debugMode = ref(false);

    // 收藏状态
    const isFavorited = ref(false);

    // 调试输出帖子图片数据
    if (props.post.images && props.post.images.length > 0) {
      console.log(`帖子 ${props.post._id} 图片数量:`, props.post.images.length);
      console.log(`帖子 ${props.post._id} 图片数据:`, props.post.images);
      props.post.images.forEach((img, index) => {
        console.log(`帖子 ${props.post._id} 图片 ${index + 1}:`, img);

        // 尝试解析图片路径格式
        try {
          const isFullUrl = img.startsWith('http');
          const hasUploadPrefix = img.includes('uploads/');
          const isPostFormat = img.startsWith('post/');

          console.log(`图片 ${index + 1} 路径分析:`, {
            原始路径: img,
            是否完整URL: isFullUrl,
            是否包含uploads前缀: hasUploadPrefix,
            是否为post格式: isPostFormat,
            文件名: img.split('/').pop()
          });

          // 预先计算可能的URL
          const baseUrl = API_URL.replace('/api', '');
          const fileName = img.split('/').pop();

          console.log(`图片 ${index + 1} 可能的URL:`, {
            直接使用: getImageUrl(img, false),
            uploads格式: `${baseUrl}/uploads/posts/${fileName}`,
            相对路径: `/uploads/posts/${fileName}`
          });
        } catch (err) {
          console.error(`分析图片 ${index + 1} 路径时出错:`, err);
        }
      });
    }

    // 调试输出帖子视频数据
    if (props.post.videos && props.post.videos.length > 0) {
      console.log(`帖子 ${props.post._id} 视频数量:`, props.post.videos.length);
      console.log(`帖子 ${props.post._id} 视频数据:`, props.post.videos);
      props.post.videos.forEach((video, index) => {
        console.log(`帖子 ${props.post._id} 视频 ${index + 1}:`, video);
      });
    }

    const isAuthenticated = computed(() => userStore.isAuthenticated);

    // 获取头像URL
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) return '';

      // 如果是完整URL，直接返回
      if (avatarPath.startsWith('http')) {
        return avatarPath;
      }

      // 使用配置文件中的后端服务器地址
      const backendServer = API_URL.replace('/api', '');

      // 提取文件名
      const fileName = avatarPath.split(/[/\\]/).pop();

      // 返回完整的头像URL
      return `${backendServer}/uploads/avatars/${fileName}`;
    };

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (imagePath) => {
      console.log('PostCard处理图片路径:', imagePath);

      if (!imagePath) {
        console.error('图片路径为空');
        return '/images/default-food.jpg';
      }

      // 使用优化后的getImageUrl函数
      return getImageUrl(imagePath, true); // 开启调试日志
    };

    // 格式化日期
    const formatDate = (dateString) => {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffSec < 60) {
        return '刚刚';
      } else if (diffMin < 60) {
        return `${diffMin}分钟前`;
      } else if (diffHour < 24) {
        return `${diffHour}小时前`;
      } else if (diffDay < 30) {
        return `${diffDay}天前`;
      } else {
        return date.toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
    };

    // 截断文本
    const truncateText = (text, maxLength = 150) => {
      if (!text) return '';
      if (text.length <= maxLength) return text;
      return text.substring(0, maxLength) + '...';
    };

    // 导航到帖子详情
    const navigateToPost = () => {
      router.push(`/post/${props.post._id}`);
    };

    // 处理点赞
    const handleLike = async () => {
      if (!isAuthenticated.value) {
        ElMessage.warning('请先登录后再点赞');
        router.push('/login');
        return;
      }

      try {
        if (props.post.isLiked) {
          await communityStore.unlikePost(props.post._id);
          ElMessage.success('已取消点赞');
        } else {
          await communityStore.likePost(props.post._id);
          ElMessage.success('点赞成功');
        }
      } catch (error) {
        console.error('点赞操作失败:', error);
      }
    };

    // 处理收藏
    const handleFavorite = async () => {
      if (!isAuthenticated.value) {
        ElMessage.warning('请先登录后再收藏');
        router.push('/login');
        return;
      }

      try {
        if (isFavorited.value) {
          await userStore.removePostFromFavorites(props.post._id);
          isFavorited.value = false;
          ElMessage.success('已取消收藏');
        } else {
          await userStore.addPostToFavorites(props.post._id);
          isFavorited.value = true;
          ElMessage.success('收藏成功');
        }
      } catch (error) {
        console.error('收藏操作失败:', error);
        ElMessage.error('操作失败，请稍后再试');
      }
    };

    // 处理分享
    const handleShare = () => {
      const shareUrl = `${window.location.origin}/community/post/${props.post._id}`;

      if (navigator.share) {
        navigator.share({
          title: props.post.title,
          text: truncateText(props.post.content, 100),
          url: shareUrl
        }).catch(error => {
          console.error('分享失败:', error);
          copyToClipboard(shareUrl);
        });
      } else {
        copyToClipboard(shareUrl);
      }
    };

    // 复制到剪贴板
    const copyToClipboard = (text) => {
      navigator.clipboard.writeText(text)
        .then(() => {
          ElMessage.success('链接已复制到剪贴板');
        })
        .catch(err => {
          console.error('复制失败:', err);
          ElMessage.error('复制失败，请手动复制');
        });
    };

    // 处理删除按钮点击
    const handleRemove = (event) => {
      event.stopPropagation(); // 阻止事件冒泡，防止触发navigateToPost
      if (props.onRemove && typeof props.onRemove === 'function') {
        props.onRemove(props.post._id);
      }
    };

    // 获取视频URL
    const getVideoUrl = (videoPath) => {
      if (!videoPath) {
        console.log('视频路径为空');
        return '';
      }

      try {
        console.log('原始视频路径:', videoPath);

        // 如果是完整URL，直接返回
        if (videoPath.startsWith('http')) {
          console.log('视频已经是完整URL，直接返回:', videoPath);
          return videoPath;
        }

        // 从API_URL中获取基础URL
        const baseUrl = API_URL.replace('/api', '');
        console.log('API基础URL:', baseUrl);

        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = videoPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);

        // 构建标准格式的URL
        const fullUrl = `${baseUrl}/uploads/videos/${fileName}`;
        console.log('最终处理后的视频URL:', fullUrl);

        return fullUrl;
      } catch (err) {
        console.error('处理视频URL时出错:', err, '原始路径:', videoPath);
        return '';
      }
    };

    // 生成缩略图缓存键
    const getThumbnailCacheKey = (videoPath) => {
      // 使用视频路径的最后部分作为缓存键
      const fileName = videoPath.split(/[/\\]/).pop();
      return `video_thumbnail_${fileName}`;
    };

    // 从缓存中获取缩略图
    const getVideoThumbnailFromCache = (videoPath) => {
      if (!videoPath) return null;

      try {
        const cacheKey = getThumbnailCacheKey(videoPath);
        const cachedThumbnail = localStorage.getItem(cacheKey);

        if (cachedThumbnail) {
          console.log('从缓存中获取视频缩略图:', cacheKey);
          return cachedThumbnail;
        }
      } catch (err) {
        console.error('从缓存获取缩略图失败:', err);
      }

      return null;
    };

    // 保存缩略图到缓存
    const saveVideoThumbnailToCache = (videoPath, thumbnailData) => {
      if (!videoPath || !thumbnailData) return;

      try {
        const cacheKey = getThumbnailCacheKey(videoPath);
        localStorage.setItem(cacheKey, thumbnailData);
        console.log('缩略图已保存到缓存:', cacheKey);
      } catch (err) {
        console.error('保存缩略图到缓存失败:', err);
      }
    };

    // 处理视频时间更新事件
    const handleTimeUpdate = (e) => {
      if (videoThumbnail.value) return; // 如果已经有缩略图，不再处理

      const video = e.target;
      if (video.currentTime > 0) {
        // 视频已经播放到一定位置，可以捕获帧
        captureVideoFrame(video);
      }
    };

    // 捕获视频帧
    const captureVideoFrame = (video) => {
      try {
        // 创建canvas元素
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // 在canvas上绘制视频当前帧
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // 将canvas转换为图片URL
        const dataURL = canvas.toDataURL('image/jpeg');
        videoThumbnail.value = dataURL;

        // 保存到缓存
        if (props.post.videos && props.post.videos.length > 0) {
          saveVideoThumbnailToCache(props.post.videos[0], dataURL);
        }

        console.log('视频帧捕获成功');
        videoLoading.value = false;

        // 停止视频加载
        video.pause();
        video.src = '';
      } catch (err) {
        console.error('捕获视频帧失败:', err);
      }
    };

    // 生成视频缩略图
    const generateVideoThumbnail = () => {
      if (!videoElement.value || !props.post.videos || !props.post.videos.length) {
        console.error('视频元素不存在或视频路径为空');
        videoError.value = true;
        videoLoading.value = false;
        return;
      }

      try {
        console.log('开始生成视频缩略图');
        videoLoading.value = true;
        videoError.value = false;

        const video = videoElement.value;
        const videoPath = props.post.videos[0];

        // 先尝试从缓存获取
        const cachedThumbnail = getVideoThumbnailFromCache(videoPath);
        if (cachedThumbnail) {
          videoThumbnail.value = cachedThumbnail;
          videoLoading.value = false;
          console.log('使用缓存的视频缩略图');
          return;
        }

        // 设置视频当前时间为0.5秒，以获取更有代表性的帧
        // 有些视频第一帧可能是黑屏
        video.currentTime = 0.5;

        // 设置超时，防止视频加载时间过长
        setTimeout(() => {
          if (videoLoading.value && !videoThumbnail.value) {
            console.log('视频缩略图生成超时，使用默认图片');
            videoLoading.value = false;
          }
        }, 5000);
      } catch (err) {
        console.error('生成视频缩略图失败:', err);
        videoError.value = true;
        videoLoading.value = false;
      }
    };

    // 处理视频加载错误
    const handleVideoError = (e) => {
      console.error('视频加载失败:', e);
      videoError.value = true;
      videoLoading.value = false;
    };

    // 处理图片加载成功
    const handleImageLoad = (e, index) => {
      console.log(`图片 ${index + 1} 加载成功`);

      // 更新加载状态
      imageLoading.value[index] = false;
      imageErrors.value[index] = false;
    };

    // 处理图片加载错误
    const handleImageError = (e, index) => {
      console.error(`图片 ${index + 1} 加载失败:`, e.target?.src);

      // 更新加载状态
      imageLoading.value[index] = false;
      imageErrors.value[index] = true;

      // 记录错误信息
      const imagePath = props.post.images[index];
      console.error('图片路径:', imagePath);

      // 自动尝试重新加载
      retryLoadImage(index, imagePath);
    };

    // 重试加载图片
    const retryLoadImage = (index, imagePath) => {
      console.log(`重试加载图片 ${index + 1}:`, imagePath);

      // 更新加载状态
      imageLoading.value[index] = true;
      imageErrors.value[index] = false;

      // 获取图片元素
      const imgElements = document.querySelectorAll(`.post-image-container:nth-child(${index + 1}) img.post-image`);
      if (imgElements.length > 0) {
        const imgElement = imgElements[0];

        // 直接使用我们的新图片URL生成逻辑
        const newUrl = getImageUrlHandler(imagePath);
        console.log(`使用新的URL重试:`, newUrl);

        // 设置新的URL
        imgElement.src = newUrl;
      } else {
        console.error('未找到图片元素');
        // 标记为错误状态
        imageLoading.value[index] = false;
        imageErrors.value[index] = true;
      }
    };

    // 依次尝试多个URL加载图片 - 简化为使用单一URL
    const tryNextUrl = (index, urls) => {
      if (!urls || urls.length === 0) {
        console.log('未提供有效的URL');
        imageLoading.value[index] = false;
        imageErrors.value[index] = true;
        return;
      }

      // 使用配置文件中的后端服务器地址
      const backendServer = API_URL.replace('/api', '');
      const fileName = props.post.images[index].split(/[/\\]/).pop();
      const imageUrl = `${backendServer}/direct-posts-img/${fileName}`;

      console.log(`使用固定格式URL:`, imageUrl);

      // 获取图片元素
      const imgElements = document.querySelectorAll(`.post-image-container:nth-child(${index + 1}) img.post-image`);
      if (imgElements.length > 0) {
        const imgElement = imgElements[0];
        imgElement.src = imageUrl;
      } else {
        console.error('未找到图片元素');
        // 标记为错误状态
        imageLoading.value[index] = false;
        imageErrors.value[index] = true;
      }
    };

    // 初始化图片加载状态
    const initImageLoadingState = () => {
      if (props.post.images) {
        props.post.images.forEach((img, index) => {
          imageLoading.value[index] = true;
          imageErrors.value[index] = false;
        });
      }
    };

    // 切换调试模式
    const toggleDebugMode = () => {
      debugMode.value = !debugMode.value;
      console.log('调试模式:', debugMode.value ? '开启' : '关闭');
    };

    // 检查收藏状态
    const checkFavoriteStatus = async () => {
      if (!isAuthenticated.value) return;

      try {
        isFavorited.value = await userStore.checkPostFavorite(props.post._id);
        console.log(`帖子 ${props.post._id} 收藏状态:`, isFavorited.value);
      } catch (error) {
        console.error('检查收藏状态失败:', error);
      }
    };

    // 组件挂载后尝试生成视频缩略图和初始化图片加载状态
    onMounted(() => {
      // 初始化图片加载状态
      initImageLoadingState();

      // 检查收藏状态
      checkFavoriteStatus();

      if (props.post.videos && props.post.videos.length > 0) {
        console.log('组件挂载，尝试生成视频缩略图');

        // 先尝试从缓存获取
        const cachedThumbnail = getVideoThumbnailFromCache(props.post.videos[0]);
        if (cachedThumbnail) {
          videoThumbnail.value = cachedThumbnail;
          console.log('使用缓存的视频缩略图');
        }
      }
    });

    function formatLikeCount(num) {
      if (num >= 10000) {
        return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
      }
      return num;
    }

    return {
      getAvatarUrl,
      getImageUrl: getImageUrlHandler,
      getVideoUrl,
      formatDate,
      truncateText,
      navigateToPost,
      handleLike,
      handleShare,
      handleFavorite,
      handleRemove,
      videoElement,
      videoThumbnail,
      videoLoading,
      videoError,
      generateVideoThumbnail,
      handleVideoError,
      handleTimeUpdate,
      handleImageLoad,
      handleImageError,
      retryLoadImage,
      tryNextUrl,
      imageLoading,
      imageErrors,
      debugMode,
      toggleDebugMode,
      isFavorited,
      formatLikeCount,
      copyToClipboard
    };
  }
});
</script>

<style scoped>
.post-card {
  background-color: var(--color-card-bg);
  border-radius: 12px;
  box-shadow: 0 4px 12px var(--color-shadow);
  padding: 20px;
  margin-bottom: 20px;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  cursor: pointer;
  position: relative;
}

.post-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 16px var(--color-shadow-dark);
}

.post-remove-button {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.9);
  color: #f56c6c;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: all 0.3s ease;
  opacity: 0;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

.post-card:hover .post-remove-button {
  opacity: 1;
}

.post-remove-button:hover {
  background-color: #f56c6c;
  color: white;
  transform: scale(1.1);
}

.post-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
  overflow: hidden;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-details {
  display: flex;
  flex-direction: column;
}

.username {
  font-weight: 500;
  color: var(--color-text-primary);
  font-size: 15px;
}

.post-time {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.post-category {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
  padding: 4px 10px;
  border-radius: 50px;
  font-size: 12px;
}

.post-content {
  margin-bottom: 16px;
}

.post-title {
  font-size: 18px;
  margin-bottom: 8px;
  color: var(--color-text-primary);
}

.post-text {
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin-bottom: 12px;
}

.post-images {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.post-image-container {
  position: relative;
  height: 120px;
  border-radius: 8px;
  overflow: hidden;
}

.post-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.post-card:hover .post-image,
.post-card:hover .video-image {
  transform: scale(1.05);
}

.image-loading,
.image-error {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  z-index: 1;
}

.image-loading .loading-icon {
  font-size: 24px;
  animation: rotate 1.5s linear infinite;
  margin-bottom: 8px;
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.image-error .el-icon {
  font-size: 24px;
  margin-bottom: 8px;
}

.image-error .error-buttons {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.image-error .retry-button,
.image-error .debug-button {
  font-size: 12px;
  padding: 4px 8px;
  height: auto;
}

.image-error .error-path {
  font-size: 12px;
  margin-top: 4px;
  word-break: break-all;
  max-width: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  padding: 4px;
  border-radius: 4px;
}

.image-hidden {
  opacity: 0;
}

.post-videos {
  margin-bottom: 12px;
}

.post-video-container {
  position: relative;
  height: 180px;
  border-radius: 8px;
  overflow: hidden;
  background-color: #000;
}

.video-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 5px;
  z-index: 1;
}

.video-thumbnail {
  position: relative;
  width: 100%;
  height: 100%;
}

.video-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.play-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 50px;
  height: 50px;
  background-color: rgba(255, 107, 107, 0.8);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
  transition: all 0.3s ease;
  z-index: 2;
}

.thumbnail-loading,
.thumbnail-error {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  z-index: 1;
}

.thumbnail-loading .loading-icon {
  font-size: 32px;
  animation: rotate 1.5s linear infinite;
  margin-bottom: 10px;
}

.thumbnail-error {
  background-color: rgba(0, 0, 0, 0.8);
}

.thumbnail-error .el-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.post-card:hover .play-icon {
  background-color: rgba(255, 107, 107, 1);
  transform: translate(-50%, -50%) scale(1.1);
}

.image-count {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: bold;
}

.recipe-preview {
  display: flex;
  background-color: var(--color-bg-tertiary);
  border-radius: 8px;
  overflow: hidden;
  margin-top: 12px;
}

.recipe-preview-image {
  width: 80px;
  height: 80px;
  flex-shrink: 0;
}

.recipe-preview-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.recipe-preview-info {
  padding: 10px;
  flex-grow: 1;
}

.recipe-preview-info h4 {
  font-size: 14px;
  margin: 0 0 4px 0;
  color: var(--color-text-primary);
}

.recipe-preview-info p {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-footer {
  border-top: 1px solid var(--color-border-light);
  padding-top: 12px;
}

.post-actions {
  display: flex;
  gap: 24px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #bbb;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s;
}

.action-item .like-icon {
  display: inline-flex;
  align-items: center;
  font-size: 18px;
  margin-right: 4px;
  transition: color 0.2s;
}

.action-item .like-count {
  font-size: 14px;
  color: #bbb;
  transition: color 0.2s;
}

.action-item.liked,
.action-item:hover {
  color: #ff4d6d;
}

.action-item.liked .like-icon svg,
.action-item:hover .like-icon svg {
  stroke: #ff4d6d;
  fill: #ff4d6d;
}

.action-item.liked .like-count,
.action-item:hover .like-count {
  color: #ff4d6d;
}

.action-item .el-icon {
  font-size: 18px;
}

.action-item .is-favorited {
  color: #ffc107;
}

.emoji-icon {
  font-size: 18px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease;
}

@media (max-width: 768px) {
  .post-card {
    padding: 16px;
  }

  .post-images {
    grid-template-columns: repeat(2, 1fr);
  }

  .post-image-container:nth-child(3) {
    display: none;
  }
}

@media (max-width: 480px) {
  .post-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .post-category {
    align-self: flex-start;
  }

  .post-images {
    grid-template-columns: 1fr;
  }

  .post-image-container:nth-child(2) {
    display: none;
  }

  .post-video-container {
    height: 160px;
  }

  .video-badge {
    font-size: 10px;
    padding: 3px 6px;
  }

  .play-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .recipe-preview {
    flex-direction: column;
  }

  .recipe-preview-image {
    width: 100%;
    height: 120px;
  }
}

.like-vertical {
  display: flex;
  flex-direction: column;
  align-items: center;
  user-select: none;
  cursor: pointer;
}
.like-icon {
  margin-bottom: 2px;
  transition: transform 0.1s;
}
.like-vertical:active .like-icon {
  transform: scale(1.1);
}
.like-count {
  color: #ff4d6d;
  font-size: 16px;
  font-weight: bold;
  text-align: center;
  margin-top: 2px;
}

.action-item .like-icon {
  display: inline-flex;
  align-items: center;
  font-size: 18px;
  margin-right: 4px;
  transition: color 0.2s;
}
.action-item .like-count {
  font-size: 14px;
  color: #bbb;
  font-weight: normal;
  transition: color 0.2s;
}
.action-item .like-count.liked {
  color: #ff4d6d;
}
</style>