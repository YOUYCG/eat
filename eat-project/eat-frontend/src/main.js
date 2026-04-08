import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import zhCn from 'element-plus/dist/locale/zh-cn.mjs';
import App from './App.vue';
import router from './router';
import directives from './directives';
import axios from 'axios';
import axiosInstance from './utils/axios';
// 导入Video.js样式
import 'video.js/dist/video-js.css';
import './assets/styles/videojs-theme.css';
import VueLazyload from 'vue-lazyload'
import { useUserStore } from './stores/user';

// 创建应用
const app = createApp(App);

// 创建并使用Pinia
const pinia = createPinia();
app.use(pinia);

// 使用其他插件
app.use(router);
app.use(ElementPlus, {
  locale: zhCn,
});
app.use(directives);
app.use(VueLazyload, {
  preLoad: 1.3,  // 预加载高度比例
  error: '/images/default-food.jpg',  // 加载失败图片
  loading: '/images/loading.gif',  // 加载中图片
  attempt: 3,  // 尝试次数
  lazyComponent: true,  // 懒加载组件
  observer: true,  // 使用IntersectionObserver
  observerOptions: {
    rootMargin: '0px',
    threshold: 0.1
  }
});

// 全局使用配置好的axios实例
app.config.globalProperties.$axios = axiosInstance;
// 替换全局axios默认值
axios.defaults.baseURL = axiosInstance.defaults.baseURL;
axios.interceptors.request.use(axiosInstance.interceptors.request.handlers[0].fulfilled);
axios.interceptors.response.use(
  axiosInstance.interceptors.response.handlers[0].fulfilled,
  axiosInstance.interceptors.response.handlers[0].rejected
);

// 预初始化用户会话，确保在路由守卫前获取用户信息
const initUserSession = async () => {
  const userStore = useUserStore();
  
  try {
    console.log('预初始化用户会话...');
    
    // 从localStorage获取token
    const token = localStorage.getItem('token');
    const tokenExpireTime = parseInt(localStorage.getItem('tokenExpireTime')) || null;
    
    if (token) {
      // 确保store中的token和tokenExpireTime已设置
      userStore.token = token;
      userStore.tokenExpireTime = tokenExpireTime;
      
      // 检查token格式和有效期
      if (userStore.isValidToken()) {
        console.log('找到有效token，尝试恢复会话');
        
        // 尝试刷新token，重置有效期
        let tokenRefreshed = false;
        try {
          tokenRefreshed = await userStore.refreshToken({
            maxRetries: 2,
            timeout: 8000,
            silent: true
          });
          
          if (tokenRefreshed) {
            console.log('token刷新成功，有效期已延长');
          } else {
            console.warn('token刷新失败，将使用现有token');
          }
        } catch (refreshError) {
          console.warn('刷新token出错，将使用现有token:', refreshError);
        }
        
        // 尝试获取用户信息
        try {
          const userProfile = await userStore.fetchUserProfile({
            forceRefresh: true,
            maxRetries: 2,
            silent: true
          });
          
          if (userProfile) {
            console.log('成功恢复用户会话，用户信息已加载');
            
            // 确保用户角色信息正确存储
            if (userProfile.role) {
              localStorage.setItem('userRole', userProfile.role);
            }
          } else {
            console.warn('获取用户信息失败，但不影响应用挂载');
          }
        } catch (profileError) {
          console.error('获取用户信息失败:', profileError);
        }
      } else {
        console.warn('token格式无效或已过期，清除无效token');
        userStore.logout();
      }
    } else {
      console.log('没有找到token，跳过会话恢复');
    }
  } catch (error) {
    console.error('预初始化用户会话出错:', error);
  }
  
  return true; // 确保Promise总是resolved
};

// 先初始化用户会话，然后再挂载应用
initUserSession().then(() => {
  // 挂载应用
  app.mount('#app');
  console.log('应用已挂载，用户会话初始化完成');
}).catch(error => {
  console.error('用户会话初始化失败，但仍然挂载应用:', error);
  // 即使出错，也挂载应用
  app.mount('#app');
});