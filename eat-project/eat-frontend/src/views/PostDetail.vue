<template>
  <div class="post-detail-container">
    <div class="post-detail-content" v-if="currentPost">
      <!-- 帖子头部信息 -->
      <div class="post-header theme-card">
        <div class="post-meta">
          <div class="category-badge" v-if="currentPost.category">{{ currentPost.category }}</div>
          <div class="post-time">{{ formatDate(currentPost.createdAt) }}</div>
        </div>

        <h1 class="post-title">{{ currentPost.title }}</h1>

        <div class="author-info">
          <div class="author-avatar">
            <el-avatar
              v-if="currentPost.author?.avatar"
              :src="getAvatarUrl(currentPost.author.avatar)"
              :size="40"
            >
              {{ currentPost.author?.username.charAt(0) || '未' }}
            </el-avatar>
            <el-avatar v-else :size="40">
              {{ currentPost.author?.username.charAt(0) || '未' }}
            </el-avatar>
          </div>
          <div class="author-name">{{ currentPost.author?.username }}</div>
        </div>
      </div>

      <!-- 帖子正文内容 -->
      <div class="post-content theme-card">
        <div v-html="currentPost.content" class="post-text"></div>

        <!-- 帖子视频 -->
        <div class="post-videos" v-if="currentPost.videos && currentPost.videos.length > 0">
          <div
            v-for="(video, index) in currentPost.videos"
            :key="index"
            class="post-video-container"
          >
            <div class="video-badge">
              <el-icon><video-camera /></el-icon>
              视频
            </div>
            <div class="video-wrapper">
              <!-- 使用B站风格的视频播放器组件 -->
              <BiliStylePlayerFixed
                :videoSrc="getVideoUrl(video)"
                :videoType="video.includes('.mp4') ? 'video/mp4' : 'video/webm'"
                :historicalDanmus="getDanmusForVideo(index)"
                :isUserLoggedIn="!!userStore?.user && !!userStore?.token"
                :videoIndex="index"
                @danmaku-sent="handleDanmakuSent($event, index)"
                @login-required="redirectToLogin"
              />
            </div>
          </div>
        </div>

        <!-- 帖子图片 -->
        <div class="post-images" v-if="currentPost.images && currentPost.images.length > 0">
          <div
            v-for="(image, index) in currentPost.images"
            :key="index"
            class="post-image-container"
            @click="previewImage(index)"
          >
            <div v-if="imageLoading[index]" class="image-loading">
              <el-icon class="loading-icon"><Loading /></el-icon>
              <span>加载中...</span>
            </div>
            <div v-if="imageErrors[index]" class="image-error">
              <el-icon><Picture /></el-icon>
              <span>图片加载失败</span>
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
                @click.stop="showImageDebugInfo(index, image)"
                class="debug-button"
              >
                调试信息
              </el-button>
            </div>
            <img
              :src="getImageUrlHandler(image)"
              :alt="`帖子图片 ${index + 1}`"
              class="post-image"
              @error="(e) => handleImageError(e, index)"
              @load="(e) => handleImageLoad(e, index, image)"
              :class="{ 'image-hidden': imageLoading[index] || imageErrors[index] }"
            />
            <div class="image-debug-overlay" v-if="showDebugInfo[index]">
              <div class="debug-content">
                <h4>图片调试信息</h4>
                <p><strong>原始路径:</strong> {{ image }}</p>
                <p><strong>处理后URL:</strong> {{ getImageUrlHandler(image) }}</p>
                <p><strong>加载状态:</strong> {{ imageLoading[index] ? '加载中' : (imageErrors[index] ? '加载失败' : '加载成功') }}</p>

                <!-- 显示API检查结果 -->
                <div v-if="image.debugInfo" class="api-check-result">
                  <h5>API检查结果</h5>
                  <p><strong>文件存在:</strong> {{ image.debugInfo.apiCheckResult?.exists ? '是' : '否' }}</p>
                  <p v-if="image.debugInfo.apiCheckResult?.exists">
                    <strong>文件路径:</strong> {{ image.debugInfo.apiCheckResult?.path }}
                  </p>
                  <p v-if="image.debugInfo.apiCheckResult?.exists">
                    <strong>访问URL:</strong> {{ image.debugInfo.apiCheckResult?.accessUrl }}
                  </p>
                  <p v-if="image.debugInfo.apiCheckResult?.fileInfo">
                    <strong>文件大小:</strong> {{ image.debugInfo.apiCheckResult?.fileInfo?.sizeInKB }} KB
                  </p>
                  <p v-if="image.debugInfo.apiCheckResult?.fileInfo">
                    <strong>MIME类型:</strong> {{ image.debugInfo.apiCheckResult?.fileInfo?.mimeType }}
                  </p>
                  <p v-if="image.debugInfo.apiCheckResult?.error">
                    <strong>错误:</strong> {{ image.debugInfo.apiCheckResult?.error }}
                  </p>
                </div>

                <div class="debug-actions">
                  <el-button
                    size="small"
                    type="primary"
                    @click.stop="retryLoadImage(index, image)"
                  >
                    重试加载
                  </el-button>
                  <el-button
                    size="small"
                    type="danger"
                    @click.stop="showDebugInfo[index] = false"
                  >
                    关闭
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <!-- 使用el-image-viewer组件进行图片预览 -->
          <el-image-viewer
            v-if="showImageViewer"
            :url-list="previewImageList"
            :initial-index="previewIndex"
            :z-index="2000"
            @close="showImageViewer = false"
          />
        </div>

        <!-- 交互按钮 -->
        <div class="post-actions">
          <div class="action-buttons">
            <div class="action-item" :class="{ liked: isLiked }" @click="toggleLike">
              <span class="like-icon">
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  :fill="isLiked ? '#ff4d6d' : 'none'"
                  :stroke="isLiked ? '#ff4d6d' : '#bbb'"
                  stroke-width="2"
                  style="display: block;"
                >
                  <path
                    d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  />
                </svg>
              </span>
              <span class="like-count">{{ currentPost.likes?.length || 0 }}</span>
            </div>

            <el-button
              type="text"
              :class="['favorite-button', { 'is-favorited': isFavorited }]"
              @click="toggleFavorite"
            >
              <el-icon><star-filled v-if="isFavorited" /><star v-else /></el-icon>
              <span>收藏</span>
            </el-button>

            <el-button type="text" class="share-button" @click="sharePost">
              <el-icon><share /></el-icon>
              <span>分享</span>
            </el-button>
          </div>

          <!-- 作者操作按钮 -->
          <div class="author-actions" v-if="isAuthor">
            <el-button type="primary" plain size="small" @click="editPost">
              <el-icon><edit /></el-icon>
              编辑
            </el-button>

            <el-popconfirm
              title="确定要删除这篇帖子吗？"
              @confirm="deletePost"
              confirm-button-text="确定"
              cancel-button-text="取消"
            >
              <template #reference>
                <el-button type="danger" plain size="small">
                  <el-icon><delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-popconfirm>
          </div>
        </div>
      </div>

      <!-- 评论区 -->
      <CommentSection
        :post-id="postId"
        :comments="comments"
        @comment-added="handleCommentAdded"
        @comment-deleted="handleCommentDeleted"
      />
    </div>

    <!-- 加载状态 -->
    <div class="loading-state" v-else-if="loading">
      <el-skeleton :rows="10" animated />
    </div>

    <!-- 错误状态 -->
    <div class="error-state theme-card" v-else-if="error">
      <el-result
        icon="error"
        title="获取帖子失败"
        :sub-title="error"
      >
        <template #extra>
          <el-button type="primary" @click="fetchData">重试</el-button>
          <el-button @click="goBack">返回</el-button>
        </template>
      </el-result>
    </div>

    <!-- 分享对话框 -->
    <el-dialog
      v-model="shareDialogVisible"
      title="分享帖子"
      width="400px"
    >
      <div class="share-dialog-content">
        <p>复制以下链接分享给朋友：</p>
        <el-input
          v-model="shareUrl"
          readonly
          class="share-url-input"
        >
          <template #append>
            <el-button @click="copyShareUrl">复制</el-button>
          </template>
        </el-input>

        <div class="share-platforms">
          <div class="platform-item" @click="shareToWeixin">
            <el-icon class="weixin-icon"><ChatDotRound /></el-icon>
            <span>微信</span>
          </div>
          <div class="platform-item" @click="shareToWeibo">
            <el-icon class="weibo-icon"><MessageBox /></el-icon>
            <span>微博</span>
          </div>
          <div class="platform-item" @click="shareToQQ">
            <el-icon class="qq-icon"><Service /></el-icon>
            <span>QQ</span>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 微信二维码对话框 -->
    <el-dialog
      v-model="showQRCodeDialog"
      title="微信扫码分享"
      width="300px"
      align-center
      @opened="handleQRCodeDialogOpened"
    >
      <div class="qrcode-dialog-content">
        <p>请使用微信扫描以下二维码：</p>
        <div id="qrcode-container" class="qrcode-container"></div>
        <p class="qrcode-tip">扫描二维码后可将本页面分享给微信好友或朋友圈</p>
        <div v-if="qrcodeError" class="qrcode-error">
          <p>{{ qrcodeError }}</p>
          <el-button size="small" @click="retryGenerateQRCode">重试</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 添加的内容到此结束 -->
  </div>
</template>

<script>
// eslint-disable-next-line no-unused-vars
import { defineComponent, ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { useCommunityStore } from '../stores/community';
import { ElMessage, ElMessageBox } from 'element-plus';
import CommentSection from '../components/community/CommentSection.vue';
import BiliStylePlayerFixed from '../components/video/BiliStylePlayerFixed.vue';
import videojs from 'video.js';
import {
  Share,
  Edit,
  Delete,
  ChatDotRound,
  MessageBox,
  Service,
  StarFilled,
  Star,
  VideoCamera,
  Picture,
  Loading,
} from '@element-plus/icons-vue';
// eslint-disable-next-line no-unused-vars
import axios from 'axios';
import { API_URL } from '../config';
import danmakuService from '../services/danmakuService';
// eslint-disable-next-line no-unused-vars
import { getImageUrl, getImageUrls } from '../utils/imageUtils';

export default defineComponent({
  name: 'PostDetail',
  components: {
    CommentSection,
    BiliStylePlayerFixed,
    Share,
    Edit,
    Delete,
    ChatDotRound,
    MessageBox,
    Service,
    StarFilled,
    Star,
    VideoCamera,
    Picture,
    Loading,
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const userStore = useUserStore();
    const communityStore = useCommunityStore();

    const postId = ref(route.params.id);
    const currentPost = ref(null);
    const comments = ref([]);
    const loading = ref(true);
    const error = ref(null);
    const shareDialogVisible = ref(false);
    const showQRCodeDialog = ref(false);
    const shareUrl = ref('');
    const isFavorited = ref(false);
    const qrcodeError = ref('');
    const previewIndex = ref(0);
    const showImageViewer = ref(false);
    const previewImageList = ref([]);
    const imageLoading = ref({});
    const imageErrors = ref({});
    const showDebugInfo = ref({});
    const videoErrors = ref({});
    const videoPlayers = ref([]);

    // 弹幕相关
    const danmakuContainer = ref(null);
    const videoEl = ref(null);
    const danmakuEnabled = ref(true);
    const danmakuText = ref('');
    const danmakuColor = ref('#FFFFFF');
    const danmakuPosition = ref('scroll');
    const danmakuSpeed = ref('normal');
    const danmakuFontSize = ref('medium');
    const danmakuBold = ref(false);
    const danmakuSettingsVisible = ref(false);
    const showControls = ref(true);
    const activeDanmakus = ref([]);
    const allDanmakus = ref([]);
    const danmakuLoading = ref(false); // 弹幕加载状态
    const danmakuLoadError = ref(null); // 弹幕加载错误信息

    // 位置标签映射
    const positionLabels = {
      scroll: '滚动',
      top: '顶部',
      bottom: '底部'
    };

    // 字体大小映射
    const fontSizeMap = {
      small: 14,
      medium: 20,
      large: 28
    };

    // 速度映射
    const speedMap = {
      slow: 12,
      normal: 8,
      fast: 5
    };

    // 在组件卸载时销毁所有视频播放器实例和停止弹幕轮询
    onUnmounted(() => {
      console.log('PostDetail组件卸载，停止所有视频播放和弹幕轮询');

      // 停止弹幕轮询
      stopDanmakuPolling();

      // 先暂停所有视频播放
      if (document.querySelectorAll('video').length > 0) {
        document.querySelectorAll('video').forEach(video => {
          try {
            if (video && !video.paused) {
              console.log('暂停视频播放');
              video.pause();
            }
          } catch (err) {
            console.error('暂停视频时出错:', err);
          }
        });
      }

      // 销毁所有视频播放器实例
      videoPlayers.value.forEach(player => {
        if (player && typeof player.dispose === 'function') {
          try {
            console.log('销毁视频播放器实例');
            player.dispose();
          } catch (err) {
            console.error('销毁视频播放器实例时出错:', err);
          }
        }
      });
    });

    // 初始化视频播放器
    const initVideoPlayer = (element, options, index) => {
      if (!element) return null;

      // 销毁之前的实例（如果存在）
      if (videoPlayers.value[index] && typeof videoPlayers.value[index].dispose === 'function') {
        videoPlayers.value[index].dispose();
      }

      // 创建新的播放器实例
      const player = videojs(element, options);

      // 监听播放器事件
      player.on('ready', () => {
        console.log(`视频播放器 ${index + 1} 已准备就绪`);
      });

      player.on('error', (error) => {
        console.error(`视频播放器 ${index + 1} 发生错误:`, error);
        handleVideoError({ target: element }, index);
      });

      // 保存播放器实例
      videoPlayers.value[index] = player;

      return player;
    };

    // 在视频元素挂载后初始化播放器
    const handleVideoMount = (el, index, video) => {
      if (!el) return;

      console.log(`视频元素 ${index + 1} 已挂载:`, el);

      // 设置播放器选项
      const options = {
        controls: true,
        preload: 'metadata',
        fluid: true,
        responsive: true,
        playbackRates: [0.5, 1, 1.5, 2],
        controlBar: {
          children: [
            'playToggle',
            'volumePanel',
            'currentTimeDisplay',
            'timeDivider',
            'durationDisplay',
            'progressControl',
            'playbackRateMenuButton',
            'fullscreenToggle'
          ]
        },
        sources: [{
          src: getVideoUrl(video),
          type: video.includes('.mp4') ? 'video/mp4' : 'video/webm'
        }]
      };

      // 初始化播放器
      nextTick(() => {
        initVideoPlayer(el, options, index);
      });
    };

    // 计算当前用户是否已点赞
    const isLiked = computed(() => {
      if (!currentPost.value || !userStore?.user) {
        return false;
      }
      // 优先使用isLiked属性，如果存在
      if (typeof currentPost.value.isLiked === 'boolean') {
        return currentPost.value.isLiked;
      }
      // 否则检查likes数组
      return currentPost.value.likes && currentPost.value.likes.includes(userStore?.user._id);
    });

    // 计算当前用户是否为帖子作者
    const isAuthor = computed(() => {
      if (!currentPost.value || !userStore?.user) {
        console.log('无法确定作者身份：帖子或用户信息不存在');
        return false;
      }

      const isAuthorResult = currentPost.value.author._id === userStore?.user._id;
      console.log('作者身份检查:', {
        postAuthorId: currentPost.value.author._id,
        currentUserId: userStore?.user._id,
        isAuthor: isAuthorResult
      });

      return isAuthorResult;
    });

    // 获取头像URL
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) {
        console.log('头像路径为空');
        return '';
      }

      try {
        console.log('原始头像路径:', avatarPath);

        // 如果是完整URL，直接返回
        if (avatarPath.startsWith('http')) {
          console.log('头像已经是完整URL，直接返回:', avatarPath);
          return avatarPath;
        }

        // 使用配置文件中的后端服务器地址
        const backendServer = API_URL.replace('/api', '');
        console.log('后端服务器地址:', backendServer);

        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = avatarPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);

        // 构建标准格式的URL
        const fullUrl = `${backendServer}/uploads/avatars/${fileName}`;
        console.log('最终处理后的头像URL:', fullUrl);

        return fullUrl;
      } catch (err) {
        console.error('处理头像URL时出错:', err, '原始路径:', avatarPath);
        // 返回默认头像
        return 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png';
      }
    };

    // 图片处理函数
    const getImageUrlHandler = (imagePath) => {
      console.log('PostDetail处理图片路径:', imagePath);

      if (!imagePath) {
        console.error('图片路径为空');
        return '/images/default-food.jpg';
      }

      // 直接使用优化后的getImageUrl函数
      return getImageUrl(imagePath);
    };

    // 获取视频URL
    const getVideoUrl = (videoPath) => {
      if (!videoPath) {
        console.error('视频路径为空');
        return '';
      }

      try {
        console.log('原始视频路径:', videoPath);

        // 如果是完整URL，直接返回
        if (videoPath.startsWith('http')) {
          console.log('视频已经是完整URL，直接返回:', videoPath);
          return videoPath;
        }

        // 使用配置文件中的后端服务器地址
        const backendServer = API_URL.replace('/api', '');
        console.log('后端服务器地址:', backendServer);

        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = videoPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);

        // 构建标准格式的URL
        const fullUrl = `${backendServer}/uploads/videos/${fileName}`;
        console.log('最终处理后的视频URL:', fullUrl);

        return fullUrl;
      } catch (err) {
        console.error('处理视频URL时出错:', err, '原始路径:', videoPath);
        return '';
      }
    };

    // 视频和弹幕相关
    const videoDanmus = ref({});

    // 从服务器加载弹幕
    const loadDanmakus = async () => {
      if (!currentPost.value || !currentPost.value._id) {
        console.warn('无法加载弹幕: 帖子ID不存在');
        return;
      }

      danmakuLoading.value = true;
      danmakuLoadError.value = null;

      try {
        console.log('开始从服务器加载弹幕，帖子ID:', currentPost.value._id);

        // 加载所有视频的弹幕
        const allDanmakusData = await danmakuService.getAllDanmakusForPost(currentPost.value._id);
        console.log('获取到弹幕数据:', allDanmakusData);

        // 初始化videoDanmus数据结构
        if (currentPost.value.videos && currentPost.value.videos.length > 0) {
          currentPost.value.videos.forEach((_, index) => {
            if (!videoDanmus.value[index]) {
              videoDanmus.value[index] = [];
            }

            // 将从服务器获取的弹幕添加到对应视频的弹幕列表中
            if (allDanmakusData[index]) {
              videoDanmus.value[index] = allDanmakusData[index];
              console.log(`视频${index}加载了${allDanmakusData[index].length}条弹幕`);
            }
          });
        }

        console.log('弹幕数据加载完成:', videoDanmus.value);

        // 启动弹幕轮询
        startDanmakuPolling();
      } catch (error) {
        console.error('加载弹幕失败:', error);
        danmakuLoadError.value = '加载弹幕失败，请刷新页面重试';
        ElMessage.error('加载弹幕失败，请刷新页面重试');
      } finally {
        danmakuLoading.value = false;
      }
    };

    // 弹幕轮询相关
    const danmakuPollingInterval = ref(null);
    const lastDanmakuTimestamps = ref({});

    // 启动弹幕轮询
    const startDanmakuPolling = () => {
      // 清除可能存在的旧定时器
      if (danmakuPollingInterval.value) {
        clearInterval(danmakuPollingInterval.value);
      }

      // 初始化最后弹幕时间戳
      if (currentPost.value.videos && currentPost.value.videos.length > 0) {
        currentPost.value.videos.forEach((_, index) => {
          // 获取当前视频最新弹幕的时间戳
          const danmakus = videoDanmus.value[index] || [];
          if (danmakus.length > 0) {
            // 找出最新的弹幕时间戳
            const latestDanmaku = danmakus.reduce((latest, current) => {
              const latestTime = latest.createdAt ? new Date(latest.createdAt).getTime() : 0;
              const currentTime = current.createdAt ? new Date(current.createdAt).getTime() : 0;
              return currentTime > latestTime ? current : latest;
            }, { createdAt: null });

            lastDanmakuTimestamps.value[index] = latestDanmaku.createdAt || new Date().toISOString();
          } else {
            // 如果没有弹幕，使用当前时间
            lastDanmakuTimestamps.value[index] = new Date().toISOString();
          }
        });
      }

      console.log('初始化弹幕时间戳:', lastDanmakuTimestamps.value);

      // 设置轮询间隔 (5秒)
      danmakuPollingInterval.value = setInterval(pollNewDanmakus, 5000);
      console.log('弹幕轮询已启动，间隔: 5秒');
    };

    // 停止弹幕轮询
    const stopDanmakuPolling = () => {
      if (danmakuPollingInterval.value) {
        clearInterval(danmakuPollingInterval.value);
        danmakuPollingInterval.value = null;
        console.log('弹幕轮询已停止');
      }
    };

    // 轮询新弹幕
    const pollNewDanmakus = async () => {
      if (!currentPost.value || !currentPost.value._id) return;

      try {
        // 对每个视频轮询新弹幕
        if (currentPost.value.videos && currentPost.value.videos.length > 0) {
          for (let videoIndex = 0; videoIndex < currentPost.value.videos.length; videoIndex++) {
            const timestamp = lastDanmakuTimestamps.value[videoIndex];
            if (!timestamp) continue;

            // 获取新弹幕
            const newDanmakus = await danmakuService.getNewDanmakus(
              currentPost.value._id,
              videoIndex,
              timestamp
            );

            if (newDanmakus && newDanmakus.length > 0) {
              console.log(`获取到${newDanmakus.length}条新弹幕，视频索引:`, videoIndex);

              // 更新最后弹幕时间戳
              const latestDanmaku = newDanmakus.reduce((latest, current) => {
                const latestTime = latest.createdAt ? new Date(latest.createdAt).getTime() : 0;
                const currentTime = current.createdAt ? new Date(current.createdAt).getTime() : 0;
                return currentTime > latestTime ? current : latest;
              }, { createdAt: null });

              if (latestDanmaku.createdAt) {
                lastDanmakuTimestamps.value[videoIndex] = latestDanmaku.createdAt;
              }

              // 将新弹幕添加到列表中
              if (!videoDanmus.value[videoIndex]) {
                videoDanmus.value[videoIndex] = [];
              }

              // 过滤掉已有的弹幕（根据ID）
              const existingIds = new Set(videoDanmus.value[videoIndex].map(d => d._id));
              const uniqueNewDanmakus = newDanmakus.filter(d => !existingIds.has(d._id));

              if (uniqueNewDanmakus.length > 0) {
                videoDanmus.value[videoIndex] = [...videoDanmus.value[videoIndex], ...uniqueNewDanmakus];
                console.log(`添加了${uniqueNewDanmakus.length}条新弹幕到视频${videoIndex}`);
              }
            }
          }
        }
      } catch (error) {
        console.error('轮询新弹幕失败:', error);
      }
    };

    // 保存弹幕到服务器
    const saveDanmakuToServer = async (danmaku, videoIndex) => {
      if (!currentPost.value || !currentPost.value._id) {
        throw new Error('无法保存弹幕: 帖子ID不存在');
      }

      console.log('开始保存弹幕到服务器:', danmaku, '视频索引:', videoIndex);
      const result = await danmakuService.saveDanmaku(
        currentPost.value._id,
        videoIndex,
        danmaku
      );

      console.log('弹幕保存成功:', result);

      // 确保本地弹幕列表更新
      if (!videoDanmus.value[videoIndex]) {
        videoDanmus.value[videoIndex] = [];
      }

      // 添加到本地缓存
      videoDanmus.value[videoIndex].push({
        ...danmaku,
        id: result.data?._id || `local-${Date.now()}`,
        username: userStore?.user?.username || '匿名用户'
      });

      return result;
    };

    // 获取指定视频的弹幕
    const getDanmusForVideo = (videoIndex) => {
      return videoDanmus.value[videoIndex] || [];
    };

    // 处理发送弹幕事件
    const handleDanmakuSent = async (danmaku, videoIndex) => {
      console.log('接收到弹幕:', danmaku, '视频索引:', videoIndex);

      // 检查用户是否已登录
      if (!userStore?.user || !userStore?.isAuthenticated) {
        console.log('用户未登录，显示登录提示');
        ElMessage({
          message: '请先登录后再发送弹幕',
          type: 'warning',
          duration: 3000
        });
        // 延迟跳转，让用户有时间看到提示
        setTimeout(() => {
          router.push({ name: 'Login', query: { redirect: route.fullPath } });
        }, 1500);
        return;
      }

      // 尝试刷新token，确保token有效
      if (userStore && typeof userStore.refreshToken === 'function') {
        try {
          console.log('发送弹幕前尝试刷新token');
          const refreshResult = await userStore.refreshToken({
            timeout: 3000 // 3秒超时，避免长时间等待
          });

          if (refreshResult) {
            console.log('token刷新成功，继续发送弹幕');
          } else {
            console.warn('token刷新失败，但将继续尝试发送弹幕');
          }
        } catch (refreshError) {
          console.warn('刷新token时出错，将继续尝试发送弹幕:', refreshError);
        }
      }

      // 显示发送中提示
      const loadingMessage = ElMessage({
        message: '发送弹幕中...',
        type: 'info',
        duration: 0 // 不自动关闭
      });

      try {
        console.log('用户已登录，用户信息:',
          userStore.user ? `ID:${userStore.user._id}, 用户名:${userStore.user.username}` : '不存在');
        console.log('token状态:', userStore.token ? '存在' : '不存在');

        // 格式化弹幕数据
        const formattedDanmaku = {
          text: danmaku.text,
          time: danmaku.time,
          type: danmaku.type || 'scroll',
          color: danmaku.color || '#FFFFFF',
          fontSize: typeof danmaku.fontSize === 'number' ? danmaku.fontSize : 20,
          fontWeight: danmaku.fontWeight || 'normal'
        };

        console.log('准备保存弹幕到服务器:', formattedDanmaku, '视频索引:', videoIndex);

        // 保存弹幕到服务器
        const result = await danmakuService.saveDanmaku(
          currentPost.value._id,
          videoIndex,
          formattedDanmaku,
          userStore // 传递用户存储对象
        );

        console.log('弹幕保存成功:', result);

        // 关闭加载提示
        loadingMessage.close();

        // 确保本地弹幕列表更新
        if (!videoDanmus.value[videoIndex]) {
          videoDanmus.value[videoIndex] = [];
        }

        // 添加到本地缓存
        videoDanmus.value[videoIndex].push({
          ...formattedDanmaku,
          id: result.data?._id || `local-${Date.now()}`,
          username: userStore.user.username || '匿名用户'
        });

        ElMessage.success('弹幕发送成功');
      } catch (error) {
        // 关闭加载提示
        loadingMessage.close();

        console.error('弹幕发送失败:', error);

        // 处理错误情况
        if (error.response) {
          console.log('错误响应状态码:', error.response.status);
          console.log('错误响应数据:', error.response.data);

          if (error.response.status === 401) {
            console.log('检测到认证错误 (401)，详细信息:', error.response.data);

            // 检查是否有特殊标记，表示不要自动登出
            if (error.response.data?.noAutoLogout) {
              console.log('检测到noAutoLogout标记，不自动登出用户');

              // 向用户展示更友好的错误信息，但不登出
              ElMessage({
                message: error.response.data?.message || '发送弹幕失败，请重新登录后再试',
                type: 'warning',
                duration: 5000
              });

              // 可以提供一个按钮让用户手动登出
              ElMessageBox.confirm(
                '您的登录状态可能已失效，是否立即重新登录？',
                '登录状态提示',
                {
                  confirmButtonText: '立即登录',
                  cancelButtonText: '稍后再说',
                  type: 'warning'
                }
              ).then(() => {
                // 用户点击确认，执行登出并跳转
                userStore.logout();
                router.push({
                  name: 'Login',
                  query: {
                    redirect: route.fullPath,
                    message: 'session_expired'
                  }
                });
              }).catch(() => {
                // 用户点击取消，不做任何操作
                console.log('用户选择稍后再登录');
              });
            } else {
              // 检查是否是验证超时
              if (error.response.data?.message?.includes('超时')) {
                // 向用户展示超时特定的错误信息
                ElMessage({
                  message: '验证登录状态超时，请重新登录后再发送弹幕',
                  type: 'warning',
                  duration: 4000
                });
              } else {
                // 向用户展示更友好的错误信息
                ElMessage({
                  message: error.response.data?.message || '登录状态已失效，请重新登录',
                  type: 'error',
                  duration: 3000
                });
              }

              // 延迟执行登出和跳转，让用户有时间看到消息
              setTimeout(() => {
                // 清除用户信息并跳转到登录界面
                userStore.logout();
                router.push({
                  name: 'Login',
                  query: {
                    redirect: route.fullPath,
                    message: 'session_expired'
                  }
                });
              }, 2000); // 增加延迟时间，让用户有更多时间看到消息
            }
          } else {
            // 其他错误
            console.error('其他HTTP错误:', error.response.status, error.response.data);
            ElMessage({
              message: `弹幕发送失败: ${error.response.data?.message || '服务器错误，请稍后再试'}`,
              type: 'error',
              duration: 4000
            });
          }
        } else if (error.request) {
          // 请求发送但没收到响应
          console.error('网络请求错误，未收到响应:', error.request);
          ElMessage({
            message: '网络连接问题，请检查网络连接后重试发送弹幕',
            type: 'error',
            duration: 4000
          });
        } else {
          // 其他错误
          console.error('弹幕发送过程中发生未知错误:', error.message);
          ElMessage({
            message: '弹幕发送失败，请稍后再试',
            type: 'error',
            duration: 4000
          });
        }
      }
    };

    // 返回上一页
    const goBack = () => {
      router.back();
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

    // 获取帖子数据
    const fetchData = async () => {
      loading.value = true;
      error.value = null;

      try {
        console.log('开始获取帖子详情，ID:', postId.value);

        // 确保用户信息已加载
        if (userStore?.token) {
          try {
            if (!userStore?.user) {
              console.log('尝试获取用户个人资料...');
              await userStore.fetchUserProfile();
              console.log('用户个人资料获取成功');
            }
          } catch (userError) {
            console.error('获取用户个人资料失败:', userError);
            // 如果获取用户信息失败，清除token，避免循环尝试
            if (userError.response?.status === 401) {
              userStore.logout();
              ElMessage.warning('登录已过期，请重新登录');
            }
          }
        }

        // 获取帖子详情
        const post = await communityStore.fetchPostById(postId.value);
        console.log('获取帖子详情成功:', post);

        if (!post) {
          console.error('帖子数据为空');
          throw new Error('帖子数据为空');
        }

        currentPost.value = post;
        console.log('当前帖子已设置:', currentPost.value);

        // 初始化图片加载状态
        initImageLoadingState();
        console.log('图片加载状态已初始化');

        // 加载弹幕数据
        await loadDanmakus();
        console.log('弹幕数据已加载');

        // 在下一个渲染周期初始化视频播放器
        nextTick(() => {
          console.log('进入下一个渲染周期');
          if (post.videos && post.videos.length > 0) {
            console.log('帖子包含视频，数量:', post.videos.length);
            post.videos.forEach((video, index) => {
              console.log(`处理视频 ${index + 1}:`, video);
              const videoElement = document.getElementById(`video-player-${index}`);
              if (videoElement) {
                console.log(`找到视频元素 #video-player-${index}`);
                handleVideoMount(videoElement, index, video);
              } else {
                console.warn(`未找到视频元素 #video-player-${index}`);
              }
            });
          } else {
            console.log('帖子没有视频');
          }
        });

        // 调试输出帖子图片数据
        console.log('帖子数据:', post);
        if (post.images && post.images.length > 0) {
          console.log('帖子图片数量:', post.images.length);
          console.log('帖子图片数据:', post.images);
          post.images.forEach((img, index) => {
            console.log(`帖子图片 ${index + 1}:`, img);
            console.log(`处理后的图片URL ${index + 1}:`, getImageUrlHandler(img));
          });

          // 初始化预览图片列表
          previewImageList.value = post.images.map(img => getImageUrlHandler(img));
          console.log('预览图片列表已准备:', previewImageList.value);
        } else {
          console.log('帖子没有图片');
        }

        // 获取评论
        console.log('开始获取帖子评论');
        await communityStore.fetchComments(postId.value);
        comments.value = [...communityStore.comments];
        console.log('评论获取成功，数量:', comments.value.length);

        // 检查收藏状态
        if (userStore?.isAuthenticated) {
          console.log('用户已登录，检查收藏状态');
          try {
            isFavorited.value = await userStore.checkPostFavorite(postId.value);
            console.log('帖子收藏状态:', isFavorited.value);
          } catch (error) {
            console.error('检查收藏状态失败:', error);
          }
        } else {
          console.log('用户未登录，跳过检查收藏状态');
        }
      } catch (err) {
        console.error('获取帖子详情失败:', err);

        // 详细记录错误信息
        if (err.response) {
          console.error('错误状态码:', err.response.status);
          console.error('错误数据:', err.response.data);
        } else if (err.request) {
          console.error('未收到响应，请求:', err.request);
        } else {
          console.error('请求配置错误:', err.message);
        }

        error.value = err.message || '获取帖子详情失败，请稍后再试';
      } finally {
        loading.value = false;
        console.log('帖子详情加载完成，状态:', loading.value ? '加载中' : '加载完成');
      }
    };

    // 点赞/取消点赞
    const toggleLike = async () => {
      if (!userStore?.isLoggedIn) {
        ElMessage.warning('请先登录后再操作');
        router.push({ name: 'Login', query: { redirect: route.fullPath } });
        return;
      }

      try {
        console.log('开始点赞/取消点赞操作');
        console.log('当前用户:', userStore?.user?._id);
        console.log('当前帖子:', postId.value);
        console.log('当前点赞状态:', isLiked.value);

        if (isLiked.value) {
          console.log('执行取消点赞操作');
          await communityStore.unlikePost(postId.value);
          ElMessage.success('已取消点赞');
        } else {
          console.log('执行点赞操作');
          await communityStore.likePost(postId.value);
          ElMessage.success('点赞成功');
        }

        // 使用store中的数据更新当前帖子
        if (communityStore.currentPost) {
          currentPost.value = { ...communityStore.currentPost };
        }
      } catch (err) {
        console.error('点赞操作失败:', err);

        let errorMessage = '操作失败，请稍后再试';

        if (err.response) {
          console.error('错误状态码:', err.response.status);
          console.error('错误数据:', err.response.data);

          if (err.response.status === 401) {
            errorMessage = '登录已过期，请重新登录';
            // 清除token并重定向到登录页
            userStore?.logout();
            router.push({ name: 'Login', query: { redirect: route.fullPath } });
          } else {
            errorMessage = err.response.data.message || errorMessage;
          }
        }

        ElMessage.error(errorMessage);
      }
    };

    // 分享帖子
    const sharePost = () => {
      shareUrl.value = window.location.href;
      shareDialogVisible.value = true;
    };

    // 复制分享链接
    const copyShareUrl = () => {
      navigator.clipboard.writeText(shareUrl.value).then(() => {
        ElMessage.success('链接已复制到剪贴板');
      }).catch(() => {
        ElMessage.error('复制失败，请手动复制');
      });
    };

    // 分享到微信
    const shareToWeixin = () => {
      ElMessage.info('请使用微信扫描二维码分享');
      shareUrl.value = window.location.href;
      qrcodeError.value = '';
      showQRCodeDialog.value = true;
    };

    const handleQRCodeDialogOpened = () => {
      console.log('二维码对话框已打开');
      generateQRCode();
    };

    const retryGenerateQRCode = () => {
      qrcodeError.value = '';
      generateQRCode();
    };

    // 生成二维码
    const generateQRCode = () => {
      const qrcodeContainer = document.getElementById('qrcode-container');
      if (!qrcodeContainer) {
        console.error('找不到二维码容器元素');
        qrcodeError.value = '找不到二维码容器元素';
        return;
      }

      // 清空容器
      qrcodeContainer.innerHTML = '';

      try {
        console.log('开始生成二维码，URL:', shareUrl.value);

        // 首先尝试使用全局QRCode对象（来自CDN）
        if (window.QRCode) {
          console.log('使用全局QRCode对象');
          try {
            new window.QRCode(qrcodeContainer, {
              text: shareUrl.value,
              width: 200,
              height: 200,
              colorDark: '#000000',
              colorLight: '#ffffff'
            });
            console.log('使用全局QRCode对象生成二维码成功');
            return;
          } catch (err) {
            console.error('使用全局QRCode对象生成二维码失败:', err);
            // 继续尝试其他方法
          }
        }

        // 然后尝试使用qrcodejs2库
        console.log('尝试使用qrcodejs2库');
        import('qrcodejs2').then((QRCodeModule) => {
          console.log('QRCode模块加载成功:', QRCodeModule);

          // qrcodejs2导出的是构造函数，不是default
          const QRCode = QRCodeModule.default || QRCodeModule;

          if (!QRCode) {
            throw new Error('无法获取QRCode构造函数');
          }

          console.log('创建QRCode实例');
          new QRCode(qrcodeContainer, {
            text: shareUrl.value,
            width: 200,
            height: 200,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel ? QRCode.CorrectLevel.H : 2 // 如果CorrectLevel不存在，使用数字2（对应H级别）
          });

          console.log('二维码生成成功');
        }).catch(err => {
          console.error('使用qrcodejs2库生成二维码失败:', err);

          // 最后尝试使用qrcodejs库
          console.log('尝试使用qrcodejs库');
          import('qrcodejs').then((QRCodeModule) => {
            console.log('qrcodejs模块加载成功:', QRCodeModule);

            const QRCode = QRCodeModule.default || QRCodeModule;

            if (!QRCode) {
              throw new Error('无法获取QRCode构造函数');
            }

            new QRCode(qrcodeContainer, {
              text: shareUrl.value,
              width: 200,
              height: 200,
              colorDark: '#000000',
              colorLight: '#ffffff',
              correctLevel: QRCode.CorrectLevel ? QRCode.CorrectLevel.H : 2
            });

            console.log('使用qrcodejs库生成二维码成功');
          }).catch(finalErr => {
            console.error('所有二维码生成方法都失败:', finalErr);
            qrcodeContainer.innerHTML = '生成二维码失败，请重试';
            qrcodeError.value = '生成二维码失败，请重试';
          });
        });
      } catch (err) {
        console.error('生成二维码时发生错误:', err);
        qrcodeContainer.innerHTML = '生成二维码失败，请重试';
        qrcodeError.value = '生成二维码失败，请重试';
      }
    };

    // 分享到微博
    const shareToWeibo = () => {
      const text = `${currentPost.value.title} - 分享自美食社区`;
      const url = encodeURIComponent(shareUrl.value);
      window.open(`http://service.weibo.com/share/share.php?url=${url}&title=${encodeURIComponent(text)}`);
      shareDialogVisible.value = false;
    };

    // 分享到QQ
    const shareToQQ = () => {
      const url = encodeURIComponent(shareUrl.value);
      const title = encodeURIComponent(currentPost.value.title);
      window.open(`http://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${title}`);
      shareDialogVisible.value = false;
    };

    // 收藏/取消收藏帖子
    const toggleFavorite = async () => {
      if (!userStore?.isLoggedIn) {
        ElMessage.warning('请先登录后再操作');
        router.push({ name: 'Login', query: { redirect: route.fullPath } });
        return;
      }

      try {
        console.log('开始收藏/取消收藏操作');
        console.log('当前用户:', userStore?.user?._id);
        console.log('当前帖子:', postId.value);
        console.log('当前收藏状态:', isFavorited.value);

        if (isFavorited.value) {
          console.log('执行取消收藏操作');
          const result = await userStore.removePostFromFavorites(postId.value);
          console.log('取消收藏操作结果:', result);
          isFavorited.value = false;
          ElMessage.success('已取消收藏');
        } else {
          console.log('执行收藏操作');
          const result = await userStore.addPostToFavorites(postId.value);
          console.log('收藏操作结果:', result);
          isFavorited.value = true;
          ElMessage.success('收藏成功');
        }

        // 强制更新UI
        nextTick(() => {
          console.log('收藏状态已更新:', isFavorited.value);
        });
      } catch (err) {
        console.error('收藏操作失败:', err);

        let errorMessage = '操作失败，请稍后再试';

        if (err.response) {
          console.error('错误状态码:', err.response.status);
          console.error('错误数据:', err.response.data);

          if (err.response.status === 401) {
            errorMessage = '登录已过期，请重新登录';
            // 清除token并重定向到登录页
            userStore?.logout();
            router.push({ name: 'Login', query: { redirect: route.fullPath } });
          } else {
            errorMessage = err.response.data.message || errorMessage;
          }
        }

        ElMessage.error(errorMessage);
      }
    };

    // 编辑帖子
    const editPost = () => {
      if (!isAuthor.value) {
        ElMessage.warning('只有作者才能编辑帖子');
        return;
      }

      console.log('跳转到编辑页面，帖子ID:', postId.value);
      router.push({ name: 'EditPost', params: { id: postId.value } });
    };

    // 删除帖子
    const deletePost = async () => {
      if (!isAuthor.value) {
        ElMessage.warning('只有作者才能删除帖子');
        return;
      }

      try {
        console.log('开始删除帖子，ID:', postId.value);
        await communityStore.deletePost(postId.value);
        ElMessage.success('帖子已删除');
        router.push({ name: 'Community' });
      } catch (err) {
        console.error('删除帖子失败:', err);

        let errorMessage = '删除失败，请稍后再试';

        if (err.response) {
          console.error('错误状态码:', err.response.status);
          console.error('错误数据:', err.response.data);

          if (err.response.status === 401) {
            errorMessage = '登录已过期，请重新登录';
            // 清除token并重定向到登录页
            userStore?.logout();
            router.push({ name: 'Login', query: { redirect: route.fullPath } });
          } else if (err.response.status === 403) {
            errorMessage = '您没有权限删除此帖子';
          } else {
            errorMessage = err.response.data.message || errorMessage;
          }
        }

        ElMessage.error(errorMessage);
      }
    };

    // 初始化图片加载状态
    const initImageLoadingState = () => {
      if (currentPost.value && currentPost.value.images) {
        currentPost.value.images.forEach((_, index) => {
          imageLoading.value[index] = true;
          imageErrors.value[index] = false;
          showDebugInfo.value[index] = false;
        });
      }
    };

    // 处理视频错误
    const handleVideoError = (e, index) => {
      console.error(`视频 ${index + 1} 加载失败:`, e.target?.src);
      videoErrors.value[index] = true;

      ElMessage.error('视频加载失败，请稍后再试');
    };

    // 处理图片加载成功
    const handleImageLoad = (e, index, image) => {
      imageLoading.value[index] = false;
      imageErrors.value[index] = false;
      console.log(`图片 ${index + 1} 加载成功:`, e.target.src);
      console.log(`原始图片路径:`, image);
      console.log(`处理后的图片URL:`, getImageUrlHandler(image));
    };

    // 处理图片加载错误
    const handleImageError = (event, index) => {
      console.error(`图片 ${index + 1} 加载失败:`, event);

      // 设置图片加载错误状态
      imageErrors.value[index] = true;
      imageLoading.value[index] = false;

      // 获取图片路径
      const imagePath = currentPost.value.images[index];

      if (imagePath) {
        console.log('自动尝试重新加载图片:', imagePath);
        retryLoadImage(index, imagePath);
      }
    };

    // 重试加载图片
    const retryLoadImage = (index, imagePath) => {
      console.log(`重试加载图片 ${index + 1}:`, imagePath);

      // 更新加载状态
      imageLoading.value[index] = true;
      imageErrors.value[index] = false;

      // 获取多个图片URL尝试列表
      const imageUrls = getImageUrls(imagePath, true);
      console.log(`生成了 ${imageUrls.length} 个图片URL尝试`);

      // 依次尝试多个URL
      tryNextUrl(index, imageUrls, 0);
    };

    // 依次尝试多个URL加载图片
    const tryNextUrl = (index, urls, urlIndex) => {
      if (urlIndex >= urls.length) {
        console.log('所有URL尝试完毕，仍然失败');
        // 更新加载状态
        imageLoading.value[index] = false;
        imageErrors.value[index] = true;
        return;
      }

      const url = urls[urlIndex];
      console.log(`尝试URL [${urlIndex+1}/${urls.length}]:`, url);

      // 获取图片元素
      const imgElements = document.querySelectorAll(`.post-image-container:nth-child(${index + 1}) img`);
      const imgElement = imgElements[0];

      if (!imgElement) {
        console.error('未找到图片元素');
        // 尝试下一个URL
        setTimeout(() => tryNextUrl(index, urls, urlIndex + 1), 300);
        return;
      }

      // 设置新的URL
      imgElement.onload = () => {
        console.log(`图片加载成功:`, url);
        // 更新加载状态
        imageLoading.value[index] = false;
        imageErrors.value[index] = false;
      };

      imgElement.onerror = () => {
        console.error(`URL加载失败:`, url);
        // 尝试下一个URL
        setTimeout(() => tryNextUrl(index, urls, urlIndex + 1), 300);
      };

      // 设置新的URL
      imgElement.src = url;
    };

    // 处理评论添加
    const handleCommentAdded = async (newComment) => {
      console.log('收到新评论:', newComment);

      // 直接从服务器重新获取所有评论，确保结构正确
      try {
        console.log('重新获取完整评论列表...');
        await communityStore.fetchComments(postId.value);
        comments.value = [...communityStore.comments];
        console.log('评论列表已更新，数量:', comments.value.length);
        ElMessage.success('评论发布成功');
      } catch (err) {
        console.error('刷新评论列表失败:', err);

        // 如果刷新失败，尝试手动添加
        if (newComment.parentId) {
          console.log('这是一条回复，父评论ID:', newComment.parentId);
          // The rest of the original code...
          const parentComment = comments.value.find(c => c.id === newComment.parentId || c._id === newComment.parentId);

          if (parentComment) {
            console.log('找到父评论:', parentComment);
            if (!parentComment.children) {
              parentComment.children = [];
            }
            parentComment.children.push(newComment);
            console.log('添加回复到父评论的子评论中');
          } else {
            console.warn('未找到父评论，将作为普通评论添加');
            comments.value.unshift(newComment);
          }
        } else {
          console.log('这是一条普通评论，添加到列表头部');
          comments.value.unshift(newComment);
        }
      }
    };

    // 处理评论删除
    const handleCommentDeleted = async (commentId) => {
      console.log('删除评论:', commentId);

      try {
        // 直接从服务器重新获取所有评论，确保结构正确
        console.log('重新获取完整评论列表...');
        await communityStore.fetchComments(postId.value);
        comments.value = [...communityStore.comments];
        console.log('评论列表已更新，数量:', comments.value.length);
        ElMessage.success('评论已删除');
      } catch (err) {
        console.error('刷新评论列表失败:', err);

        // 如果刷新失败，尝试手动删除
        // 先检查是否为顶级评论
        const topLevelIndex = comments.value.findIndex(c => c.id === commentId || c._id === commentId);

        if (topLevelIndex > -1) {
          // 直接从评论列表中删除
          comments.value.splice(topLevelIndex, 1);
          console.log('从顶级评论中删除');
          return;
        }

        // 从子评论中查找并删除
        for (let parentComment of comments.value) {
          if (parentComment.children && parentComment.children.length > 0) {
            const childIndex = parentComment.children.findIndex(c => c.id === commentId || c._id === commentId);

            if (childIndex > -1) {
              // 从子评论列表中删除
              parentComment.children.splice(childIndex, 1);
              console.log('从子评论中删除');
              return;
            }
          }
        }

        console.warn('未找到要删除的评论:', commentId);
      }
    };

    // 添加缺失的函数定义
    const fetchComments = async () => {
      try {
        const response = await fetch(`${API_URL}/posts/${postId.value}/comments`);
        if (!response.ok) {
          throw new Error('获取评论失败');
        }

        const data = await response.json();
        comments.value = data;
      } catch (err) {
        console.error('获取评论失败:', err);
      }
    };

    // 生命周期钩子
    onMounted(() => {
      fetchData();

      // 如果有token但没有用户信息，尝试获取用户信息
      if (userStore?.token && !userStore?.user) {
        console.log('检测到token但无用户信息，正在获取用户资料...');
        userStore.fetchUserProfile().catch(err => {
          console.error('获取用户资料失败:', err);
        });
      }
    });

    // 图片预览和调试功能

    // 切换弹幕显示状态
    const toggleDanmaku = () => {
      if (danmakuContainer.value) {
        danmakuContainer.value.style.display = danmakuEnabled.value ? 'block' : 'none';
      }
    };

    // 发送弹幕
    const sendDanmaku = () => {
      if (!danmakuText.value.trim() || !danmakuEnabled.value) return;

      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再发送弹幕');
        router.push('/login');
        return;
      }

      let trackNumber = Math.floor(Math.random() * 10);
      let trackHeight = 30;
      let containerHeight = danmakuContainer.value ? danmakuContainer.value.clientHeight : 300;
      let maxTracks = Math.floor(containerHeight / trackHeight) - 1;

      if (trackNumber > maxTracks) trackNumber = Math.floor(Math.random() * maxTracks);

      const danmaku = {
        text: danmakuText.value,
        color: danmakuColor.value,
        position: danmakuPosition.value,
        top: danmakuPosition.value === 'scroll' ? trackNumber * trackHeight : undefined,
        timestamp: videoEl.value ? videoEl.value.currentTime : 0,
        duration: speedMap[danmakuSpeed.value],
        fontSize: fontSizeMap[danmakuFontSize.value],
        isBold: danmakuBold.value,
        user: userStore.user ? userStore.user.username : '匿名用户',
        date: new Date().toISOString()
      };

      activeDanmakus.value.push(danmaku);
      allDanmakus.value.push(danmaku);

      console.log('发送弹幕:', danmaku);

      danmakuText.value = '';

      ElMessage.success('弹幕发送成功');
    };

    const removeDanmaku = (index) => {
      activeDanmakus.value.splice(index, 1);
    };

    const clearAllDanmakus = () => {
      activeDanmakus.value = [];
      ElMessage.success('弹幕已清空');
    };

    const openDanmakuSettings = () => {
      danmakuSettingsVisible.value = true;
    };

    const handlePositionChange = (position) => {
      danmakuPosition.value = position;
    };

    // 处理视频鼠标悬停
    const handleVideoMouseEnter = () => {
      showControls.value = true;
    };

    const handleVideoMouseLeave = () => {
      setTimeout(() => {
        showControls.value = false;
      }, 2000);
    };

    // 处理登录需求
    const redirectToLogin = async () => {
      console.log('触发redirectToLogin方法');
      console.log('当前登录状态详情:');
      console.log('- userStore?.isAuthenticated:', userStore?.isAuthenticated);
      console.log('- userStore?.token 存在:', userStore?.token ? '是' : '否');
      console.log('- localStorage token 存在:', localStorage.getItem('token') ? '是' : '否');

      // 如果用户已登录但token可能存在问题，尝试重新获取用户资料而不是直接退出登录
      if (userStore?.token) {
        console.log('检测到token存在，尝试刷新token...');

        // 显示加载提示
        const loadingMessage = ElMessage({
          message: '正在验证登录状态...',
          type: 'info',
          duration: 0 // 不自动关闭
        });

        try {
          let refreshResult = false;

          // 优先使用专门的refreshToken方法
          if (typeof userStore.refreshToken === 'function') {
            console.log('使用专门的refreshToken方法刷新token');
            refreshResult = await userStore.refreshToken({
              maxRetries: 2,
              timeout: 5000 // 5秒超时
            });
            console.log('refreshToken结果:', refreshResult ? '成功' : '失败');
          }
          // 如果没有refreshToken方法或刷新失败，回退到使用fetchUserProfile
          else {
            console.log('使用增强版fetchUserProfile方法刷新用户信息');
            const result = await userStore.fetchUserProfile({
              forceRefresh: true, // 强制刷新，不使用缓存
              maxRetries: 2 // 最大重试次数
            });
            refreshResult = !!result;
          }

          // 关闭加载提示
          loadingMessage.close();

          // 检查刷新结果
          if (refreshResult && userStore.isAuthenticated) {
            console.log('token刷新成功:', userStore.token);
            console.log('用户信息:', userStore.user);
            ElMessage.success('认证已刷新，请再次尝试操作');
            return true; // 成功刷新token
          } else {
            console.log('token刷新失败或无效');

            // 如果刷新失败但仍有token，询问用户是否要重新登录
            if (userStore?.token) {
              try {
                await ElMessageBox.confirm(
                  '您的登录状态可能已失效，是否立即重新登录？',
                  '登录状态提示',
                  {
                    confirmButtonText: '立即登录',
                    cancelButtonText: '稍后再说',
                    type: 'warning'
                  }
                );

                // 用户点击确认，执行登出并跳转
                userStore.logout();
                router.push({
                  name: 'Login',
                  query: {
                    redirect: route.fullPath,
                    message: 'session_expired'
                  }
                });
                return false;
              } catch (e) {
                // 用户点击取消，不做任何操作
                console.log('用户选择稍后再登录');
                return false;
              }
            }
          }
        } catch (error) {
          // 详细记录错误信息
          console.error('刷新用户信息过程中发生错误:', error);

          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 关闭加载提示
          loadingMessage.close();

          // 如果是401错误，提示用户重新登录
          if (error.response && error.response.status === 401) {
            try {
              await ElMessageBox.confirm(
                '您的登录状态已失效，需要重新登录才能继续操作。',
                '登录状态提示',
                {
                  confirmButtonText: '立即登录',
                  cancelButtonText: '稍后再说',
                  type: 'warning'
                }
              );

              // 用户点击确认，执行登出并跳转
              userStore.logout();
              router.push({
                name: 'Login',
                query: {
                  redirect: route.fullPath,
                  message: 'session_expired'
                }
              });
              return false;
            } catch (e) {
              // 用户点击取消，不做任何操作
              console.log('用户选择稍后再登录');
              return false;
            }
          } else {
            // 其他错误，显示通用错误消息
            ElMessage.error('验证登录状态时发生错误，请稍后再试');
            return false;
          }
        }
      }

      // 如果刷新失败或没有token，提示用户登录
      ElMessage.warning('请先登录后再发送弹幕');

      // 记录当前URL，以便登录后返回
      router.push({ name: 'Login', query: { redirect: route.fullPath } });
      return false;
    };

    // 显示图片调试信息
    const showImageDebugInfo = (index, image) => {
      console.log(`显示图片 ${index + 1} 的调试信息:`, image);
      // 显示调试信息
      showDebugInfo.value[index] = !showDebugInfo.value[index];
    };

    // 预览图片
    const previewImage = (index) => {
      console.log(`预览图片 ${index + 1}`);
      // 设置预览索引
      previewIndex.value = index;

      // 显示图片查看器
      showImageViewer.value = true;
    };

    return {
      postId,
      currentPost,
      loading,
      error,
      comments,
      isLiked,
      isFavorited,
      shareDialogVisible,
      showQRCodeDialog,
      shareUrl,
      qrcodeError,
      imageLoading,
      imageErrors,
      showDebugInfo,
      showImageViewer,
      previewIndex,
      previewImageList,
      isAuthor,
      formatDate,
      getAvatarUrl,
      getVideoUrl,
      getDanmusForVideo,
      handleDanmakuSent,
      fetchData,
      fetchComments,
      toggleLike,
      toggleFavorite,
      sharePost,
      editPost,
      deletePost,
      getImageUrlHandler,
      handleImageError,
      handleImageLoad,
      handleCommentAdded,
      handleCommentDeleted,
      goBack,
      videoDanmus,
      saveDanmakuToServer,
      redirectToLogin,
      startDanmakuPolling,
      stopDanmakuPolling,
      copyShareUrl,
      shareToWeixin,
      handleQRCodeDialogOpened,
      retryGenerateQRCode,
      shareToWeibo,
      shareToQQ,
      retryLoadImage,
      showImageDebugInfo,
      previewImage,
      toggleDanmaku,
      sendDanmaku,
      removeDanmaku,
      clearAllDanmakus,
      openDanmakuSettings,
      handlePositionChange,
      handleVideoMouseEnter,
      handleVideoMouseLeave,
      positionLabels
    };
  }
});
</script>

<style scoped>
.post-detail-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.theme-card {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
}

.post-header {
  padding-bottom: 20px;
}

.post-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
}

.category-badge {
  background-color: var(--color-primary);
  color: white;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.9rem;
  display: inline-block;
}

.post-time {
  color: var(--color-text-light);
  font-size: 0.9rem;
}

.post-title {
  font-size: 1.8rem;
  margin: 15px 0 20px;
  color: var(--color-text-primary);
  line-height: 1.3;
}

.author-info {
  display: flex;
  align-items: center;
  margin-top: 15px;
}

.author-avatar {
  margin-right: 12px;
  display: flex;
  align-items: center;
}

.author-avatar :deep(.el-avatar) {
  background-color: var(--el-color-primary);
  color: white;
  font-weight: bold;
}

.author-name {
  font-weight: bold;
  color: var(--color-text-primary);
}

.post-content {
  padding: 25px;
  margin-bottom: 20px;
}

.post-text {
  line-height: 1.6;
  color: var(--color-text-primary);
  white-space: pre-wrap;
  margin-bottom: 20px;
}

.post-images {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 15px;
  margin: 20px 0;
}

.post-image-container {
  position: relative;
  width: 100%;
  height: auto;
  min-height: 200px;
  max-height: 400px;
  overflow: hidden;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s;
  background-color: #f5f7fa;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.post-image-container:hover {
  transform: scale(1.02);
}

.post-image {
  width: 100%;
  height: 100%;
  object-fit: contain; /* 改为contain以保持图片比例 */
  border-radius: 8px;
}

.post-videos {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin: 20px 0;
}

.post-video-container {
  position: relative;
  width: 100%;
  border-radius: 12px;
  overflow: hidden;
  background-color: #000;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  margin-bottom: 20px;
}

.video-wrapper {
  position: relative;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  background-color: #000;
}

.video-js {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
}

.video-js .vjs-big-play-button {
  background-color: rgba(0, 0, 0, 0.45);
  border: none;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  line-height: 60px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.video-js:hover .vjs-big-play-button {
  background-color: var(--el-color-primary);
}

.video-js .vjs-control-bar {
  background-color: rgba(0, 0, 0, 0.7);
}

.video-js .vjs-play-progress {
  background-color: var(--el-color-primary);
}

.video-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 5px;
  z-index: 2;
}

.image-loading, .image-error {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  color: #909399;
  border-radius: 8px;
  z-index: 1;
}

.image-loading .loading-icon {
  animation: rotate 1.5s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.image-error .el-icon, .image-loading .el-icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.image-error .retry-button,
.image-error .debug-button {
  margin-top: 10px;
  margin-left: 5px;
  margin-right: 5px;
}

.image-hidden {
  opacity: 0;
}

.image-debug-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.85);
  color: white;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.debug-content {
  padding: 20px;
  max-width: 90%;
  max-height: 90%;
  overflow: auto;
  background-color: rgba(30, 30, 30, 0.9);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.debug-content h4 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  padding-bottom: 10px;
  font-size: 16px;
}

.debug-content h5 {
  margin-top: 15px;
  margin-bottom: 10px;
  color: #e6e6e6;
  font-size: 14px;
}

.debug-content p {
  margin: 8px 0;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-all;
}

.debug-content strong {
  color: #409EFF;
  font-weight: 600;
}

.api-check-result {
  background-color: rgba(64, 158, 255, 0.1);
  padding: 12px;
  border-radius: 6px;
  margin: 15px 0;
  border-left: 3px solid #409EFF;
}

.debug-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.post-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px solid var(--color-border);
}

.action-buttons {
  display: flex;
  gap: 15px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #bbb;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s;
  padding: 0 8px;
  border-radius: 4px;
  background: none;
  border: none;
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
  background: rgba(255,77,109,0.06);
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

.favorite-button, .share-button {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--color-text-light);
  padding: 6px 10px;
  border-radius: 4px;
  transition: all 0.2s ease;
  margin: 0;
}

.favorite-button:hover, .share-button:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.favorite-button.is-favorited {
  color: #ffc107;
}

.emoji-icon {
  font-size: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease;
  margin-right: 0;
}

.is-liked .emoji-icon {
  transform: scale(1.2);
}

/* 统一所有按钮中的图标样式 */
.like-button .el-icon, .favorite-button .el-icon, .share-button .el-icon, .emoji-icon {
  font-size: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-right: 4px;
}

.author-actions {
  display: flex;
  gap: 10px;
}

.loading-state {
  padding: 30px;
}

.error-state {
  text-align: center;
  padding: 40px 20px;
}

.share-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.share-url-input {
  margin: 10px 0;
}

.share-platforms {
  display: flex;
  justify-content: space-around;
  margin-top: 20px;
}

.platform-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 10px;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.platform-item:hover {
  background-color: var(--color-background-mute);
}

.platform-item .el-icon {
  font-size: 2rem;
  margin-bottom: 5px;
}

.weixin-icon {
  color: #07c160;
}

.weibo-icon {
  color: #e6162d;
}

.qq-icon {
  color: #12b7f5;
}

.qrcode-dialog-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.qrcode-container {
  margin: 20px 0;
  padding: 10px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: inline-block;
}

.qrcode-tip {
  font-size: 12px;
  color: var(--color-text-light);
  margin-top: 10px;
}

.qrcode-error {
  margin-top: 15px;
  color: #f56c6c;
  text-align: center;
}

/* 响应式布局 */
@media (max-width: 768px) {
  .post-detail-container {
    padding: 10px;
  }

  .post-title {
    font-size: 1.5rem;
  }

  .post-actions {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }

  .author-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .post-images {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }

  .video-js {
    aspect-ratio: 16 / 9;
  }

  .video-js .vjs-big-play-button {
    width: 50px;
    height: 50px;
    line-height: 50px;
  }
}

@media (max-width: 480px) {
  .video-js {
    aspect-ratio: 4 / 3;
  }

  .video-badge {
    font-size: 10px;
    padding: 4px 8px;
  }

  .video-js .vjs-big-play-button {
    width: 40px;
    height: 40px;
    line-height: 40px;
  }
}

/* 增加按钮内文本的样式统一 */
.like-button span, .favorite-button span, .share-button span {
  font-size: 14px;
  line-height: 1.4;
}

.like-button .el-icon {
  font-size: 18px;
  margin-right: 4px;
  transition: color 0.2s;
}
.like-button .el-icon,
.like-button .el-icon svg {
  color: #bdbdbd;
  fill: none;
  stroke: #bdbdbd;
}
.like-button.is-liked .el-icon,
.like-button.is-liked .el-icon svg {
  color: #ff6b6b;
  fill: #ff6b6b;
  stroke: #ff6b6b;
}

/* 视频播放器与弹幕样式 */
.video-player-container {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.custom-video-player {
  width: 100%;
  border-radius: 8px;
}

.danmaku-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 80%; /* 避免遮挡视频控制栏 */
  pointer-events: none; /* 允许点击穿透到视频 */
  z-index: 10;
  overflow: hidden;
}

.danmaku-item {
  position: absolute;
  white-space: nowrap;
  will-change: transform;
  user-select: none;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
  font-family: "Microsoft YaHei", sans-serif;
  opacity: 0.8; /* 默认透明度 */
}

.danmaku-item.scroll {
  right: -100%;
  animation: danmaku-scroll linear forwards;
}

.danmaku-item.top {
  top: 5% !important;
  left: 50%;
  transform: translateX(-50%);
  animation: danmaku-fix 4s linear forwards;
}

.danmaku-item.bottom {
  bottom: 30% !important;
  top: auto !important;
  left: 50%;
  transform: translateX(-50%);
  animation: danmaku-fix 4s linear forwards;
}

@keyframes danmaku-scroll {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-200%);
  }
}

@keyframes danmaku-fix {
  0%, 80% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
  }
}

.video-custom-controls {
  position: absolute;
  bottom: 40px;
  left: 0;
  width: 100%;
  padding: 0 10px;
  z-index: 20;
  display: flex;
  justify-content: flex-end;
}

.danmaku-control-panel {
  background-color: rgba(0, 0, 0, 0.6);
  border-radius: 20px;
  padding: 5px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.danmaku-input-area {
  margin-top: 10px;
  padding: 0 5px;
}

.danmaku-position-selector {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.danmaku-settings {
  padding: 10px;
}

.setting-item {
  margin-bottom: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.danmaku-color-picker {
  z-index: 3000 !important;
}

/* 深色模式适配 */
:deep(html.dark) .danmaku-item {
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

:deep(html.dark) .danmaku-control-panel {
  background-color: rgba(30, 30, 30, 0.8);
}
</style>