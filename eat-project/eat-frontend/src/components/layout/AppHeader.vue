<template>
  <header class="app-header">
    <div class="header-container">
      <div class="logo">
        <router-link to="/">
          <div class="logo-icon">
            <span class="logo-text">吃</span>
          </div>
          <div class="logo-content">
            <h1>吃啥好呢</h1>
            <p class="slogan">让灵感喂饱你</p>
          </div>
        </router-link>
      </div>

      <!-- 移动端汉堡菜单按钮 -->
      <div class="mobile-menu-toggle" @click="toggleMobileMenu">
        <div class="hamburger" :class="{ 'is-active': mobileMenuOpen }">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>

      <!-- 导航菜单 - 在移动端会被隐藏并通过汉堡菜单显示 -->
      <nav class="main-nav" :class="{ 'mobile-open': mobileMenuOpen }">
        <router-link to="/" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">🏠</span>
          <span class="nav-text">推荐</span>
        </router-link>
        <router-link to="/search" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">🔍</span>
          <span class="nav-text">搜索</span>
        </router-link>
        <router-link to="/community" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">👥</span>
          <span class="nav-text">社区</span>
        </router-link>
        <router-link to="/personal" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">👤</span>
          <span class="nav-text">个人中心</span>
        </router-link>
        <router-link to="/update-log" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">📝</span>
          <span class="nav-text">更新日志</span>
        </router-link>
        <router-link to="/contact" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">📞</span>
          <span class="nav-text">联系我们</span>
        </router-link>
        <router-link to="/feedback" class="nav-item" @click="closeMobileMenu">
          <span class="nav-icon">💬</span>
          <span class="nav-text">产品反馈</span>
        </router-link>
      </nav>

      <div class="user-actions">
        <ThemeToggle class="theme-toggle-wrapper" />

        <template v-if="isAuthenticated">
          <el-dropdown @command="handleUserCommand" trigger="click">
            <div class="user-avatar" tabindex="0" role="button" aria-haspopup="true" aria-expanded="false" v-loading="isLoading" element-loading-text="刷新中...">
              <img 
                v-if="userStore.user?.avatar" 
                :src="getAvatarUrl(userStore.user.avatar)" 
                alt="用户头像"
                class="avatar-image"
              />
              <span v-else>{{ userStore.user?.username?.charAt(0).toUpperCase() || '?' }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile" class="dropdown-item">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">👤</span>
                    <span>个人中心</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="settings" class="dropdown-item">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">⚙️</span>
                    <span>账号设置</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="favorites" class="dropdown-item">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">⭐</span>
                    <span>我的收藏</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="refresh" v-if="userStore.error" class="dropdown-item">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">🔄</span>
                    <span>刷新个人信息</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item command="admin" class="dropdown-item" v-if="userStore.user?.role === 'admin'">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">🔧</span>
                    <span>管理后台</span>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item divided command="logout" class="dropdown-item">
                  <div class="dropdown-item-content">
                    <span class="dropdown-icon">🚪</span>
                    <span>退出登录</span>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <template v-else>
          <router-link to="/login" class="login-btn">登录</router-link>
          <router-link to="/register" class="register-btn">注册</router-link>
        </template>
      </div>
    </div>

    <!-- 移动菜单背景遮罩 -->
    <div
      v-if="mobileMenuOpen"
      class="mobile-menu-overlay"
      @click="closeMobileMenu"
    ></div>
  </header>
</template>

<script>
import { defineComponent, computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../../stores/user';
import { useThemeStore } from '../../stores/theme';
import { ElMessage } from 'element-plus';
import { API_URL } from '../../config';
import ThemeToggle from './ThemeToggle.vue';

export default defineComponent({
  name: 'AppHeader',
  components: {
    ThemeToggle
  },
  setup() {
    const userStore = useUserStore();
    const themeStore = useThemeStore();
    const router = useRouter();

    // 添加loading状态
    const isLoading = ref(false);

    // 移动菜单状态
    const mobileMenuOpen = ref(false);

    // 监听路由变化，关闭移动菜单
    const routeListener = () => {
      closeMobileMenu();
    };

    // 监听窗口大小变化，在大屏幕下自动关闭移动菜单
    const resizeListener = () => {
      if (window.innerWidth > 768 && mobileMenuOpen.value) {
        mobileMenuOpen.value = false;
        enableBodyScroll();
      }
    };

    // 切换移动菜单状态
    const toggleMobileMenu = () => {
      mobileMenuOpen.value = !mobileMenuOpen.value;
      if (mobileMenuOpen.value) {
        disableBodyScroll();
      } else {
        enableBodyScroll();
      }
    };

    // 关闭移动菜单
    const closeMobileMenu = () => {
      if (mobileMenuOpen.value) {
        mobileMenuOpen.value = false;
        enableBodyScroll();
      }
    };

    // 禁用和启用body滚动（防止菜单打开时页面滚动）
    const disableBodyScroll = () => {
      document.body.style.overflow = 'hidden';
    };

    const enableBodyScroll = () => {
      document.body.style.overflow = '';
    };

    const isAuthenticated = computed(() => userStore.isAuthenticated);
    const username = computed(() => userStore.user?.username || '用户');

    // 获取头像URL
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) return '';

      // 如果是完整URL，直接返回
      if (avatarPath.startsWith('http')) {
        return avatarPath;
      }

      // 构建基础URL（去掉API路径部分）
      const baseUrl = API_URL.replace('/api', '');

      // 返回完整的头像URL
      return `${baseUrl}/${avatarPath}`;
    };

    // 刷新用户信息
    const refreshUserInfo = async () => {
      try {
        isLoading.value = true;
        await userStore.manualRefreshProfile();
        ElMessage.success('个人信息已刷新');
      } catch (error) {
        console.error('刷新个人信息失败:', error);
        ElMessage.error(error.message || '刷新个人信息失败，请稍后再试');
      } finally {
        isLoading.value = false;
      }
    };

    // 用户下拉菜单命令处理
    const handleUserCommand = (command) => {
      console.log('处理用户命令:', command);

      try {
        if (command === 'logout') {
          console.log('执行登出操作');
          userStore.logout();
          router.push('/');
          ElMessage.success('已成功退出登录');
        } else if (command === 'profile') {
          console.log('跳转到个人中心');
          // 使用 router.push 的回调确保导航完成
          router.push('/personal').catch(err => {
            console.error('导航到个人中心失败:', err);
            // 如果是重复导航错误，可以忽略
            if (err.name !== 'NavigationDuplicated') {
              ElMessage.error('导航失败，请重试');
            }
          });
        } else if (command === 'settings') {
          console.log('跳转到账号设置（个人中心）');
          router.push({
            path: '/personal',
            query: { tab: 'profile' }
          }).catch(err => {
            console.error('导航到账号设置失败:', err);
            if (err.name !== 'NavigationDuplicated') {
              ElMessage.error('导航失败，请重试');
            }
          });
        } else if (command === 'favorites') {
          console.log('跳转到我的收藏（个人中心）');
          router.push({
            path: '/personal',
            query: { tab: 'favorites' }
          }).catch(err => {
            console.error('导航到我的收藏失败:', err);
            if (err.name !== 'NavigationDuplicated') {
              ElMessage.error('导航失败，请重试');
            }
          });
        } else if (command === 'refresh') {
          console.log('刷新个人信息');
          refreshUserInfo();
        } else if (command === 'admin') {
          console.log('跳转到管理后台');
          router.push('/admin').catch(err => {
            console.error('导航到管理后台失败:', err);
            if (err.name !== 'NavigationDuplicated') {
              ElMessage.error('导航失败，请重试');
            }
          });
        } else {
          console.warn('未知的命令:', command);
        }
      } catch (error) {
        console.error('处理用户命令时出错:', error);
        ElMessage.error('操作失败，请重试');
      }
    };

    // 添加和移除事件监听器
    onMounted(() => {
      router.afterEach(routeListener);
      window.addEventListener('resize', resizeListener);
    });

    onBeforeUnmount(() => {
      window.removeEventListener('resize', resizeListener);
    });

    return {
      isAuthenticated,
      username,
      handleUserCommand,
      getAvatarUrl,
      userStore,
      themeStore,
      mobileMenuOpen,
      toggleMobileMenu,
      closeMobileMenu,
      isLoading
    };
  }
});
</script>

<style scoped>
.app-header {
  background-color: var(--color-bg-primary);
  box-shadow: 0 4px 12px var(--color-shadow);
  position: sticky;
  top: 0;
  z-index: 100;
  transition: var(--transition-theme);
}

.header-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px 20px;
  background: var(--color-bg-secondary);
  border-radius: 0 0 12px 12px;
  transition: var(--transition-theme);
}

.logo a {
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 8px rgba(255, 107, 107, 0.3);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.logo a:hover .logo-icon {
  transform: translateY(-2px) rotate(5deg);
  box-shadow: 0 6px 12px rgba(255, 107, 107, 0.4);
}

.logo-text {
  color: white;
  font-size: 24px;
  font-weight: bold;
}

.logo-content {
  display: flex;
  flex-direction: column;
}

.logo h1 {
  font-size: 20px;
  font-weight: bold;
  margin: 0;
  color: var(--color-text-primary);
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.slogan {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 2px;
  transition: var(--transition-theme);
}

.main-nav {
  display: flex;
  gap: 24px;
}

.nav-item {
  text-decoration: none;
  color: var(--color-text-secondary);
  font-size: 15px;
  padding: 8px 0;
  position: relative;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-icon {
  font-size: 16px;
  opacity: 0.8;
  transition: transform 0.3s ease;
}

.nav-item:hover,
.nav-item.router-link-active {
  color: #ff6b6b;
}

.nav-item:hover .nav-icon,
.nav-item.router-link-active .nav-icon {
  transform: scale(1.2);
}

.nav-item::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 2px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  transition: width 0.3s ease;
}

.nav-item:hover::after,
.nav-item.router-link-active::after {
  width: 100%;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 15px;
}

.theme-toggle-wrapper {
  margin-right: 5px;
}

.login-btn,
.register-btn {
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.login-btn {
  color: #ff6b6b;
  border: 1px solid #ff6b6b;
  background-color: transparent;
}

.login-btn:hover {
  background-color: rgba(255, 107, 107, 0.1);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(255, 107, 107, 0.2);
}

.register-btn {
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: white;
  border: none;
  box-shadow: 0 4px 8px rgba(255, 107, 107, 0.3);
}

.register-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(255, 107, 107, 0.4);
}

.user-avatar {
  width: 32px;
  height: 32px;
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

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.username {
  font-weight: 500;
}

.dropdown-icon {
  margin-right: 8px;
  font-size: 16px;
}

.dropdown-item-content {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 5px 0;
}

/* 增强下拉菜单项的可点击区域和视觉反馈 */
:deep(.el-dropdown-menu__item) {
  padding: 8px 16px;
  transition: all 0.2s ease;
}

:deep(.el-dropdown-menu__item:hover) {
  background-color: rgba(255, 107, 107, 0.1);
}

:deep(.el-dropdown-menu__item:active) {
  background-color: rgba(255, 107, 107, 0.2);
}

/* 移动菜单按钮样式 */
.mobile-menu-toggle {
  display: none;
  cursor: pointer;
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  z-index: 101;
}

.hamburger {
  width: 24px;
  height: 20px;
  position: relative;
  transition: all 0.3s ease;
}

.hamburger span {
  display: block;
  position: absolute;
  height: 3px;
  width: 100%;
  background: #ff6b6b;
  border-radius: 3px;
  opacity: 1;
  left: 0;
  transform: rotate(0deg);
  transition: all 0.25s ease-in-out;
}

.hamburger span:nth-child(1) {
  top: 0px;
}

.hamburger span:nth-child(2) {
  top: 8px;
}

.hamburger span:nth-child(3) {
  top: 16px;
}

.hamburger.is-active span:nth-child(1) {
  top: 8px;
  transform: rotate(135deg);
}

.hamburger.is-active span:nth-child(2) {
  opacity: 0;
  left: -60px;
}

.hamburger.is-active span:nth-child(3) {
  top: 8px;
  transform: rotate(-135deg);
}

/* 移动菜单遮罩层 */
.mobile-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 99;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* 隐藏小屏幕上的元素 */
.hide-sm {
  display: inline-block;
}

@media (max-width: 900px) {
  .nav-text {
    display: none;
  }

  .nav-icon {
    font-size: 20px;
  }

  .main-nav {
    gap: 16px;
  }
}

@media (max-width: 768px) {
  .header-container {
    padding: 12px 15px;
  }

  .logo {
    flex: 1;
  }

  /* 显示汉堡菜单按钮 */
  .mobile-menu-toggle {
    display: flex;
  }

  /* 移动菜单样式 */
  .main-nav {
    position: fixed;
    top: 0;
    right: -280px;
    width: 280px;
    height: 100vh;
    background: var(--color-bg-primary);
    flex-direction: column;
    padding: 80px 20px 20px;
    box-shadow: -5px 0 15px var(--color-shadow);
    transition: right 0.3s ease, background-color 0.3s ease;
    z-index: 100;
    gap: 0;
    overflow-y: auto;
  }

  .main-nav.mobile-open {
    right: 0;
  }

  .nav-item {
    padding: 15px 0;
    border-bottom: 1px solid var(--color-border-light);
    width: 100%;
  }

  .nav-text {
    display: inline-block;
  }

  .nav-icon {
    width: 24px;
    text-align: center;
  }

  .user-actions {
    flex: 0 0 auto;
  }

  .login-btn, .register-btn {
    padding: 6px 12px;
    font-size: 13px;
  }

  .hide-sm {
    display: none;
  }
}
</style>