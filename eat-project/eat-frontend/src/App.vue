<template>
  <div class="app-container">
    <AppHeader />
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <AppFooter />

    <!-- 全局加载指示器 -->
    <div class="global-loading" v-if="isLoading">
      <div class="loading-spinner"></div>
      <span>加载中...</span>
    </div>

    <!-- 全局登录状态提示组件 -->
    <LoginStatusPrompt
      v-model:show="showLoginPrompt"
      :type="loginPromptType"
      :redirect-path="loginRedirectPath"
      @confirm="handleLoginPromptConfirm"
      @cancel="handleLoginPromptCancel"
    />

    <!-- 会话处理组件 -->
    <SessionHandler />
  </div>
</template>

<script>
import { defineComponent, onMounted, onUnmounted, ref, provide, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from './stores/user';
import { useThemeStore } from './stores/theme';
import AppHeader from './components/layout/AppHeader.vue';
import AppFooter from './components/layout/AppFooter.vue';
import LoginStatusPrompt from './components/common/LoginStatusPrompt.vue';
import SessionHandler from './components/common/SessionHandler.vue';
import api from './utils/axios';
import { applyThemeSettings } from './utils/themeUtils';

export default defineComponent({
  name: 'App',
  components: {
    AppHeader,
    AppFooter,
    LoginStatusPrompt,
    SessionHandler
  },
  setup() {
    const router = useRouter();
    const userStore = useUserStore();
    const themeStore = useThemeStore();
    const isLoading = ref(false);

    // 登录状态提示相关
    const showLoginPrompt = ref(false);
    const loginPromptType = ref('expired');
    const loginRedirectPath = ref('');

    // token刷新定时器
    let tokenRefreshInterval = null;

    // 启动token定时刷新
    const startTokenRefresh = () => {
      // 清除现有的定时器
      if (tokenRefreshInterval) {
        clearInterval(tokenRefreshInterval);
      }

      // 设置定时刷新，每15分钟刷新一次token
      // 服务器token通常设置为30分钟或更长，设置为一半时间来刷新
      const refreshIntervalMs = 15 * 60 * 1000; // 15分钟

      console.log('启动token自动刷新，间隔:', refreshIntervalMs / 60000, '分钟');

      tokenRefreshInterval = setInterval(async () => {
        if (userStore.token) {
          try {
            console.log('执行定时token刷新...');
            const refreshed = await userStore.refreshToken();
            if (refreshed) {
              console.log('token定时刷新成功');
            } else {
              console.warn('token定时刷新失败，但不中断用户体验');
              // 这里不显示错误消息，因为这是静默刷新
              // 如果刷新失败，让用户在下次需要时再提示登录
            }
          } catch (error) {
            console.error('token定时刷新出错:', error);
          }
        } else {
          // 如果没有token，则停止定时刷新
          clearInterval(tokenRefreshInterval);
          tokenRefreshInterval = null;
          console.log('没有有效token，已停止定时刷新');
        }
      }, refreshIntervalMs);
    };

    // 提供全局加载状态控制
    provide('setLoading', (value) => {
      isLoading.value = value;
    });

    // 提供全局登录状态提示控制
    provide('showLoginPrompt', (type = 'expired', redirectPath = '') => {
      loginPromptType.value = type;
      loginRedirectPath.value = redirectPath || router.currentRoute.value.fullPath;
      showLoginPrompt.value = true;
      return new Promise((resolve) => {
        // 保存当前的resolve函数，以便在用户确认或取消时调用
        loginPromptResolve = resolve;
      });
    });

    // 用于存储Promise的resolve函数
    let loginPromptResolve = null;

    // 处理登录提示确认
    const handleLoginPromptConfirm = () => {
      if (loginPromptResolve) {
        loginPromptResolve(true);
        loginPromptResolve = null;
      }
    };

    // 处理登录提示取消
    const handleLoginPromptCancel = () => {
      if (loginPromptResolve) {
        loginPromptResolve(false);
        loginPromptResolve = null;
      }
    };

    // 监听token变化，自动刷新用户信息并设置定时刷新
    watch(() => userStore.token, async (newToken) => {
      if (newToken) {
        try {
          console.log('检测到token变化，自动刷新用户信息');
          await userStore.fetchUserProfile();

          // 启动token定时刷新
          startTokenRefresh();
        } catch (error) {
          console.error('自动刷新用户信息失败:', error);
        }
      } else {
        // token被清除，停止定时刷新
        if (tokenRefreshInterval) {
          clearInterval(tokenRefreshInterval);
          tokenRefreshInterval = null;
          console.log('token已清除，停止定时刷新');
        }
      }
    });

    onMounted(async () => {
      // 初始化主题
      themeStore.initTheme();

      // 获取并应用主题设置
      const applyStoredThemeSettings = async () => {
        try {
          const response = await api.get('/admin/settings');
          const settings = response.data.settings;

          // 应用主题设置
          if (settings) {
            const themeSettings = {
              themeColor: settings.themeColor,
              fontSize: settings.fontSize,
              customCss: settings.customCss
            };

            applyThemeSettings(themeSettings);

            // 设置默认主题
            if (settings.defaultTheme && !localStorage.getItem('theme')) {
              themeStore.setTheme(settings.defaultTheme);
            }
          }
        } catch (error) {
          console.error('获取主题设置失败:', error);
        }
      };

      // 应用存储的主题设置
      applyStoredThemeSettings();

      // 使用checkAndRestoreSession方法恢复用户会话
      if (userStore.token) {
        try {
          isLoading.value = true;
          console.log('应用启动，尝试恢复用户会话...');

          // 延长加载时间，等待网络请求完成
          await new Promise(resolve => setTimeout(resolve, 500));

          // 检查token是否有效
          if (!userStore.isValidToken()) {
            console.warn('token格式无效或已过期，清除无效token');
            userStore.logout();
            isLoading.value = false;
            return;
          }

          // 检查token的过期时间
          const tokenExpireTime = userStore.tokenExpireTime || parseInt(localStorage.getItem('tokenExpireTime'));
          const now = Date.now();

          if (tokenExpireTime) {
            // 计算剩余时间（分钟）
            const remainingTime = tokenExpireTime - now;
            const remainingMinutes = Math.floor(remainingTime / (60 * 1000));

            console.log(`Token剩余有效时间: ${remainingMinutes}分钟`);

            // 如果剩余时间不足15分钟，立即刷新token
            if (remainingMinutes < 15) {
              console.log('Token即将过期，立即刷新');
              await userStore.refreshToken({
                maxRetries: 2,
                timeout: 10000,
                silent: true
              });
            }
          }

          // 添加延迟，确保页面已完全加载
          await new Promise(resolve => setTimeout(resolve, 100));

          // 尝试恢复会话
          const sessionRestored = await userStore.checkAndRestoreSession();

          if (sessionRestored) {
            console.log('用户会话恢复成功');
            // 启动token定时刷新
            startTokenRefresh();

            // 确保用户角色信息正确存储
            if (userStore.user && userStore.user.role) {
              localStorage.setItem('userRole', userStore.user.role);
            }
          } else {
            console.log('用户会话恢复失败，尝试重新获取用户信息');

            // 如果会话恢复失败但token仍有效，再次尝试刷新token
            if (userStore.isValidToken()) {
              const refreshed = await userStore.refreshToken({
                maxRetries: 1,
                timeout: 8000,
                silent: true
              });

              if (refreshed) {
                console.log('Token重新刷新成功，尝试再次获取用户信息');

                // 再次尝试获取用户资料
                const user = await userStore.fetchUserProfile({
                  forceRefresh: true,
                  maxRetries: 1,
                  silent: true
                });

                if (user) {
                  console.log('延迟获取用户资料成功，启动token刷新');
                  startTokenRefresh();
                } else {
                  console.warn('延迟获取用户资料失败，但不中断用户体验');
                }
              } else {
                console.warn('Token重新刷新失败，但不中断用户体验');
              }
            } else {
              console.warn('Token已无效，清除会话信息');
              userStore.logout();
            }
          }
        } catch (error) {
          console.error('恢复用户会话失败:', error);
          // 不主动提示错误，让用户在需要时再提示登录
        } finally {
          isLoading.value = false;
        }
      } else {
        console.log('没有找到token，跳过会话恢复');
      }
    });

    // 组件卸载时清除定时器
    onUnmounted(() => {
      if (tokenRefreshInterval) {
        clearInterval(tokenRefreshInterval);
        tokenRefreshInterval = null;
        console.log('应用卸载，清除token刷新定时器');
      }
    });

    return {
      isLoading,
      themeStore,
      showLoginPrompt,
      loginPromptType,
      loginRedirectPath,
      handleLoginPromptConfirm,
      handleLoginPromptCancel
    };
  }
});
</script>

<style lang="scss">
@import './styles/global.scss';
@import './styles/mixins.scss';
@import './styles/themes.scss';

.app-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  transition: var(--transition-theme);
}

.main-content {
  flex: 1;
  padding: $spacing-lg;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;

  @include respond-to(md) {
    padding: $spacing-md;
  }

  @include respond-to(sm) {
    padding: $spacing-sm;
  }
}

// 全局加载指示器
.global-loading {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--color-bg-primary);
  opacity: 0.8;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: $z-index-modal;
  animation: fadeIn 0.3s ease;

  .loading-spinner {
    width: 40px;
    height: 40px;
    border-width: 3px;
    margin-bottom: $spacing-md;
    border-top-color: $primary-color;
    border-color: rgba($primary-color, 0.2);
  }

  span {
    color: $primary-color;
    font-size: $font-size-md;
    font-weight: 500;
  }
}

// 自定义Element Plus主题
:root {
  --el-color-primary: #{$primary-color};
  --el-color-primary-light-3: #{$primary-light};
  --el-color-primary-dark-2: #{$primary-dark};
  --el-border-radius-base: #{$radius-md};
  --el-border-radius-small: #{$radius-sm};
  --el-border-radius-round: #{$radius-full};
  --el-transition-duration: 0.3s;
  --el-transition-function: ease;
}

// 深色模式下的Element Plus主题
[data-theme="dark"] {
  --el-bg-color: var(--color-bg-primary);
  --el-bg-color-overlay: var(--color-card-bg);
  --el-text-color-primary: var(--color-text-primary);
  --el-text-color-regular: var(--color-text-secondary);
  --el-text-color-secondary: var(--color-text-tertiary);
  --el-border-color: var(--color-border);
  --el-border-color-light: var(--color-border-light);
  --el-fill-color-blank: var(--color-bg-primary);
  --el-fill-color: var(--color-bg-secondary);
  --el-fill-color-light: var(--color-bg-tertiary);
  --el-mask-color: rgba(0, 0, 0, 0.7);
  --el-box-shadow: 0 2px 12px 0 var(--color-shadow);
  --el-box-shadow-light: 0 2px 8px 0 var(--color-shadow);
}

.el-button {
  &.el-button--primary {
    background: $primary-gradient;
    border: none;

    &:hover, &:focus {
      background: linear-gradient(135deg, lighten($primary-color, 3%) 0%, lighten($primary-light, 3%) 100%);
    }
  }
}

.el-input__inner:focus {
  border-color: $primary-color;
}

.el-checkbox__input.is-checked .el-checkbox__inner {
  background-color: $primary-color;
  border-color: $primary-color;
}

.el-radio__input.is-checked .el-radio__inner {
  background-color: $primary-color;
  border-color: $primary-color;
}

.el-slider__bar {
  background-color: $primary-color;
}

.el-slider__button {
  border-color: $primary-color;
}
</style>