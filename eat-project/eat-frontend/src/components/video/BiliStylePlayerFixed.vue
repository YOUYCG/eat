<template>
  <div class="bili-style-player">
    <div class="video-container" ref="videoContainer"
         @mouseenter="handleMouseEnter"
         @mouseleave="handleMouseLeave">
      <!-- 视频封面 -->
      <div
        v-if="!videoLoaded && !isPlaying && posterUrl"
        class="video-poster"
        @click="startPlay"
      >
        <img :src="posterUrl" alt="视频封面" class="poster-image">
        <div class="play-overlay">
          <div class="play-button">
            <el-icon><VideoPlay /></el-icon>
          </div>
        </div>
      </div>

      <!-- 视频播放器 -->
      <video
        ref="videoEl"
        class="video-player"
        :poster="posterUrl"
        preload="metadata"
        @timeupdate="handleTimeUpdate"
        @play="handlePlay"
        @pause="handlePause"
        @ended="handleEnded"
        @click="togglePlay"
        @canplay="handleCanPlay"
        @loadedmetadata="handleMetadataLoaded"
        @error="handleVideoError"
      >
        <source :src="videoSrc" :type="videoType">
        <p>您的浏览器不支持HTML5视频播放，请升级浏览器或使用其他浏览器。</p>
      </video>

      <!-- 添加调试信息显示 -->
      <div v-if="videoError" class="video-error-overlay">
        <div class="error-message">
          <h3>视频加载失败</h3>
          <p>{{ videoErrorMessage }}</p>
          <p>视频地址: {{ videoSrc }}</p>
          <el-button type="primary" @click="retryLoadVideo">重试</el-button>
        </div>
      </div>

      <!-- 自定义弹幕层 -->
      <div v-if="danmakuVisible" class="danmaku-container" :style="{ opacity: danmakuOpacity / 100 }">
        <div
          v-for="(danmaku, i) in visibleDanmakus"
          :key="`danmaku-${i}-${danmaku.id || i}`"
          class="danmaku-item"
          :class="[danmaku.type, {'danmaku-bold': danmaku.fontWeight === 'bold'}]"
          :style="{
            color: danmaku.color,
            fontSize: `${danmaku.fontSize}px`,
            fontWeight: danmaku.fontWeight,
            top: danmaku.top + 'px',
            animationDuration: `${danmaku.type === 'scroll' ? speedMap[danmakuSpeed] : 4}s`,
            animationPlayState: isPaused ? 'paused' : 'running',
            textShadow: getDanmakuShadow(danmaku.color)
          }"
          @animationend="removeDanmaku(i)"
        >
          {{ danmaku.text }}
        </div>
      </div>

      <!-- 弹幕密度提示 -->
      <div v-if="danmakuVisible && showDanmakuDensity" class="danmaku-density-indicator">
        <div class="density-bar">
          <div class="density-progress" :style="{ width: `${danmakuDensityPercent}%` }"></div>
        </div>
        <span class="density-label">弹幕密度: {{ danmakuDensityLabel }}</span>
      </div>

      <!-- 自定义控制栏 -->
      <Transition name="custom-controls">
        <div class="custom-controls" v-if="showControls">
          <!-- 进度条 -->
          <div class="progress-bar-container">
            <div class="progress-bar" ref="progressBar" @click="handleProgressClick">
              <div class="progress-background"></div>
              <div class="progress-buffered" :style="{ width: bufferedPercent + '%' }"></div>
              <div class="progress-current" :style="{ width: progressPercent + '%' }"></div>
              <div
                class="progress-thumb"
                :style="{ left: progressPercent + '%' }"
                @mousedown="startDragging"
              ></div>
              <!-- 悬停时间提示 -->
              <div
                class="progress-hover-time"
                v-if="showHoverTime"
                :style="{ left: hoverPosition + 'px' }"
              >
                {{ formatTime(hoverTime) }}
              </div>
            </div>
          </div>

          <div class="controls-bottom">
            <div class="control-left">
              <button class="control-btn play-btn" @click="togglePlay">
                <el-icon>
                  <VideoPlay v-if="!isPlaying" />
                  <VideoPause v-else />
                </el-icon>
              </button>

              <!-- 时间显示 -->
              <div class="time-display">
                <span>{{ formatTime(currentTime) }}</span>
                <span class="time-separator">/</span>
                <span>{{ formatTime(duration) }}</span>
              </div>
            </div>

            <div class="control-right">
              <!-- 音量控制 -->
              <div class="volume-control">
                <button class="control-btn volume-btn" @click="toggleMute">
                  <el-icon>
                    <Mute v-if="isMuted" />
                    <Headset v-else />
                  </el-icon>
                </button>
                <div class="volume-slider-container">
                  <div class="volume-slider" ref="volumeSlider" @click="handleVolumeClick">
                    <div class="volume-background"></div>
                    <div class="volume-current" :style="{ width: volumePercent + '%' }"></div>
                    <div
                      class="volume-thumb"
                      :style="{ left: volumePercent + '%' }"
                      @mousedown="startVolumeDragging"
                    ></div>
                  </div>
                </div>
              </div>

              <div class="danmaku-control">
                <el-switch
                  v-model="danmakuVisible"
                  active-text="弹幕"
                  inactive-text=""
                  @change="toggleDanmaku"
                />
                <el-button
                  v-if="danmakuVisible"
                  size="small"
                  @click="openDanmakuSettings"
                  type="text"
                >
                  设置
                </el-button>
              </div>

              <button class="control-btn fullscreen-btn" @click="toggleFullscreen">
                <el-icon><FullScreen /></el-icon>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- 弹幕输入区域 - B站风格增强版 -->
    <div class="danmaku-input-area" v-if="danmakuVisible">
      <div class="danmaku-input-container">
        <div class="danmaku-position-wrapper">
          <el-dropdown trigger="click" @command="handlePositionSelect">
            <div class="danmaku-position-selector">
              <span>{{ positionLabels[danmakuPosition] }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="scroll">
                  <div class="position-item">
                    <span class="position-icon">↔️</span>
                    <span>滚动弹幕</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="top">
                  <div class="position-item">
                    <span class="position-icon">⬆️</span>
                    <span>顶部弹幕</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="bottom">
                  <div class="position-item">
                    <span class="position-icon">⬇️</span>
                    <span>底部弹幕</span>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <div class="danmaku-input-wrapper">
          <el-input
            v-model="danmakuText"
            placeholder="发送弹幕 (最多50字)"
            :maxlength="50"
            clearable
            @keyup.enter="sendDanmaku"
            class="danmaku-input"
          >
            <template #prefix>
              <el-icon class="danmaku-input-icon"><ChatDotRound /></el-icon>
            </template>
            <template #suffix>
              <span class="danmaku-char-count" :class="{ 'char-count-warning': danmakuText.length > 30 }">
                {{ danmakuText.length }}/50
              </span>
            </template>
          </el-input>
        </div>

        <div class="danmaku-controls-wrapper">
          <el-popover
            placement="top"
            trigger="click"
            :width="200"
            popper-class="color-popover"
          >
            <template #reference>
              <div class="color-preview" :style="{ backgroundColor: danmakuColor }">
                <span class="color-text">颜色</span>
              </div>
            </template>
            <div class="color-picker-container">
              <div class="color-presets">
                <div
                  v-for="(color, index) in predefineColors"
                  :key="index"
                  class="color-preset-item"
                  :style="{ backgroundColor: color }"
                  :class="{ 'active': danmakuColor === color }"
                  @click="danmakuColor = color"
                ></div>
              </div>
              <el-color-picker
                v-model="danmakuColor"
                size="small"
                :predefine="predefineColors"
                show-alpha
                popper-class="danmaku-color-picker"
              />
            </div>
          </el-popover>

          <el-button
            type="primary"
            @click="sendDanmaku"
            :disabled="!danmakuText.trim()"
            class="send-danmaku-btn"
          >发送</el-button>
        </div>
      </div>
    </div>

    <!-- 弹幕设置对话框 - B站风格增强版 -->
    <el-dialog
      v-model="danmakuSettingsVisible"
      title="弹幕设置"
      width="350px"
      align-center
      class="danmaku-settings-dialog"
    >
      <div class="danmaku-settings">
        <div class="setting-header">
          <span class="setting-title">基本设置</span>
        </div>

        <div class="setting-item">
          <span class="setting-label">弹幕显示</span>
          <el-switch
            v-model="danmakuVisible"
            @change="toggleDanmaku"
            active-color="#FB7299"
          />
        </div>

        <div class="setting-item">
          <span class="setting-label">弹幕透明度</span>
          <div class="slider-with-value">
            <el-slider
              v-model="danmakuOpacity"
              :min="20"
              :max="100"
              :step="10"
              @change="updateDanmakuConfig"
              :show-tooltip="false"
            />
            <span class="slider-value">{{ danmakuOpacity }}%</span>
          </div>
        </div>

        <div class="setting-header">
          <span class="setting-title">弹幕样式</span>
        </div>

        <div class="setting-item">
          <span class="setting-label">弹幕大小</span>
          <el-radio-group
            v-model="danmakuFontSize"
            @change="updateDanmakuConfig"
            size="small"
          >
            <el-radio-button label="small">小</el-radio-button>
            <el-radio-button label="medium">中</el-radio-button>
            <el-radio-button label="large">大</el-radio-button>
          </el-radio-group>
        </div>

        <div class="setting-item">
          <span class="setting-label">弹幕速度</span>
          <el-radio-group
            v-model="danmakuSpeed"
            @change="updateDanmakuConfig"
            size="small"
          >
            <el-radio-button label="slow">慢</el-radio-button>
            <el-radio-button label="normal">中</el-radio-button>
            <el-radio-button label="fast">快</el-radio-button>
          </el-radio-group>
        </div>

        <div class="setting-item">
          <span class="setting-label">粗体弹幕</span>
          <el-switch
            v-model="danmakuBold"
            @change="updateDanmakuConfig"
            active-color="#FB7299"
          />
        </div>

        <div class="setting-item">
          <span class="setting-label">默认位置</span>
          <el-radio-group
            v-model="danmakuPosition"
            @change="updateDanmakuConfig"
            size="small"
          >
            <el-radio-button label="scroll">滚动</el-radio-button>
            <el-radio-button label="top">顶部</el-radio-button>
            <el-radio-button label="bottom">底部</el-radio-button>
          </el-radio-group>
        </div>

        <div class="setting-header">
          <span class="setting-title">高级设置</span>
        </div>

        <div class="setting-item">
          <span class="setting-label">弹幕密度</span>
          <div class="density-display">
            <div class="density-bar-settings">
              <div class="density-progress" :style="{ width: `${danmakuDensityPercent}%` }"></div>
            </div>
            <span class="density-value">{{ danmakuDensityLabel }}</span>
          </div>
        </div>

        <div class="setting-actions">
          <el-button type="danger" @click="clearAllDanmakus" size="small">清空弹幕</el-button>
          <el-button type="primary" @click="danmakuSettingsVisible = false" size="small">确定</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { VideoPlay, VideoPause, FullScreen, ArrowDown, Mute, Headset } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import '@/assets/styles/danmaku.css';

export default defineComponent({
  name: 'BiliStylePlayerFixed',
  components: {
    VideoPlay,
    VideoPause,
    FullScreen,
    ArrowDown,
    Headset,
    Mute
  },
  props: {
    videoSrc: {
      type: String,
      required: true
    },
    videoType: {
      type: String,
      default: 'video/mp4'
    },
    autoplay: {
      type: Boolean,
      default: false
    },
    poster: {
      type: String,
      default: ''
    },
    historicalDanmus: {
      type: Array,
      default: () => []
    },
    isUserLoggedIn: {
      type: Boolean,
      default: false
    },
    videoIndex: {
      type: Number,
      default: 0
    }
  },
  emits: ['danmaku-sent', 'login-required'],
  setup(props, { emit }) {
    // 视频播放器相关
    const videoEl = ref(null);
    const videoContainer = ref(null);
    const progressBar = ref(null);
    const volumeSlider = ref(null);
    const isPlaying = ref(false);
    const isPaused = ref(true);
    const currentTime = ref(0);
    const duration = ref(0);
    const buffered = ref(0);
    const volume = ref(1);
    const isMuted = ref(false);
    const showControls = ref(true);
    const controlsTimer = ref(null);
    const videoError = ref(false);
    const videoErrorMessage = ref('');
    const videoLoaded = ref(false);
    const posterUrl = ref(props.poster || '');
    const videoThumbnailGenerated = ref(false);

    // 添加预定义颜色列表
    const predefineColors = ref([
      '#ff4500', // 橙红色
      '#ff8c00', // 深橙色
      '#ffd700', // 金色
      '#90ee90', // 浅绿色
      '#00ced1', // 青色
      '#1e90ff', // 道奇蓝
      '#c71585', // 中紫红色
      '#ff69b4', // 热粉红
      '#ffffff', // 白色
      '#000000'  // 黑色
    ]);

    // 位置标签映射
    const positionLabels = ref({
      scroll: '滚动',
      top: '顶部',
      bottom: '底部'
    });

    // 字体大小映射
    const fontSizeMap = ref({
      small: 14,
      medium: 20,
      large: 28
    });

    // 速度映射
    const speedMap = ref({
      slow: 12,
      normal: 8,
      fast: 5
    });

    // 进度条相关
    const isDragging = ref(false);
    const isVolumeDragging = ref(false);
    const showHoverTime = ref(false);
    const hoverTime = ref(0);
    const hoverPosition = ref(0);

    // 计算属性
    const progressPercent = computed(() => {
      if (duration.value <= 0) return 0;
      return (currentTime.value / duration.value) * 100;
    });

    const bufferedPercent = computed(() => {
      if (duration.value <= 0) return 0;
      return (buffered.value / duration.value) * 100;
    });

    const volumePercent = computed(() => {
      return isMuted.value ? 0 : volume.value * 100;
    });

    // 弹幕相关
    const visibleDanmakus = ref([]);
    const allDanmakus = ref([]);
    const danmakuVisible = ref(true);
    const danmakuText = ref('');
    const danmakuColor = ref('#FFFFFF');
    const danmakuPosition = ref('scroll');
    const danmakuOpacity = ref(80);
    const danmakuSpeed = ref('normal');
    const danmakuFontSize = ref('medium');
    const danmakuBold = ref(false);
    const danmakuSettingsVisible = ref(false);
    // 用于跟踪轨道使用情况 - 已被trackLastUsageTime替代，保留以兼容旧代码
    // eslint-disable-next-line no-unused-vars
    const danmakuTrackUsage = ref({});
    const showDanmakuDensity = ref(false);
    const danmakuDensityPercent = ref(0); // 弹幕密度百分比

    // 计算弹幕密度标签
    const danmakuDensityLabel = computed(() => {
      const percent = danmakuDensityPercent.value;
      if (percent < 30) return '稀疏';
      if (percent < 60) return '适中';
      if (percent < 85) return '密集';
      return '爆炸';
    });

    // 优化轨道分配算法，更类似B站
    const danmakuTracks = ref([]);
    const TRACK_COUNT = 15; // 默认轨道数
    const trackLastUsageTime = ref({}); // 记录每个轨道最后使用时间
    const trackDanmakuMap = ref({}); // 记录每个轨道上的弹幕

    // 初始化弹幕轨道
    const initDanmakuTracks = () => {
      danmakuTracks.value = Array(TRACK_COUNT).fill(0);
      trackLastUsageTime.value = {};
      trackDanmakuMap.value = {};

      // 初始化每个轨道
      for (let i = 0; i < TRACK_COUNT; i++) {
        trackLastUsageTime.value[i] = 0;
        trackDanmakuMap.value[i] = [];
      }
    };

    // 获取弹幕文字阴影
    const getDanmakuShadow = (color) => {
      // 分析颜色亮度，暗色文字给亮色描边，亮色文字给暗色描边
      const isHex = color.startsWith('#');
      let r, g, b;

      if (isHex) {
        const hex = color.slice(1);
        r = parseInt(hex.slice(0, 2), 16);
        g = parseInt(hex.slice(2, 4), 16);
        b = parseInt(hex.slice(4, 6), 16);
      } else if (color.startsWith('rgb')) {
        const matches = color.match(/\d+/g);
        if (matches && matches.length >= 3) {
          [r, g, b] = matches.map(Number);
        }
      }

      if (r !== undefined && g !== undefined && b !== undefined) {
        // 计算亮度 (简化公式)
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;

        // 暗色文字给亮色描边
        if (brightness < 125) {
          return '-1px -1px 1px rgba(255,255,255,0.5), 1px -1px 1px rgba(255,255,255,0.5), -1px 1px 1px rgba(255,255,255,0.5), 1px 1px 1px rgba(255,255,255,0.5)';
        } else {
          // 亮色文字给暗色描边
          return '-1px -1px 1px rgba(0,0,0,0.5), 1px -1px 1px rgba(0,0,0,0.5), -1px 1px 1px rgba(0,0,0,0.5), 1px 1px 1px rgba(0,0,0,0.5)';
        }
      }

      // 默认描边
      return '-1px -1px 1px rgba(0,0,0,0.5), 1px -1px 1px rgba(0,0,0,0.5), -1px 1px 1px rgba(0,0,0,0.5), 1px 1px 1px rgba(0,0,0,0.5)';
    };

    // 弹幕碰撞检测 - 增强版
    // eslint-disable-next-line no-unused-vars
    const checkCollision = (trackIndex, danmakuWidth) => {
      // danmakuWidth参数用于未来扩展，目前使用弹幕对象自身的width属性
      const containerWidth = videoContainer.value?.clientWidth || 600;
      const now = Date.now();

      // 获取当前轨道上的所有弹幕
      const trackDanmakus = trackDanmakuMap.value[trackIndex] || [];

      // 如果轨道为空，则没有碰撞
      if (trackDanmakus.length === 0) return false;

      // 检查每个弹幕的位置
      for (const danmaku of trackDanmakus) {
        // 计算弹幕已经移动的时间
        const elapsedTime = (now - danmaku.startTime) / 1000;

        // 计算弹幕的当前位置
        const speed = containerWidth / (speedMap.value[danmakuSpeed.value] || 8); // 像素/秒
        const danmakuPosition = containerWidth - (speed * elapsedTime);

        // 如果弹幕已经移出屏幕，则跳过
        if (danmakuPosition + danmaku.width < 0) continue;

        // 计算新弹幕的起始位置 (用于调试和未来扩展)
        // eslint-disable-next-line no-unused-vars
        const newDanmakuPosition = containerWidth;

        // 如果现有弹幕的位置在屏幕右侧1/3处，判定为碰撞
        // 这个阈值可以调整，越小弹幕越密集，越大弹幕越稀疏
        if (danmakuPosition > containerWidth * 0.7) {
          return true;
        }

        // 如果现有弹幕的宽度很长，也可能造成碰撞
        const danmakuEndPosition = danmakuPosition + danmaku.width;
        if (danmakuEndPosition > containerWidth * 0.6) {
          return true;
        }
      }

      return false;
    };

    // 获取轨道位置 (B站风格增强版)
    const getTrackPosition = (type, danmakuText, fontSize) => {
      // 获取弹幕容器
      const container = document.querySelector('.danmaku-container');
      if (!container) return 0;

      const containerHeight = container.clientHeight;
      // eslint-disable-next-line no-unused-vars
      const containerWidth = container.clientWidth; // 用于计算弹幕位置和动画

      // 最小轨道高度
      const trackHeight = 30;

      // 计算轨道数（向下取整）
      const maxTracks = Math.floor(containerHeight / trackHeight);

      // 至少保证一个轨道
      const trackCount = Math.max(1, maxTracks - 1);

      // 估算弹幕宽度 (根据文本长度和字体大小)
      const estimatedWidth = danmakuText.length * (fontSize || 20) * 0.6;

      if (type === 'scroll') {
        // 为滚动弹幕选择轨道 - B站风格算法
        const now = Date.now();

        // 首先尝试找到没有碰撞的轨道
        const availableTracks = [];

        for (let i = 0; i < trackCount; i++) {
          // 检查轨道是否有碰撞
          if (!checkCollision(i, estimatedWidth)) {
            availableTracks.push({
              index: i,
              lastUsed: trackLastUsageTime.value[i] || 0
            });
          }
        }

        // 如果有可用轨道，按最后使用时间排序，选择最早使用的轨道
        if (availableTracks.length > 0) {
          availableTracks.sort((a, b) => a.lastUsed - b.lastUsed);
          return availableTracks[0].index;
        }

        // 如果所有轨道都有碰撞，选择最早使用的轨道
        const allTracks = Array.from({ length: trackCount }).map((_, i) => ({
          index: i,
          lastUsed: trackLastUsageTime.value[i] || 0
        }));

        allTracks.sort((a, b) => a.lastUsed - b.lastUsed);

        // 如果最早的轨道超过5秒未使用，或者弹幕密度低于50%，则使用它
        if (allTracks[0].lastUsed === 0 ||
            now - allTracks[0].lastUsed > 5000 ||
            danmakuDensityPercent.value < 50) {
          return allTracks[0].index;
        }

        // 否则使用加权随机选择，偏好较早使用的轨道
        // 权重计算：轨道索引越小（越早使用），权重越大
        const totalTracks = allTracks.length;
        const weights = allTracks.map((track, idx) => totalTracks - idx);
        const totalWeight = weights.reduce((sum, w) => sum + w, 0);

        // 随机选择一个轨道，权重越大的轨道被选中的概率越高
        let random = Math.random() * totalWeight;
        for (let i = 0; i < weights.length; i++) {
          random -= weights[i];
          if (random <= 0) {
            return allTracks[i].index;
          }
        }

        // 兜底：返回第一个轨道
        return allTracks[0].index;
      } else if (type === 'top') {
        // 为顶部固定弹幕选择轨道 - 增强版
        // 查找当前无顶部弹幕的轨道
        const usedTracks = new Set(
          visibleDanmakus.value
            .filter(d => d.type === 'top')
            .map(d => d.track)
        );

        // 限制顶部弹幕只使用前1/3的轨道
        const topTrackLimit = Math.max(1, Math.floor(trackCount / 3));

        // 查找未使用的轨道
        for (let i = 0; i < topTrackLimit; i++) {
          if (!usedTracks.has(i)) {
            return i;
          }
        }

        // 如果所有轨道都被使用，返回随机轨道
        return Math.floor(Math.random() * topTrackLimit);
      } else if (type === 'bottom') {
        // 为底部固定弹幕选择轨道 - 增强版
        // 查找当前无底部弹幕的轨道
        const usedTracks = new Set(
          visibleDanmakus.value
            .filter(d => d.type === 'bottom')
            .map(d => d.track)
        );

        // 限制底部弹幕只使用后1/3的轨道
        const bottomTrackStart = Math.max(0, trackCount - Math.floor(trackCount / 3));
        const bottomTrackCount = trackCount - bottomTrackStart;

        // 查找未使用的轨道，从底部开始
        for (let i = 0; i < bottomTrackCount; i++) {
          const trackIndex = bottomTrackStart + i;
          if (!usedTracks.has(trackIndex)) {
            return trackIndex;
          }
        }

        // 如果所有轨道都被使用，返回随机轨道
        return bottomTrackStart + Math.floor(Math.random() * bottomTrackCount);
      }

      // 默认返回第一条轨道
      return 0;
    };

    // 添加弹幕到显示列表 - B站风格增强版
    const addDanmaku = (danmaku) => {
      if (!danmakuVisible.value) return;

      // 弹幕文本安全检查
      const safeText = (danmaku.text || '').slice(0, 50);
      if (!safeText) return;

      // 获取弹幕容器尺寸
      const container = document.querySelector('.danmaku-container');
      if (!container) return;

      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      // 弹幕最小轨道高度
      const trackHeight = 30;

      // 计算可用轨道数量（向下取整）
      const trackCount = Math.floor((containerHeight - 20) / trackHeight);
      if (trackCount <= 0) return;

      // 弹幕设置
      const color = danmaku.color || '#FFFFFF';
      const type = danmaku.type || 'scroll';
      const fontSize = danmaku.fontSize || 20;
      const fontWeight = danmaku.fontWeight || 'normal';

      // 创建弹幕元素
      const danmakuElement = document.createElement('div');
      danmakuElement.className = `danmaku-item danmaku-${type}`;
      danmakuElement.textContent = safeText;
      danmakuElement.style.color = color;
      danmakuElement.style.fontSize = `${fontSize}px`;
      danmakuElement.style.fontWeight = fontWeight;
      danmakuElement.style.opacity = danmakuOpacity.value / 100;
      danmakuElement.style.textShadow = getDanmakuShadow(color);

      // 估算弹幕宽度
      const estimatedWidth = safeText.length * fontSize * 0.6;

      // 选择弹幕轨道 - 使用增强版轨道分配算法
      let trackIndex = 0;

      if (type === 'scroll') {
        // 为滚动弹幕选择轨道
        trackIndex = getTrackPosition(type, safeText, fontSize);
      } else if (type === 'top') {
        // 为顶部固定弹幕选择轨道
        trackIndex = getTrackPosition('top', safeText, fontSize);
      } else if (type === 'bottom') {
        // 为底部固定弹幕选择轨道
        trackIndex = getTrackPosition('bottom', safeText, fontSize);
      }

      // 设置弹幕位置
      if (type === 'scroll') {
        danmakuElement.style.top = `${trackIndex * trackHeight}px`;
        danmakuElement.style.left = `${containerWidth}px`;

        // 设置速度 (基于设置和弹幕长度)
        const speedFactor = speedMap.value[danmakuSpeed.value] || 8;
        const baseDuration = 10; // 基础时间

        // 根据弹幕长度调整持续时间，较长的弹幕需要更长的时间
        const lengthFactor = Math.min(1.5, Math.max(0.8, safeText.length / 20));
        const duration = baseDuration * speedFactor * lengthFactor;

        danmakuElement.style.animationDuration = `${duration}s`;
      } else if (type === 'top') {
        danmakuElement.style.top = `${trackIndex * trackHeight}px`;
        danmakuElement.style.left = '50%';
        danmakuElement.style.transform = 'translateX(-50%)';
      } else if (type === 'bottom') {
        danmakuElement.style.bottom = `${trackIndex * trackHeight}px`;
        danmakuElement.style.left = '50%';
        danmakuElement.style.transform = 'translateX(-50%)';
      }

      // 为弹幕元素添加点击事件
      danmakuElement.addEventListener('click', () => {
        removeDanmaku(danmaku.id);
      });

      // 添加弹幕到容器
      container.appendChild(danmakuElement);

      // 创建弹幕对象
      const danmakuObj = {
        id: danmaku.id,
        element: danmakuElement,
        track: trackIndex,
        type: type,
        width: estimatedWidth,
        startTime: Date.now()
      };

      // 添加到可视弹幕列表
      visibleDanmakus.value.push(danmakuObj);

      // 更新轨道使用情况
      if (type === 'scroll') {
        // 记录轨道最后使用时间
        trackLastUsageTime.value[trackIndex] = Date.now();

        // 将弹幕添加到轨道映射中
        if (!trackDanmakuMap.value[trackIndex]) {
          trackDanmakuMap.value[trackIndex] = [];
        }
        trackDanmakuMap.value[trackIndex].push(danmakuObj);
      }

      // 更新弹幕密度
      updateDanmakuDensity();

      // 设置自动移除（仅滚动弹幕）
      if (type === 'scroll') {
        const animationDuration = parseFloat(danmakuElement.style.animationDuration) * 1000;
        setTimeout(() => {
          if (container.contains(danmakuElement)) {
            container.removeChild(danmakuElement);
          }

          // 从轨道映射中移除
          if (trackDanmakuMap.value[trackIndex]) {
            trackDanmakuMap.value[trackIndex] = trackDanmakuMap.value[trackIndex].filter(d => d.id !== danmaku.id);
          }

          // 从可视弹幕列表中移除
          visibleDanmakus.value = visibleDanmakus.value.filter(d => d.id !== danmaku.id);

          // 更新弹幕密度
          updateDanmakuDensity();
        }, animationDuration + 500); // 加一点额外时间确保完全消失
      } else {
        // 固定弹幕显示5秒
        setTimeout(() => {
          if (container.contains(danmakuElement)) {
            container.removeChild(danmakuElement);
          }

          // 从可视弹幕列表中移除
          visibleDanmakus.value = visibleDanmakus.value.filter(d => d.id !== danmaku.id);

          // 更新弹幕密度
          updateDanmakuDensity();
        }, 5000);
      }
    };

    // 移除弹幕 - 增强版
    const removeDanmaku = (id) => {
      // 查找弹幕索引
      const index = visibleDanmakus.value.findIndex(d => d.id === id);

      if (index >= 0) {
        const danmaku = visibleDanmakus.value[index];
        const trackIndex = danmaku.track;
        const element = danmaku.element;

        // 从DOM中移除
        if (element && element.parentNode) {
          element.parentNode.removeChild(element);
        }

        // 从轨道映射中移除
        if (trackDanmakuMap.value[trackIndex]) {
          trackDanmakuMap.value[trackIndex] = trackDanmakuMap.value[trackIndex].filter(d => d.id !== id);
        }

        // 从可视弹幕列表中移除
        visibleDanmakus.value.splice(index, 1);

        // 更新弹幕密度
        updateDanmakuDensity();
      }
    };

    // 发送弹幕 - 增强版
    const sendDanmaku = async () => {
      if (!danmakuText.value.trim()) {
        console.log('弹幕内容为空，取消发送');
        return;
      }

      // 增强版登录状态检查
      console.log('发送弹幕 - 登录状态检查:', props.isUserLoggedIn);

      if (!props.isUserLoggedIn) {
        console.log('用户未登录或登录状态异常，触发login-required事件');

        // 保存当前弹幕文本，以便登录后恢复
        const savedDanmakuText = danmakuText.value;

        // 显示加载提示
        const loadingMessage = ElMessage({
          message: '正在验证登录状态...',
          type: 'info',
          duration: 0 // 不自动关闭
        });

        try {
          // 触发login-required事件，让父组件尝试刷新token
          // 这里使用事件而不是直接调用父组件方法，保持组件解耦
          emit('login-required');

          // 等待父组件处理登录状态
          // 使用Promise和setTimeout结合，提供更好的异步处理
          let loginCheckAttempts = 0;
          const maxLoginCheckAttempts = 20; // 最多检查20次

          const loginResult = await new Promise(resolve => {
            // 设置一个较长的超时时间，确保有足够时间处理登录
            const checkInterval = setInterval(() => {
              loginCheckAttempts++;
              console.log(`检查登录状态 (${loginCheckAttempts}/${maxLoginCheckAttempts}): ${props.isUserLoggedIn ? '已登录' : '未登录'}`);

              if (props.isUserLoggedIn) {
                console.log('检测到用户已登录，停止检查');
                clearInterval(checkInterval);
                resolve(true);
              } else if (loginCheckAttempts >= maxLoginCheckAttempts) {
                console.log('达到最大检查次数，停止检查');
                clearInterval(checkInterval);
                resolve(false);
              }
            }, 500); // 每500ms检查一次

            // 增加超时时间到10秒，给服务器更多响应时间
            setTimeout(() => {
              clearInterval(checkInterval);
              console.log('登录状态检查超时');
              resolve(false);
            }, 10000); // 10秒超时
          });

          // 关闭加载提示
          loadingMessage.close();

          // 再次检查登录状态
          if (loginResult && props.isUserLoggedIn) {
            console.log('登录状态已刷新，继续发送弹幕');
            // 恢复之前保存的弹幕文本
            if (danmakuText.value.trim() === '') {
              danmakuText.value = savedDanmakuText;
            }
            // 继续发送弹幕流程
            processSendDanmaku();
          } else {
            console.log('登录状态验证失败，取消发送弹幕');
            ElMessage({
              message: '登录状态验证失败，请重新登录后再发送弹幕',
              type: 'warning',
              duration: 3000
            });
          }
        } catch (error) {
          console.error('验证登录状态过程中发生错误:', error);
          loadingMessage.close();
          ElMessage.error('验证登录状态时发生错误，请稍后再试');
        }

        return;
      }

      // 如果已登录，直接处理发送弹幕
      processSendDanmaku();
    };

    // 处理发送弹幕的实际逻辑
    const processSendDanmaku = () => {
      const currentTimeSec = videoEl.value ? Math.floor(videoEl.value.currentTime) : 0;

      // 创建新弹幕对象
      const newDanmaku = {
        text: danmakuText.value.trim(),
        color: danmakuColor.value,
        type: danmakuPosition.value,
        fontSize: fontSizeMap.value[danmakuFontSize.value],
        fontWeight: danmakuBold.value ? 'bold' : 'normal',
        time: currentTimeSec,
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      };

      console.log('准备发送弹幕:', newDanmaku);

      // 先清空输入框，避免重复发送
      danmakuText.value = '';

      // 先尝试在本地显示弹幕
      try {
        addDanmaku(newDanmaku);
        console.log('弹幕已在本地显示');
      } catch (err) {
        console.error('本地显示弹幕失败:', err);
      }

      // 发射事件到父组件
      console.log('向父组件发送弹幕事件');
      emit('danmaku-sent', newDanmaku, props.videoIndex || 0);

      console.log('弹幕发送流程完成');
    };

    // 初始化历史弹幕数据
    const initHistoricalDanmakus = () => {
      console.log('初始化历史弹幕数据:', props.historicalDanmus);
      if (props.historicalDanmus && props.historicalDanmus.length > 0) {
        // 排序弹幕（按时间排序）
        const sortedDanmakus = [...props.historicalDanmus].sort((a, b) => (a.time || 0) - (b.time || 0));

        // 映射为标准格式
        allDanmakus.value = sortedDanmakus.map(d => ({
          text: d.text,
          color: d.color || '#FFFFFF',
          type: d.type || 'scroll',
          fontSize: typeof d.fontSize === 'number' ? d.fontSize : fontSizeMap.value[d.fontSize || 'medium'],
          fontWeight: d.fontWeight || (d.bold ? 'bold' : 'normal'),
          time: d.time || 0,
          displayed: false, // 初始状态为未显示
          id: d.id || `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        }));

        console.log('历史弹幕数据加载完成，共', allDanmakus.value.length, '条弹幕');
      } else {
        console.log('没有历史弹幕数据');
        allDanmakus.value = [];
      }
    };

    // 视频时间更新 - 增强版本
    const handleTimeUpdate = () => {
      if (!videoEl.value) return;

      const prevTime = currentTime.value;
      currentTime.value = videoEl.value.currentTime;
      duration.value = videoEl.value.duration || 0;

      // 更新缓冲进度
      if (videoEl.value.buffered.length > 0) {
        buffered.value = videoEl.value.buffered.end(videoEl.value.buffered.length - 1);
      }

      // 处理弹幕显示
      if (allDanmakus.value.length > 0 && danmakuVisible.value) {
        // 检测是否是跳转播放，如果时间差大于1秒，视为跳转
        const isSeek = Math.abs(currentTime.value - prevTime) > 1;

        // 获取当前时间范围
        const currentTimeSec = Math.floor(currentTime.value);
        const timeWindow = isSeek ? 5 : 0.5; // 如果是跳转，使用更大的时间窗口

        // 查找匹配当前时间的弹幕
        const matchingDanmakus = allDanmakus.value.filter(d => {
          // 跳转时重置显示状态的弹幕
          if (isSeek && Math.abs(d.time - currentTimeSec) <= timeWindow) {
            d.displayed = false;
          }

          return Math.abs(d.time - currentTimeSec) <= 0.5 && !d.displayed;
        });

        if (matchingDanmakus.length > 0) {
          console.log(`当前时间${currentTimeSec}秒，找到${matchingDanmakus.length}条匹配弹幕`);

          // 限制同时添加的弹幕数量，避免弹幕风暴
          const displayLimit = isSeek ? 10 : 5;
          const danmakusToShow = matchingDanmakus.slice(0, displayLimit);

          danmakusToShow.forEach((d, index) => {
            // 添加一点延迟，让弹幕显示更自然
            setTimeout(() => {
              d.displayed = true;
              addDanmaku({
                text: d.text,
                color: d.color,
                type: d.type,
                fontSize: d.fontSize,
                fontWeight: d.fontWeight,
                time: d.time,
                id: d.id
              });
            }, index * 100); // 每个弹幕间隔100ms，加快显示速度
          });
        }
      }
    };

    // 格式化时间
    const formatTime = (seconds) => {
      if (isNaN(seconds) || seconds < 0) return '00:00';

      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = Math.floor(seconds % 60);

      const formattedMinutes = String(minutes).padStart(2, '0');
      const formattedSeconds = String(remainingSeconds).padStart(2, '0');

      return `${formattedMinutes}:${formattedSeconds}`;
    };

    // 进度条点击
    const handleProgressClick = (e) => {
      if (!progressBar.value || !videoEl.value || duration.value <= 0) return;

      const rect = progressBar.value.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const percent = offsetX / rect.width;

      // 设置视频时间
      videoEl.value.currentTime = percent * duration.value;
    };

    // 开始拖动进度条
    const startDragging = (e) => {
      if (!videoEl.value || duration.value <= 0) return;

      isDragging.value = true;

      // 添加全局事件监听
      document.addEventListener('mousemove', handleDragging);
      document.addEventListener('mouseup', stopDragging);

      // 阻止默认行为和冒泡
      e.preventDefault();
      e.stopPropagation();
    };

    // 拖动进度条
    const handleDragging = (e) => {
      if (!isDragging.value || !progressBar.value || !videoEl.value) return;

      const rect = progressBar.value.getBoundingClientRect();
      let offsetX = e.clientX - rect.left;

      // 限制在进度条范围内
      offsetX = Math.max(0, Math.min(offsetX, rect.width));

      const percent = offsetX / rect.width;

      // 设置视频时间
      videoEl.value.currentTime = percent * duration.value;
    };

    // 停止拖动进度条
    const stopDragging = () => {
      isDragging.value = false;

      // 移除全局事件监听
      document.removeEventListener('mousemove', handleDragging);
      document.removeEventListener('mouseup', stopDragging);
    };

    // 进度条悬停
    const handleProgressHover = (e) => {
      if (!progressBar.value || !videoEl.value || duration.value <= 0) return;

      const rect = progressBar.value.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;

      // 显示时间提示
      showHoverTime.value = true;
      hoverPosition.value = offsetX;

      // 计算悬停位置对应的时间
      const percent = offsetX / rect.width;
      hoverTime.value = percent * duration.value;
    };

    // 进度条离开
    const handleProgressLeave = () => {
      showHoverTime.value = false;
    };

    // 音量控制
    const toggleMute = () => {
      if (!videoEl.value) return;

      try {
        isMuted.value = !isMuted.value;
        videoEl.value.muted = isMuted.value;
      } catch (err) {
        console.error('切换静音状态时出错:', err);
        // 出错时不改变状态
      }
    };

    // 音量滑块点击
    const handleVolumeClick = (e) => {
      if (!volumeSlider.value || !videoEl.value) return;

      const rect = volumeSlider.value.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const percent = offsetX / rect.width;

      // 确保音量是有效值（0-1之间）
      const safeVolume = isNaN(percent) ? 0 : Math.max(0, Math.min(percent, 1));

      // 设置音量
      volume.value = safeVolume;

      try {
        videoEl.value.volume = safeVolume;
      } catch (err) {
        console.error('设置音量时出错:', err);
        // 出错时设置一个默认音量
        try {
          videoEl.value.volume = 0.5;
          volume.value = 0.5;
        } catch (e) {
          console.error('设置默认音量也失败:', e);
        }
      }

      // 如果设置了音量，取消静音状态
      if (safeVolume > 0) {
        isMuted.value = false;
        videoEl.value.muted = false;
      } else {
        isMuted.value = true;
        videoEl.value.muted = true;
      }
    };

    // 开始拖动音量滑块
    const startVolumeDragging = (e) => {
      if (!videoEl.value) return;

      isVolumeDragging.value = true;

      // 添加全局事件监听
      document.addEventListener('mousemove', handleVolumeDragging);
      document.addEventListener('mouseup', stopVolumeDragging);

      // 阻止默认行为和冒泡
      e.preventDefault();
      e.stopPropagation();
    };

    // 拖动音量滑块
    const handleVolumeDragging = (e) => {
      if (!isVolumeDragging.value || !volumeSlider.value || !videoEl.value) return;

      const rect = volumeSlider.value.getBoundingClientRect();
      let offsetX = e.clientX - rect.left;

      // 限制在滑块范围内
      offsetX = Math.max(0, Math.min(offsetX, rect.width));

      const percent = offsetX / rect.width;

      // 确保音量是有效的数值（0-1之间）
      const safeVolume = isNaN(percent) ? 0 : Math.max(0, Math.min(percent, 1));

      // 设置音量
      volume.value = safeVolume;

      try {
        videoEl.value.volume = safeVolume;
      } catch (err) {
        console.error('设置音量时出错:', err);
        // 出错时设置一个默认音量
        try {
          videoEl.value.volume = 0.5;
          volume.value = 0.5;
        } catch (e) {
          console.error('设置默认音量也失败:', e);
        }
      }

      // 如果设置了音量，取消静音状态
      if (safeVolume > 0) {
        isMuted.value = false;
        videoEl.value.muted = false;
      } else {
        isMuted.value = true;
        videoEl.value.muted = true;
      }
    };

    // 停止拖动音量滑块
    const stopVolumeDragging = () => {
      isVolumeDragging.value = false;

      // 移除全局事件监听
      document.removeEventListener('mousemove', handleVolumeDragging);
      document.removeEventListener('mouseup', stopVolumeDragging);
    };

    // 播放/暂停切换
    const togglePlay = () => {
      if (!videoEl.value) return;

      if (videoEl.value.paused || videoEl.value.ended) {
        videoEl.value.play();
      } else {
        videoEl.value.pause();
      }
    };

    // 全屏切换
    const toggleFullscreen = () => {
      if (!videoContainer.value) return;

      if (!document.fullscreenElement) {
        videoContainer.value.requestFullscreen().catch(err => {
          ElMessage.error(`全屏请求失败: ${err.message}`);
        });
      } else {
        document.exitFullscreen();
      }
    };

    // 弹幕开关
    const toggleDanmaku = () => {
      if (!danmakuVisible.value) {
        // 清空现有弹幕
        visibleDanmakus.value = [];
      }
    };

    // 弹幕设置
    const updateDanmakuConfig = () => {
      console.log('更新弹幕设置');
    };

    // 打开弹幕设置
    const openDanmakuSettings = () => {
      danmakuSettingsVisible.value = true;
    };

    // 切换弹幕位置 - 旧版本
    const handlePositionChange = () => {
      const positions = ['scroll', 'top', 'bottom'];
      const currentIndex = positions.indexOf(danmakuPosition.value);
      const nextIndex = (currentIndex + 1) % positions.length;
      danmakuPosition.value = positions[nextIndex];
    };

    // 处理弹幕位置选择 - 下拉菜单版本
    const handlePositionSelect = (position) => {
      danmakuPosition.value = position;
      ElMessage.success(`已选择${positionLabels.value[position]}弹幕`);
    };

    // 清空弹幕 - 增强版
    const clearAllDanmakus = () => {
      // 获取弹幕容器
      const container = document.querySelector('.danmaku-container');
      if (container) {
        // 移除所有弹幕元素
        while (container.firstChild) {
          container.removeChild(container.firstChild);
        }
      }

      // 清空弹幕列表
      visibleDanmakus.value = [];

      // 重置轨道使用情况
      trackLastUsageTime.value = {};
      trackDanmakuMap.value = {};

      // 初始化轨道
      for (let i = 0; i < TRACK_COUNT; i++) {
        trackLastUsageTime.value[i] = 0;
        trackDanmakuMap.value[i] = [];
      }

      // 更新弹幕密度
      updateDanmakuDensity();

      // 关闭设置对话框
      danmakuSettingsVisible.value = false;

      // 提示用户
      ElMessage.success('弹幕已清空');
    };

    // 视频播放处理
    const handlePlay = () => {
      isPlaying.value = true;
      isPaused.value = false;

      // 自动隐藏控制栏
      controlsTimer.value = setTimeout(() => {
        showControls.value = false;
      }, 3000);
    };

    // 视频暂停处理
    const handlePause = () => {
      isPlaying.value = false;
      isPaused.value = true;
    };

    // 视频结束处理
    const handleEnded = () => {
      isPlaying.value = false;
      isPaused.value = true;

      // 清空弹幕
      visibleDanmakus.value = [];
    };

    // 鼠标移入移出控制栏显示
    const handleMouseEnter = () => {
      showControls.value = true;
      clearTimeout(controlsTimer.value);
    };

    const handleMouseLeave = () => {
      controlsTimer.value = setTimeout(() => {
        if (isPlaying.value) {
          showControls.value = false;
        }
      }, 2000);
    };

    // 处理视频加载成功
    const handleCanPlay = () => {
      console.log('视频可以播放了');
      videoLoaded.value = true;
      videoError.value = false;

      // 如果没有封面图且没有生成过缩略图，尝试生成缩略图
      if (!posterUrl.value && !videoThumbnailGenerated.value && videoEl.value) {
        generateVideoThumbnail();
      }
    };

    // 处理视频元数据加载
    const handleMetadataLoaded = () => {
      console.log('视频元数据已加载');

      // 如果没有封面图且没有生成过缩略图，尝试生成缩略图
      if (!posterUrl.value && !videoThumbnailGenerated.value && videoEl.value) {
        generateVideoThumbnail();
      }
    };

    // 生成视频缩略图
    const generateVideoThumbnail = () => {
      if (!videoEl.value) return;

      try {
        console.log('尝试生成视频缩略图');

        // 标记为已尝试生成
        videoThumbnailGenerated.value = true;

        // 保存当前时间
        const currentTime = videoEl.value.currentTime;

        // 设置到视频开始位置
        videoEl.value.currentTime = 0.1;

        // 使用canvas捕获视频帧
        setTimeout(() => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = videoEl.value.videoWidth;
            canvas.height = videoEl.value.videoHeight;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(videoEl.value, 0, 0, canvas.width, canvas.height);

            // 转换为图片URL
            const dataUrl = canvas.toDataURL('image/jpeg');
            posterUrl.value = dataUrl;

            console.log('视频缩略图生成成功');

            // 恢复原来的时间
            videoEl.value.currentTime = currentTime;
          } catch (err) {
            console.error('生成视频缩略图失败:', err);
          }
        }, 500);
      } catch (err) {
        console.error('生成视频缩略图失败:', err);
      }
    };

    // 开始播放
    const startPlay = () => {
      if (!videoEl.value) return;

      videoEl.value.play().catch(err => {
        console.warn('播放失败:', err);
        ElMessage.warning('视频播放失败，请重试');
      });
    };

    // 处理视频加载错误
    const handleVideoError = (e) => {
      console.error('视频加载失败:', e);
      videoError.value = true;

      if (e && e.target) {
        const videoElement = e.target;
        const errorCode = videoElement.error ? videoElement.error.code : 'unknown';

        switch(errorCode) {
          case 1:
            videoErrorMessage.value = '视频加载被中止';
            break;
          case 2:
            videoErrorMessage.value = '网络错误，请检查网络连接';
            break;
          case 3:
            videoErrorMessage.value = '视频解码错误，可能格式不支持';
            break;
          case 4:
            videoErrorMessage.value = '视频资源不可用或格式不支持';
            break;
          default:
            videoErrorMessage.value = '未知错误，请刷新页面重试';
        }
      } else {
        videoErrorMessage.value = '视频加载失败，请刷新页面重试';
      }

      ElMessage.error('视频加载失败: ' + videoErrorMessage.value);
    };

    // 重试加载视频
    const retryLoadVideo = () => {
      if (!videoEl.value) return;

      // 重置错误状态
      videoError.value = false;
      videoErrorMessage.value = '';

      // 重新加载视频
      videoEl.value.load();

      ElMessage.info('正在重新加载视频...');
    };

    // 组件挂载后初始化
    onMounted(() => {
      if (videoContainer.value) {
        videoContainer.value.addEventListener('mouseenter', handleMouseEnter);
        videoContainer.value.addEventListener('mouseleave', handleMouseLeave);
      }

      if (progressBar.value) {
        progressBar.value.addEventListener('mousemove', handleProgressHover);
        progressBar.value.addEventListener('mouseleave', handleProgressLeave);
      }

      // 初始化视频音量
      if (videoEl.value) {
        try {
          volume.value = videoEl.value.volume || 0.5;
          isMuted.value = videoEl.value.muted || false;
        } catch (err) {
          console.error('初始化音量时出错:', err);
          // 设置默认值
          volume.value = 0.5;
          isMuted.value = false;
        }

        // 设置自动播放
        if (props.autoplay) {
          videoEl.value.play().catch(err => {
            console.warn('自动播放失败:', err);
          });
        }
      }

      // 初始化弹幕轨道
      initDanmakuTracks();

      // 初始化历史弹幕数据
      initHistoricalDanmakus();

      // 添加全局键盘事件
      document.addEventListener('keydown', handleKeyDown);

      // 在组件挂载时检查登录状态
      console.log('视频播放器组件挂载, 登录状态:', props.isUserLoggedIn);
    });

    // 处理Props变化
    watch(() => props.historicalDanmus, (newDanmus) => {
      console.log('historicalDanmus props变化:', newDanmus);
      if (newDanmus && newDanmus.length > 0) {
        initHistoricalDanmakus();
      }
    }, { deep: true });

    // 组件卸载前清理
    onUnmounted(() => {
      console.log('BiliStylePlayerFixed组件卸载，清理资源');

      // 确保暂停视频播放
      if (videoEl.value) {
        try {
          console.log('暂停视频播放');
          videoEl.value.pause();
          videoEl.value.src = '';
          videoEl.value.load();
        } catch (err) {
          console.error('暂停视频时出错:', err);
        }
      }

      if (videoContainer.value) {
        videoContainer.value.removeEventListener('mouseenter', handleMouseEnter);
        videoContainer.value.removeEventListener('mouseleave', handleMouseLeave);
      }

      if (progressBar.value) {
        progressBar.value.removeEventListener('mousemove', handleProgressHover);
        progressBar.value.removeEventListener('mouseleave', handleProgressLeave);
      }

      // 移除可能存在的全局事件监听
      document.removeEventListener('mousemove', handleDragging);
      document.removeEventListener('mouseup', stopDragging);
      document.removeEventListener('mousemove', handleVolumeDragging);
      document.removeEventListener('mouseup', stopVolumeDragging);

      clearTimeout(controlsTimer.value);

      // 移除全局键盘事件
      document.removeEventListener('keydown', handleKeyDown);
    });

    // 处理键盘事件
    const handleKeyDown = (e) => {
      // 如果焦点在输入框内，不处理空格键
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        return;
      }

      // 空格键控制播放/暂停
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      }

      // 左右方向键控制进度
      if (e.code === 'ArrowLeft') {
        if (videoEl.value) {
          videoEl.value.currentTime = Math.max(0, videoEl.value.currentTime - 5);
        }
      }

      if (e.code === 'ArrowRight') {
        if (videoEl.value) {
          videoEl.value.currentTime = Math.min(duration.value, videoEl.value.currentTime + 5);
        }
      }
    };

    // 监听登录状态变化
    watch(() => props.isUserLoggedIn, (newValue) => {
      console.log('登录状态变更:', newValue);
    });

    // 更新弹幕密度 - 增强版
    const updateDanmakuDensity = () => {
      const container = document.querySelector('.danmaku-container');
      if (!container) return;

      const containerHeight = container.clientHeight;
      const trackHeight = 30;

      // 计算轨道数
      const trackCount = Math.floor(containerHeight / trackHeight);

      // 计算当前使用的轨道数 - 更精确的计算方式
      let usedTrackCount = 0;
      const usedTracks = new Set();

      // 统计每个轨道上的弹幕数量
      visibleDanmakus.value.forEach(danmaku => {
        if (!usedTracks.has(danmaku.track)) {
          usedTracks.add(danmaku.track);
          usedTrackCount++;
        }
      });

      // 计算密度百分比
      danmakuDensityPercent.value = Math.min(100, Math.round((usedTrackCount / Math.max(1, trackCount)) * 100));

      // 当密度超过40%时显示密度指示器
      showDanmakuDensity.value = danmakuDensityPercent.value > 40;
    };

    return {
      videoEl,
      videoContainer,
      progressBar,
      volumeSlider,
      isPlaying,
      isPaused,
      currentTime,
      duration,
      buffered,
      volume,
      isMuted,
      showControls,
      progressPercent,
      bufferedPercent,
      volumePercent,
      isDragging,
      isVolumeDragging,
      showHoverTime,
      hoverTime,
      hoverPosition,
      visibleDanmakus,
      allDanmakus,
      danmakuVisible,
      danmakuText,
      danmakuColor,
      danmakuPosition,
      danmakuOpacity,
      danmakuSpeed,
      danmakuFontSize,
      danmakuBold,
      danmakuSettingsVisible,
      predefineColors,
      positionLabels,
      fontSizeMap,
      speedMap,
      handleTimeUpdate,
      formatTime,
      handleProgressClick,
      startDragging,
      handleDragging,
      stopDragging,
      handleProgressHover,
      handleProgressLeave,
      toggleMute,
      handleVolumeClick,
      startVolumeDragging,
      handleVolumeDragging,
      stopVolumeDragging,
      togglePlay,
      toggleFullscreen,
      toggleDanmaku,
      updateDanmakuConfig,
      sendDanmaku,
      removeDanmaku,
      openDanmakuSettings,
      handlePositionChange,
      handlePositionSelect,
      clearAllDanmakus,
      handlePlay,
      handlePause,
      handleEnded,
      handleCanPlay,
      handleMetadataLoaded,
      generateVideoThumbnail,
      startPlay,
      handleVideoError,
      retryLoadVideo,
      videoError,
      videoErrorMessage,
      videoLoaded,
      posterUrl,
      danmakuDensityPercent,
      danmakuDensityLabel,
      showDanmakuDensity,
      getDanmakuShadow,
      updateDanmakuDensity
    };
  }
});
</script>

<style scoped>
.bili-style-player {
  width: 100%;
  background-color: #000;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.video-container {
  position: relative;
  width: 100%;
  height: 0;
  padding-bottom: 56.25%; /* 16:9 宽高比 */
  background-color: #000;
  overflow: hidden;
}

.video-player {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  z-index: 1;
}

.video-poster {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  cursor: pointer;
  overflow: hidden;
}

.poster-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.video-poster:hover .poster-image {
  transform: scale(1.05);
}

.play-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.3s ease;
}

.video-poster:hover .play-overlay {
  background-color: rgba(0, 0, 0, 0.5);
}

.play-button {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background-color: rgba(251, 114, 153, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease, background-color 0.3s ease;
}

.play-button .el-icon {
  font-size: 30px;
  color: white;
}

.video-poster:hover .play-button {
  transform: scale(1.1);
  background-color: rgba(251, 114, 153, 1);
}

/* 弹幕样式已移至 danmaku.css */

.custom-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.3), transparent);
  display: flex;
  flex-direction: column;
  padding: 10px;
  box-sizing: border-box;
  transition: opacity 0.3s;
  z-index: 3;
}

.progress-bar-container {
  width: 100%;
  padding: 5px 0;
  cursor: pointer;
}

.progress-bar {
  position: relative;
  height: 4px;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: visible;
}

.progress-bar:hover {
  height: 6px;
}

.progress-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.2);
}

.progress-buffered {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.4);
  transition: width 0.2s;
}

.progress-current {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background-color: var(--bilibili-pink, #FB7299);
  transition: width 0.1s;
}

.progress-thumb {
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  background-color: var(--bilibili-pink, #FB7299);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
  box-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.2s;
}

.progress-bar:hover .progress-thumb {
  opacity: 1;
}

.progress-hover-time {
  position: absolute;
  bottom: 15px;
  transform: translateX(-50%);
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 2px 5px;
  border-radius: 4px;
  font-size: 12px;
  pointer-events: none;
}

.controls-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 5px;
  height: 40px;
}

.control-left,
.control-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.control-btn {
  background: none;
  border: none;
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.control-btn:hover {
  color: var(--bilibili-pink, #FB7299);
}

.time-display {
  color: #fff;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 3px;
}

.time-separator {
  margin: 0 2px;
  opacity: 0.7;
}

.volume-control {
  display: flex;
  align-items: center;
  gap: 5px;
}

.volume-slider-container {
  width: 60px;
  height: 30px;
  display: flex;
  align-items: center;
  overflow: hidden;
  transition: width 0.3s;
  width: 0;
  opacity: 0;
}

.volume-control:hover .volume-slider-container {
  width: 60px;
  opacity: 1;
}

.volume-slider {
  position: relative;
  width: 50px;
  height: 4px;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  cursor: pointer;
}

.volume-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.2);
}

.volume-current {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background-color: #fff;
  transition: width 0.1s;
}

.volume-thumb {
  position: absolute;
  top: 50%;
  width: 10px;
  height: 10px;
  background-color: #fff;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  cursor: pointer;
  box-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
}

.danmaku-control {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-right: 5px;
}

/* 优化弹幕控制元素样式 */
.danmaku-control :deep(.el-switch) {
  --el-switch-on-color: var(--bilibili-pink);
}

.danmaku-control :deep(.el-button) {
  padding: 5px 8px;
  font-size: 12px;
}

/* 优化颜色选择器样式 */
:deep(.danmaku-color-picker) {
  z-index: 3000 !important;
}

/* 发送按钮样式 */
.danmaku-controls-wrapper .el-button {
  padding: 8px 15px;
  font-size: 14px;
}

.danmaku-input-area {
  padding: 10px;
  background-color: var(--el-bg-color);
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.danmaku-input-container {
  display: flex;
  align-items: center;
  gap: 10px;
}

.danmaku-position-wrapper {
  min-width: 60px;
}

.danmaku-input-wrapper {
  flex: 1;
}

.danmaku-controls-wrapper {
  display: flex;
  align-items: center;
  gap: 5px;
}

/* 位置选择器样式增强 */
.danmaku-position-selector {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: 4px;
  color: var(--bilibili-pink, #FB7299);
  background-color: rgba(251, 114, 153, 0.1);
  transition: all 0.2s ease;
}

.danmaku-position-selector:hover {
  background-color: rgba(251, 114, 153, 0.2);
}

/* 自定义控制栏动画 */
.custom-controls-enter-active,
.custom-controls-leave-active {
  transition: opacity 0.3s ease;
}

.custom-controls-enter-from,
.custom-controls-leave-to {
  opacity: 0;
}

/* 弹幕发送成功效果 */
.danmaku-sent-success {
  animation: danmaku-send-success 0.3s ease;
}

@keyframes danmaku-send-success {
  0% {
    background-color: transparent;
  }
  50% {
    background-color: rgba(251, 114, 153, 0.2);
  }
  100% {
    background-color: transparent;
  }
}

/* 弹幕密度指示器 */
.danmaku-density-indicator {
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: rgba(0, 0, 0, 0.6);
  padding: 5px 10px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  z-index: 5;
  opacity: 0.8;
  font-size: 12px;
  color: white;
  transition: opacity 0.3s;
}

.danmaku-density-indicator:hover {
  opacity: 1;
}

.density-bar {
  width: 50px;
  height: 4px;
  background-color: rgba(255, 255, 255, 0.3);
  border-radius: 2px;
  overflow: hidden;
}

.density-progress {
  height: 100%;
  background-color: var(--bilibili-pink, #FB7299);
  transition: width 0.3s ease;
}

.density-label {
  font-size: 10px;
  color: white;
}

/* 增强弹幕输入区域 */
.danmaku-input-area {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background-color: var(--el-bg-color);
  padding: 8px;
  transition: all 0.3s ease;
}

.danmaku-input-area:hover {
  background-color: var(--el-bg-color-overlay);
}

.danmaku-input-container {
  display: flex;
  align-items: center;
  gap: 10px;
}

.danmaku-position-wrapper {
  min-width: 60px;
}

.danmaku-input-wrapper {
  flex: 1;
}

.danmaku-controls-wrapper {
  display: flex;
  align-items: center;
  gap: 5px;
}

/* 位置选择器样式增强 */
.danmaku-position-selector {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: 4px;
  color: var(--bilibili-pink, #FB7299);
  background-color: rgba(251, 114, 153, 0.1);
  transition: all 0.2s ease;
}

/* 弹幕设置对话框样式 */
.danmaku-settings-dialog :deep(.el-dialog__header) {
  border-bottom: 1px solid #eee;
  padding-bottom: 15px;
}

.danmaku-settings-dialog :deep(.el-dialog__title) {
  font-weight: bold;
  color: var(--bilibili-pink, #FB7299);
}

.danmaku-settings {
  padding: 10px 0;
}

.setting-header {
  margin: 15px 0 10px;
  padding-bottom: 5px;
  border-bottom: 1px solid #f0f0f0;
}

.setting-title {
  font-weight: bold;
  font-size: 16px;
  color: #333;
  position: relative;
  padding-left: 10px;
}

.setting-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 16px;
  background-color: var(--bilibili-pink, #FB7299);
  border-radius: 3px;
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 12px 0;
  padding: 0 5px;
}

.setting-label {
  font-size: 14px;
  color: #666;
}

.slider-with-value {
  display: flex;
  align-items: center;
  width: 200px;
}

.slider-with-value .el-slider {
  margin-right: 10px;
  width: 150px;
}

.slider-value {
  min-width: 40px;
  text-align: right;
  font-size: 14px;
  color: #666;
}

.density-display {
  display: flex;
  align-items: center;
  gap: 10px;
}

.density-bar-settings {
  width: 150px;
  height: 8px;
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
  overflow: hidden;
}

.density-progress {
  height: 100%;
  background-color: var(--bilibili-pink, #FB7299);
  transition: width 0.3s ease;
}

.density-value {
  font-size: 14px;
  color: #666;
  min-width: 40px;
}

.setting-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

/* 弹幕输入区域样式已移至 danmaku.css */

/* 自定义控制栏动画 */
.custom-controls-enter-active,
.custom-controls-leave-active {
  transition: opacity 0.3s ease;
}

.custom-controls-enter-from,
.custom-controls-leave-to {
  opacity: 0;
}

/* 响应式设计 - 弹幕相关样式已移至 danmaku.css */
@media (max-width: 768px) {
  /* 弹幕相关样式已移至 danmaku.css */
}

@media (max-width: 480px) {
  .control-right {
    gap: 5px;
  }

  .volume-slider-container {
    max-width: 40px;
  }

  .volume-slider {
    width: 35px;
  }

  /* 弹幕控制相关样式已移至 danmaku.css */
}
</style>