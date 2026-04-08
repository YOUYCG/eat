<template>
  <div class="session-handler">
    <!-- 会话处理组件 (无UI，纯逻辑处理) -->
  </div>
</template>

<script>
import { defineComponent, onMounted, onBeforeUnmount, inject, ref } from 'vue';
import { useUserStore } from '../../stores/user';
import { useRouter } from 'vue-router';

export default defineComponent({
  name: 'SessionHandler',
  
  setup() {
    const userStore = useUserStore();
    const router = useRouter();
    const showLoginPrompt = inject('showLoginPrompt');
    const isSessionRestored = ref(false);
    
    // 页面可见性变化处理
    let lastActivityTime = Date.now();
    let visibilityCheckInterval = null;
    const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30分钟
    
    // 用户活动监听
    const updateLastActivity = () => {
      lastActivityTime = Date.now();
    };
    
    // 检查会话是否过期
    const checkSessionTimeout = () => {
      const now = Date.now();
      const inactiveTime = now - lastActivityTime;
      
      // 如果用户不活跃时间超过阈值，检查token
      if (inactiveTime > SESSION_TIMEOUT_MS) {
        console.log('用户长时间不活跃，检查token有效性');
        
        // 如果有token，尝试刷新
        if (userStore.token) {
          userStore.refreshToken({
            maxRetries: 2,
            timeout: 8000,
            silent: true
          })
            .then(success => {
              if (!success) {
                console.log('长时间不活跃后token刷新失败，提示用户');
                handleSessionExpiration();
              } else {
                console.log('长时间不活跃后token刷新成功');
                // 刷新成功，重置活动时间
                lastActivityTime = Date.now();
              }
            })
            .catch(() => {
              handleSessionExpiration();
            });
        }
      }
    };
    
    // 强制恢复会话
    const forceRestoreSession = async () => {
      if (isSessionRestored.value) return true;
      
      try {
        // 检查localStorage中是否有token
        const token = localStorage.getItem('token');
        if (!token) {
          console.log('SessionHandler: 无token可恢复');
          return false;
        }
        
        // 确保store中有token
        if (!userStore.token) {
          userStore.token = token;
          userStore.tokenExpireTime = parseInt(localStorage.getItem('tokenExpireTime'));
        }
        
        // 检查token有效性
        if (!userStore.isValidToken()) {
          console.log('SessionHandler: token无效，清理会话');
          userStore.logout();
          return false;
        }
        
        console.log('SessionHandler: 尝试恢复会话...');
        
        // 尝试刷新token
        const refreshed = await userStore.refreshToken({
          maxRetries: 2,
          timeout: 8000,
          silent: true
        });
        
        if (refreshed) {
          console.log('SessionHandler: token刷新成功');
        }
        
        // 获取用户信息
        const user = await userStore.fetchUserProfile({
          forceRefresh: true,
          maxRetries: 2,
          silent: true
        });
        
        if (user) {
          console.log('SessionHandler: 会话恢复成功');
          isSessionRestored.value = true;
          return true;
        } else {
          console.log('SessionHandler: 会话恢复失败 - 未能获取用户信息');
          return false;
        }
      } catch (error) {
        console.error('SessionHandler: 会话恢复出错', error);
        return false;
      }
    };
    
    // 处理页面可见性变化
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        console.log('页面从隐藏变为可见，检查会话状态');
        
        // 确保会话已恢复
        if (!isSessionRestored.value) {
          await forceRestoreSession();
        }
        
        // 如果有token，检查是否已经过期
        if (userStore.token) {
          // 如果页面离开时间超过一定阈值，或者localStorage中的token与store中的不一致，则检查token
          const storedToken = localStorage.getItem('token');
          const needsCheck = 
            (Date.now() - lastActivityTime > 5 * 60 * 1000) || // 5分钟
            (storedToken && storedToken !== userStore.token);
          
          if (needsCheck) {
            console.log('页面离开时间较长或token状态变化，检查会话有效性');
            
            // 恢复可见后，检查token是否有效
            userStore.refreshToken({
              maxRetries: 2,
              timeout: 8000,
              silent: true
            })
              .then(success => {
                if (success) {
                  console.log('页面重新可见后token刷新成功');
                  // 确保用户信息是最新的
                  return userStore.fetchUserProfile({
                    forceRefresh: true,
                    silent: true
                  });
                } else {
                  console.warn('页面重新可见后token刷新失败');
                  throw new Error('Token刷新失败');
                }
              })
              .then(user => {
                if (user) {
                  console.log('页面重新可见后用户信息刷新成功');
                } else {
                  console.warn('页面重新可见后未能获取用户信息');
                }
              })
              .catch((error) => {
                console.error('页面重新可见后会话检查失败:', error);
                // 如果是页面刷新后第一次检查且不是明确的身份验证错误，不显示登录提示
                const isAuthError = error.message && (
                  error.message.includes('认证') || 
                  error.message.includes('auth') || 
                  error.message.includes('token')
                );
                if (isAuthError) {
                  handleSessionExpiration();
                }
              });
          } else {
            console.log('页面离开时间较短，跳过token检查');
          }
        }
        
        // 重置最后活动时间
        lastActivityTime = Date.now();
      }
    };
    
    // 处理会话过期
    const handleSessionExpiration = async () => {
      console.log('处理会话过期情况');
      
      // 如果没有token或用户，不做处理
      if (!userStore.token) return;
      
      // 使用注入的全局登录提示
      if (showLoginPrompt) {
        // 显示登录提示，让用户决定是否重新登录
        const confirmed = await showLoginPrompt('expired', router.currentRoute.value.fullPath);
        
        if (confirmed) {
          console.log('用户选择重新登录');
          // showLoginPrompt组件内部会处理跳转到登录页
        } else {
          console.log('用户选择不登录');
          // 用户选择不登录，可能会限制部分功能的使用
        }
      } else {
        // 如果没有提示组件，直接登出并跳转
        userStore.logout();
        router.push({ name: 'Login', query: { redirect: router.currentRoute.value.fullPath } });
      }
    };
    
    // 自动检查会话状态
    const startAutoCheck = () => {
      // 每5分钟检查一次会话状态
      visibilityCheckInterval = setInterval(() => {
        checkSessionTimeout();
      }, 5 * 60 * 1000);
    };
    
    onMounted(async () => {
      console.log('SessionHandler组件挂载，开始会话管理');
      
      // 尝试立即恢复会话
      await forceRestoreSession();
      
      // 添加页面可见性变化监听
      document.addEventListener('visibilitychange', handleVisibilityChange);
      
      // 添加用户活动监听
      document.addEventListener('mousemove', updateLastActivity);
      document.addEventListener('keydown', updateLastActivity);
      document.addEventListener('click', updateLastActivity);
      document.addEventListener('touchstart', updateLastActivity);
      
      // 开始自动检查
      startAutoCheck();
    });
    
    onBeforeUnmount(() => {
      // 移除页面可见性变化监听
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      
      // 移除用户活动监听
      document.removeEventListener('mousemove', updateLastActivity);
      document.removeEventListener('keydown', updateLastActivity);
      document.removeEventListener('click', updateLastActivity);
      document.removeEventListener('touchstart', updateLastActivity);
      
      // 清除定时器
      if (visibilityCheckInterval) {
        clearInterval(visibilityCheckInterval);
      }
    });
    
    return {};
  }
});
</script> 