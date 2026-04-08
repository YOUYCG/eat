<template>
  <div class="share-button-container">
    <el-button 
      :type="type" 
      :size="size" 
      @click="handleShare"
      :disabled="!isSupported"
      :class="{'share-button': true, [buttonClass]: buttonClass}"
    >
      <el-icon v-if="icon" class="share-icon">
        <component :is="icon" />
      </el-icon>
      <slot>分享</slot>
    </el-button>
    
    <!-- 分享弹窗（当Web Share API不可用时显示） -->
    <el-dialog
      v-model="dialogVisible"
      :title="title || '分享'"
      width="300px"
      align-center
      :append-to-body="true"
    >
      <div class="share-dialog-content">
        <div class="share-methods">
          <div class="share-method" @click="copyLink">
            <div class="share-method-icon">
              <el-icon><Document /></el-icon>
            </div>
            <span>复制链接</span>
          </div>
          
          <div class="share-method" @click="shareToWeibo">
            <div class="share-method-icon weibo">
              <i class="share-platform-icon">微博</i>
            </div>
            <span>微博</span>
          </div>
          
          <div class="share-method" @click="shareToQQ">
            <div class="share-method-icon qq">
              <i class="share-platform-icon">QQ</i>
            </div>
            <span>QQ</span>
          </div>
        </div>
        
        <div class="qrcode-container" v-if="showQRCode">
          <p class="qrcode-tip">扫描二维码分享</p>
          <div class="qrcode" ref="qrcodeRef"></div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, computed, watch } from 'vue';
import { useShare } from '@vueuse/core';
import { ElMessage } from 'element-plus';
import { Share, Document } from '@element-plus/icons-vue';
import QRCode from 'qrcodejs2';

export default defineComponent({
  name: 'ShareButton',
  components: {
    Share,
    Document
  },
  props: {
    // 分享标题
    title: {
      type: String,
      default: ''
    },
    // 分享文本
    text: {
      type: String,
      default: ''
    },
    // 分享URL，默认为当前页面URL
    url: {
      type: String,
      default: ''
    },
    // 按钮类型
    type: {
      type: String,
      default: 'primary'
    },
    // 按钮大小
    size: {
      type: String,
      default: 'default'
    },
    // 按钮图标
    icon: {
      type: String,
      default: 'Share'
    },
    // 按钮自定义类名
    buttonClass: {
      type: String,
      default: ''
    },
    // 是否显示二维码
    showQRCode: {
      type: Boolean,
      default: true
    }
  },
  emits: ['share-success'],
  setup(props, { emit }) {
    // 使用VueUse的useShare钩子
    const { share, isSupported } = useShare();
    
    // 分享对话框可见性
    const dialogVisible = ref(false);
    
    // 二维码容器引用
    const qrcodeRef = ref(null);
    
    // 计算实际分享URL
    const shareUrl = computed(() => props.url || window.location.href);
    
    // 生成二维码
    const generateQRCode = () => {
      if (!qrcodeRef.value || !props.showQRCode) return;
      
      // 清空容器
      qrcodeRef.value.innerHTML = '';
      
      // 生成二维码
      new QRCode(qrcodeRef.value, {
        text: shareUrl.value,
        width: 128,
        height: 128,
        colorDark: '#000000',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    };
    
    // 处理分享
    const handleShare = async () => {
      if (isSupported.value) {
        try {
          await share({
            title: props.title,
            text: props.text,
            url: shareUrl.value
          });
          
          // 分享成功，发出事件
          emit('share-success', 'native');
        } catch (error) {
          console.error('分享失败:', error);
          // 如果原生分享失败，显示分享对话框
          dialogVisible.value = true;
        }
      } else {
        // 如果不支持原生分享，显示分享对话框
        dialogVisible.value = true;
      }
    };
    
    // 复制链接
    const copyLink = () => {
      navigator.clipboard.writeText(shareUrl.value)
        .then(() => {
          ElMessage.success('链接已复制到剪贴板');
          dialogVisible.value = false;
          emit('share-success', 'copy');
        })
        .catch(err => {
          console.error('复制失败:', err);
          ElMessage.error('复制失败，请手动复制');
        });
    };
    
    // 分享到微博
    const shareToWeibo = () => {
      const weiboUrl = `http://service.weibo.com/share/share.php?url=${encodeURIComponent(shareUrl.value)}&title=${encodeURIComponent(props.title || document.title)}`;
      window.open(weiboUrl, '_blank');
      dialogVisible.value = false;
      emit('share-success', 'weibo');
    };
    
    // 分享到QQ
    const shareToQQ = () => {
      const qqUrl = `http://connect.qq.com/widget/shareqq/index.html?url=${encodeURIComponent(shareUrl.value)}&title=${encodeURIComponent(props.title || document.title)}&summary=${encodeURIComponent(props.text || '')}`;
      window.open(qqUrl, '_blank');
      dialogVisible.value = false;
      emit('share-success', 'qq');
    };
    
    // 监听对话框可见性变化，生成二维码
    watch(dialogVisible, (newVal) => {
      if (newVal && props.showQRCode) {
        // 使用nextTick确保DOM已更新
        setTimeout(generateQRCode, 100);
      }
    });
    
    return {
      isSupported,
      dialogVisible,
      qrcodeRef,
      handleShare,
      copyLink,
      shareToWeibo,
      shareToQQ
    };
  }
});
</script>

<style scoped>
.share-button-container {
  display: inline-block;
}

.share-icon {
  margin-right: 4px;
}

.share-dialog-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.share-methods {
  display: flex;
  justify-content: space-around;
  width: 100%;
  margin-bottom: 20px;
}

.share-method {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.share-method:hover {
  transform: translateY(-3px);
}

.share-method-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background-color: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  font-size: 24px;
}

.share-method-icon.weibo {
  background-color: #e6162d;
  color: white;
}

.share-method-icon.qq {
  background-color: #12b7f5;
  color: white;
}

.share-platform-icon {
  font-size: 12px;
  font-style: normal;
}

.qrcode-container {
  margin-top: 16px;
  text-align: center;
}

.qrcode-tip {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.qrcode {
  display: inline-block;
}
</style>