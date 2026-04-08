<template>
  <div class="bili-style-player">
    <div class="video-container" ref="videoContainer">
      <!-- 视频播放器 -->
      <video
        ref="videoEl"
        class="video-player"
        @timeupdate="handleTimeUpdate"
        @play="handlePlay"
        @pause="handlePause"
        @ended="handleEnded"
        @click="togglePlay"
        controls
      >
        <source :src="videoSrc" :type="videoType">
        <p>您的浏览器不支持HTML5视频播放，请升级浏览器或使用其他浏览器。</p>
      </video>

      <!-- 弹幕层 -->
      <vue3-danmaku
        v-if="danmakuVisible"
        ref="danmakuRef"
        class="danmaku-layer"
        :danmus="danmus"
        :config="danmakuConfig"
        :useSlot="false"
        @dm-send="handleDanmuClick"
      >
      </vue3-danmaku>

      <!-- 自定义控制栏 -->
      <div class="custom-controls" v-if="showControls">
        <div class="control-left">
          <button class="control-btn play-btn" @click="togglePlay">
            <el-icon>
              <VideoPlay v-if="!isPlaying" />
              <VideoPause v-else />
            </el-icon>
          </button>
        </div>
        
        <div class="control-right">
          <div class="volume-control">
            <button class="control-btn volume-btn" @click="toggleMute">
              <el-icon>
                <Mute v-if="isMuted" />
                <VolumeUp v-else />
              </el-icon>
            </button>
            <div class="volume-slider-container">
              <div class="volume-slider" @click="handleVolumeClick">
                <div class="volume-background"></div>
                <div class="volume-current" :style="{ width: (isMuted ? 0 : volume * 100) + '%' }"></div>
                <div 
                  class="volume-thumb" 
                  :style="{ left: (isMuted ? 0 : volume * 100) + '%' }"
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

    <!-- 弹幕输入区域 -->
    <div class="danmaku-input-area" v-if="danmakuVisible">
      <el-input
        v-model="danmakuText"
        placeholder="发一条弹幕吧..."
        clearable
        @keyup.enter="sendDanmaku"
      >
        <template #prepend>
          <el-dropdown trigger="click" @command="handlePositionChange">
            <span class="danmaku-position-selector">
              {{ positionLabels[danmakuPosition] }}
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="scroll">滚动</el-dropdown-item>
                <el-dropdown-item command="top">顶部</el-dropdown-item>
                <el-dropdown-item command="bottom">底部</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <template #append>
          <el-color-picker
            v-model="danmakuColor"
            size="small"
            :predefine="predefineColors"
            show-alpha
            popper-class="danmaku-color-picker"
          />
          <el-button @click="sendDanmaku" type="primary">发送</el-button>
        </template>
      </el-input>
    </div>

    <!-- 弹幕设置对话框 -->
    <el-dialog
      v-model="danmakuSettingsVisible"
      title="弹幕设置"
      width="400px"
    >
      <div class="danmaku-settings">
        <div class="setting-item">
          <span>弹幕不透明度</span>
          <el-slider v-model="danmakuOpacity" :min="20" :max="100" :step="10" show-stops @change="updateDanmakuConfig" />
        </div>
        <div class="setting-item">
          <span>弹幕速度</span>
          <el-radio-group v-model="danmakuSpeed" @change="updateDanmakuConfig">
            <el-radio-button label="slow">慢</el-radio-button>
            <el-radio-button label="normal">中</el-radio-button>
            <el-radio-button label="fast">快</el-radio-button>
          </el-radio-group>
        </div>
        <div class="setting-item">
          <span>字体大小</span>
          <el-radio-group v-model="danmakuFontSize" @change="updateDanmakuConfig">
            <el-radio-button label="small">小</el-radio-button>
            <el-radio-button label="medium">中</el-radio-button>
            <el-radio-button label="large">大</el-radio-button>
          </el-radio-group>
        </div>
        <div class="setting-item">
          <el-checkbox v-model="danmakuBold" @change="updateDanmakuConfig">粗体</el-checkbox>
        </div>
        <div class="setting-item">
          <el-button type="danger" @click="clearAllDanmakus">清空弹幕</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted, onUnmounted } from 'vue';
import Vue3Danmaku from 'vue3-danmaku';
import { ElMessage } from 'element-plus';
import { 
  VideoPlay, 
  VideoPause, 
  FullScreen, 
  ArrowDown,
  Mute,
  VolumeUp
} from '@element-plus/icons-vue';

export default defineComponent({
  name: 'BiliStylePlayer',
  components: {
    Vue3Danmaku,
    VideoPlay,
    VideoPause,
    FullScreen,
    ArrowDown,
    Mute,
    VolumeUp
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
    historicalDanmus: {
      type: Array,
      default: () => []
    }
  },
  emits: ['danmaku-sent'],
  setup(props, { emit }) {
    // 视频播放器相关
    const videoEl = ref(null);
    const videoContainer = ref(null);
    const isPlaying = ref(false);
    const currentTime = ref(0);
    const duration = ref(0);
    const showControls = ref(true);
    const controlsTimer = ref(null);
    const volume = ref(1);
    const isMuted = ref(false);

    // 弹幕相关
    const danmakuRef = ref(null);
    const danmus = ref(props.historicalDanmus || []);
    const danmakuVisible = ref(true);
    const danmakuText = ref('');
    const danmakuColor = ref('#FFFFFF');
    const danmakuPosition = ref('scroll'); // scroll, top, bottom
    const danmakuOpacity = ref(80);
    const danmakuSpeed = ref('normal');
    const danmakuFontSize = ref('medium');
    const danmakuBold = ref(false);
    const danmakuSettingsVisible = ref(false);

    // 颜色预设
    const predefineColors = [
      '#FFFFFF',
      '#FF0000',
      '#00FF00',
      '#0000FF',
      '#FFFF00',
      '#00FFFF',
      '#FF00FF',
      '#FFA500',
      '#FFC0CB',
      '#800080',
    ];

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
      slow: 15, // 秒
      normal: 10,
      fast: 5
    };

    // 弹幕配置
    const danmakuConfig = computed(() => ({
      opacity: danmakuOpacity.value / 100,
      fontSize: fontSizeMap[danmakuFontSize.value],
      speed: speedMap[danmakuSpeed.value],
      fontWeight: danmakuBold.value ? 'bold' : 'normal',
      rowGap: 5,
      playground: {
        // 可播放区域，相对于播放器的尺寸
        width: '100%',
        height: '80%'
      },
      area: {
        // 弹幕显示区域密度
        percentage: 80
      },
      mouseControl: true // 鼠标经过暂停
    }));

    // 监听视频时间更新
    const handleTimeUpdate = () => {
      if (!videoEl.value) return;
      currentTime.value = videoEl.value.currentTime;
      duration.value = videoEl.value.duration;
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
    
    // 设置音量
    const setVolume = (newVolume) => {
      if (!videoEl.value) return;
      
      // 确保音量是有效值（0-1之间）
      const safeVolume = isNaN(newVolume) ? 0 : Math.max(0, Math.min(newVolume, 1));
      
      // 设置音量
      volume.value = safeVolume;
      
      try {
        videoEl.value.volume = safeVolume;
      } catch (err) {
        console.error('设置音量时出错:', err);
        // 出错时尝试设置默认音量
        try {
          videoEl.value.volume = 0.5;
          volume.value = 0.5;
        } catch (e) {
          console.error('设置默认音量也失败:', e);
        }
      }
      
      // 如果设置了音量，处理静音状态
      if (safeVolume > 0) {
        isMuted.value = false;
        try {
          videoEl.value.muted = false;
        } catch (err) {
          console.error('取消静音时出错:', err);
        }
      } else {
        isMuted.value = true;
        try {
          videoEl.value.muted = true;
        } catch (err) {
          console.error('设置静音时出错:', err);
        }
      }
    };

    // 音量滑块点击
    const handleVolumeClick = (e) => {
      if (!videoEl.value) return;
      
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const percent = offsetX / rect.width;
      
      // 确保音量是有效值（0-1之间）
      const safeVolume = isNaN(percent) ? 0 : Math.max(0, Math.min(percent, 1));
      
      setVolume(safeVolume);
    };

    // 弹幕开关
    const toggleDanmaku = () => {
      if (danmakuRef.value) {
        if (danmakuVisible.value) {
          // 显示弹幕 - 这里不调用showDanmaku，因为vue3-danmaku没有这个方法
          // 而是通过v-if在模板中控制
        } else {
          // 隐藏弹幕，清空屏幕
          try {
            // 使用内部方法清空弹幕
            danmakuRef.value.$el.innerHTML = '';
          } catch (err) {
            console.error('清空弹幕失败:', err);
          }
        }
      }
    };

    // 更新弹幕配置
    const updateDanmakuConfig = () => {
      // vue3-danmaku没有直接的updateConfig方法
      // 通过重新设置computed属性danmakuConfig自动更新
      console.log('更新弹幕配置:', danmakuConfig.value);
    };

    // 发送弹幕
    const sendDanmaku = () => {
      if (!danmakuText.value.trim() || !danmakuVisible.value) return;
      
      // 创建弹幕对象
      const danmu = {
        text: danmakuText.value,
        color: danmakuColor.value,
        type: danmakuPosition.value, // scroll, top, bottom
        time: currentTime.value, // 当前视频时间点
        fontSize: fontSizeMap[danmakuFontSize.value],
        fontWeight: danmakuBold.value ? 'bold' : 'normal'
      };
      
      // 添加到弹幕列表
      danmus.value.push(danmu);
      
      // 触发事件
      emit('danmaku-sent', danmu);
      
      // 清空输入
      danmakuText.value = '';
      
      ElMessage.success('弹幕发送成功');
    };

    // 打开弹幕设置面板
    const openDanmakuSettings = () => {
      danmakuSettingsVisible.value = true;
    };

    // 处理弹幕位置选择
    const handlePositionChange = (position) => {
      danmakuPosition.value = position;
    };

    // 清空所有弹幕
    const clearAllDanmakus = () => {
      if (danmakuRef.value) {
        try {
          // 清空弹幕列表
          danmus.value = [];
          // 清空屏幕
          danmakuRef.value.$el.innerHTML = '';
        } catch (err) {
          console.error('清空弹幕失败:', err);
        }
      }
      ElMessage.success('弹幕已清空');
    };

    // 处理弹幕点击
    const handleDanmuClick = (danmu) => {
      ElMessage.info(`点击了弹幕: ${danmu.text}`);
    };

    // 视频播放处理
    const handlePlay = () => {
      isPlaying.value = true;
      
      // vue3-danmaku没有直接的play方法，通过视频状态控制
      // 如果需要，可以使用自定义逻辑
    };

    // 视频暂停处理
    const handlePause = () => {
      isPlaying.value = false;
      
      // vue3-danmaku没有直接的pause方法，通过视频状态控制
      // 如果需要，可以使用自定义逻辑
    };

    // 视频结束处理
    const handleEnded = () => {
      isPlaying.value = false;
      
      // 如果有弹幕组件，清空弹幕
      if (danmakuRef.value) {
        danmakuRef.value.clearScreen();
      }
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

    // 组件挂载后初始化
    onMounted(() => {
      if (videoContainer.value) {
        videoContainer.value.addEventListener('mouseenter', handleMouseEnter);
        videoContainer.value.addEventListener('mouseleave', handleMouseLeave);
      }

      // 初始化视频
      if (videoEl.value) {
        // 初始化音量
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
    });

    // 组件卸载前清理
    onUnmounted(() => {
      console.log('BiliStylePlayer组件卸载，清理资源');
      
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
      
      clearTimeout(controlsTimer.value);
    });

    return {
      videoEl,
      videoContainer,
      isPlaying,
      currentTime,
      duration,
      showControls,
      danmakuRef,
      danmus,
      danmakuVisible,
      danmakuText,
      danmakuColor,
      danmakuPosition,
      danmakuOpacity,
      danmakuSpeed,
      danmakuFontSize,
      danmakuBold,
      danmakuSettingsVisible,
      danmakuConfig,
      predefineColors,
      positionLabels,
      handleTimeUpdate,
      togglePlay,
      toggleFullscreen,
      toggleDanmaku,
      updateDanmakuConfig,
      sendDanmaku,
      openDanmakuSettings,
      handlePositionChange,
      clearAllDanmakus,
      handleDanmuClick,
      handlePlay,
      handlePause,
      handleEnded,
      toggleMute,
      setVolume,
      handleVolumeClick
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

.danmaku-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
}

.custom-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 40px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 10px;
  box-sizing: border-box;
  transition: opacity 0.3s;
  z-index: 3;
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
  font-size: 24px;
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
  color: #00a1d6; /* B站蓝色 */
}

.volume-control {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-right: 5px;
}

.volume-btn {
  color: #fff;
}

.volume-btn:hover {
  color: #00a1d6;
}

/* 添加音量滑块部分，让其在BiliStylePlayer中始终可见 */
.volume-slider-container {
  width: 60px;
  height: 30px;
  display: flex;
  align-items: center;
  overflow: hidden;
  transition: width 0.3s, opacity 0.3s;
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
  margin-right: 10px;
}

.danmaku-input-area {
  padding: 10px;
  background-color: var(--el-bg-color);
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}

.danmaku-position-selector {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
}

.danmaku-settings {
  padding: 20px 10px;
}

.setting-item {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 深色模式适配 */
:deep(html.dark) .danmaku-input-area {
  background-color: var(--el-bg-color-overlay);
}

:deep(html.dark) .danmaku-layer {
  color: #fff;
}

/* 控制显示相关动画 */
.custom-controls-enter-active,
.custom-controls-leave-active {
  transition: opacity 0.3s ease;
}

.custom-controls-enter-from,
.custom-controls-leave-to {
  opacity: 0;
}
</style> 