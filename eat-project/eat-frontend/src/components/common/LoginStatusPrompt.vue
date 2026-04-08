<template>
  <div>
    <!-- 登录状态提示组件 -->
    <el-dialog
      v-model="dialogVisible"
      title="登录状态提示"
      width="400px"
      :close-on-click-modal="false"
      :show-close="false"
      class="login-status-dialog"
    >
      <div class="login-status-content">
        <div class="status-icon">
          <el-icon :size="48" class="warning-icon"><WarningFilled /></el-icon>
        </div>

        <div class="status-message">
          <h3>{{ title }}</h3>
          <p>{{ message }}</p>
        </div>

        <div class="status-actions">
          <el-button type="primary" @click="handleConfirm">{{ confirmText }}</el-button>
          <el-button @click="handleCancel">{{ cancelText }}</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../../stores/user';
import { WarningFilled } from '@element-plus/icons-vue';

export default defineComponent({
  name: 'LoginStatusPrompt',
  components: {
    WarningFilled
  },
  props: {
    show: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      default: 'expired', // 'expired', 'required', 'error'
      validator: (value) => ['expired', 'required', 'error'].includes(value)
    },
    redirectPath: {
      type: String,
      default: ''
    },
    customTitle: {
      type: String,
      default: ''
    },
    customMessage: {
      type: String,
      default: ''
    },
    customConfirmText: {
      type: String,
      default: ''
    },
    customCancelText: {
      type: String,
      default: ''
    }
  },
  emits: ['confirm', 'cancel', 'update:show'],
  setup(props, { emit }) {
    const router = useRouter();
    const userStore = useUserStore();

    // 计算属性：对话框可见性
    const dialogVisible = computed({
      get: () => props.show,
      set: (value) => emit('update:show', value)
    });

    // 计算属性：标题
    const title = computed(() => {
      if (props.customTitle) return props.customTitle;

      switch (props.type) {
        case 'expired':
          return '登录状态已失效';
        case 'required':
          return '需要登录';
        case 'error':
          return '登录状态验证错误';
        default:
          return '登录状态提示';
      }
    });

    // 计算属性：消息内容
    const message = computed(() => {
      if (props.customMessage) return props.customMessage;

      switch (props.type) {
        case 'expired':
          return '您的登录状态可能已失效，需要重新登录才能继续操作。';
        case 'required':
          return '此操作需要登录后才能执行，请先登录。';
        case 'error':
          return '验证登录状态时发生错误，请重新登录后再试。';
        default:
          return '请重新登录后再继续操作。';
      }
    });

    // 计算属性：确认按钮文本
    const confirmText = computed(() => {
      return props.customConfirmText || '立即登录';
    });

    // 计算属性：取消按钮文本
    const cancelText = computed(() => {
      return props.customCancelText || '稍后再说';
    });

    // 处理确认按钮点击
    const handleConfirm = () => {
      // 清除登录状态
      userStore.logout();

      // 发送确认事件
      emit('confirm');

      // 关闭对话框
      dialogVisible.value = false;

      // 跳转到登录页面
      const redirectPath = props.redirectPath || router.currentRoute.value.fullPath;
      router.push({
        name: 'Login',
        query: {
          redirect: redirectPath,
          message: props.type === 'expired' ? 'session_expired' : 'login_required'
        }
      });
    };

    // 处理取消按钮点击
    const handleCancel = () => {
      // 发送取消事件
      emit('cancel');

      // 关闭对话框
      dialogVisible.value = false;
    };

    return {
      dialogVisible,
      title,
      message,
      confirmText,
      cancelText,
      handleConfirm,
      handleCancel
    };
  }
});
</script>

<style scoped>
.login-status-dialog :deep(.el-dialog__header) {
  padding: 15px 20px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  margin-right: 0;
}

.login-status-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
}

.status-icon {
  margin-bottom: 15px;
}

.warning-icon {
  color: var(--el-color-warning);
}

.status-message {
  text-align: center;
  margin-bottom: 20px;
}

.status-message h3 {
  font-size: 18px;
  margin-bottom: 10px;
  color: var(--el-text-color-primary);
}

.status-message p {
  font-size: 14px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}

.status-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
}
</style>
