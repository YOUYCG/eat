import axios from 'axios';
import { API_URL } from '../config';

// 创建axios实例
const instance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
});

// 用于跟踪刷新token的promise，避免多个请求同时刷新token
let isRefreshing = false;
let refreshPromise = null;

// 请求拦截器
instance.interceptors.request.use(
  config => {
    // 获取token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('请求中添加了认证令牌');
    } else {
      console.log('请求中没有认证令牌');
    }

    // 防止缓存，特别是对于GET请求
    if (config.method === 'get') {
      config.params = config.params || {};
      config.params._t = Date.now(); // 添加时间戳防止缓存
    }

    // 检查是否是FormData对象
    if (config.data instanceof FormData) {
      // 删除Content-Type，让浏览器自动设置正确的Content-Type和boundary
      delete config.headers['Content-Type'];
      console.log('检测到FormData对象，已删除Content-Type头');
    }

    // 添加详细的请求日志
    const requestInfo = {
      method: config.method.toUpperCase(),
      url: config.baseURL + config.url,
      headers: { ...config.headers },
      params: config.params,
      timestamp: new Date().toISOString()
    };

    // 安全地记录请求数据，避免敏感信息泄露
    if (config.data) {
      if (config.url.includes('login') || config.url.includes('register')) {
        // 对于登录和注册请求，不记录密码
        const safeData = { ...config.data };
        if (safeData.password) safeData.password = '******';
        requestInfo.data = safeData;
      } else if (config.data instanceof FormData) {
        requestInfo.data = '[FormData]';
      } else {
        requestInfo.data = config.data;
      }
    }

    console.log('发送请求:', JSON.stringify(requestInfo, null, 2));

    return config;
  },
  error => {
    console.error('请求拦截失败:', error);
    if (error.request) {
      console.error('请求配置:', error.request);
    }
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
    return Promise.reject(error);
  }
);

// 响应拦截器
instance.interceptors.response.use(
  response => {
    // 添加详细的响应日志
    const responseInfo = {
      status: response.status,
      statusText: response.statusText,
      url: response.config.url,
      method: response.config.method.toUpperCase(),
      timestamp: new Date().toISOString(),
      headers: response.headers,
      config: {
        baseURL: response.config.baseURL,
        timeout: response.config.timeout,
        withCredentials: response.config.withCredentials
      }
    };

    // 安全地记录响应数据，避免过大的日志
    if (response.data) {
      if (typeof response.data === 'object') {
        // 创建一个不包含token的响应数据副本
        const safeData = { ...response.data };
        if (safeData.token) safeData.token = '[TOKEN]';
        responseInfo.data = safeData;
      } else {
        responseInfo.data = '[响应数据]';
      }
    }

    console.log('收到响应:', JSON.stringify(responseInfo, null, 2));

    // 如果响应中包含新的token，自动更新
    if (response.data && response.data.token) {
      console.log('响应中包含新token，自动更新localStorage');
      localStorage.setItem('token', response.data.token);

      // 记录token过期时间（如果有）
      if (response.data.tokenExpireTime) {
        localStorage.setItem('tokenExpireTime', response.data.tokenExpireTime);
        console.log('更新token过期时间:', response.data.tokenExpireTime);
      } else {
        // 设置默认过期时间（2小时后）
        const expireTime = new Date();
        expireTime.setHours(expireTime.getHours() + 2);
        localStorage.setItem('tokenExpireTime', expireTime.toISOString());
        console.log('设置默认token过期时间:', expireTime.toISOString());
      }
    }

    return response;
  },
  async error => {
    // 创建详细的错误日志对象
    const errorInfo = {
      message: error.message,
      timestamp: new Date().toISOString(),
      name: error.name
    };

    // 添加请求信息
    if (error.config) {
      errorInfo.request = {
        url: error.config.url,
        method: error.config.method,
        baseURL: error.config.baseURL,
        withCredentials: error.config.withCredentials
      };

      // 安全地记录请求数据
      if (error.config.data) {
        if (typeof error.config.data === 'object') {
          const safeData = { ...error.config.data };
          if (safeData.password) safeData.password = '******';
          errorInfo.request.data = safeData;
        } else {
          errorInfo.request.data = '[请求数据]';
        }
      }
    }

    // 添加响应信息
    if (error.response) {
      errorInfo.response = {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      };
    } else if (error.request) {
      errorInfo.requestSent = true;
      errorInfo.noResponse = true;
    }

    console.error('响应拦截错误:', JSON.stringify(errorInfo, null, 2));

    // 处理 401 错误 - token 过期或无效
    if (error.response && error.response.status === 401) {
      console.log('收到401错误，检查是否可以刷新token...');

      const originalRequest = error.config;
      const token = localStorage.getItem('token');

      // 如果没有token，直接拒绝请求
      if (!token) {
        console.log('无token可用，无法尝试刷新');
        // 清除可能存在的无效认证数据
        localStorage.removeItem('token');
        localStorage.removeItem('tokenExpireTime');
        localStorage.removeItem('userRole');
        return Promise.reject(error);
      }

      // 如果请求已经尝试过刷新token，避免无限循环
      if (originalRequest._retry) {
        console.log('该请求已尝试过刷新token，不再重试');
        // 清除可能存在的无效认证数据
        localStorage.removeItem('token');
        localStorage.removeItem('tokenExpireTime');
        localStorage.removeItem('userRole');
        return Promise.reject(error);
      }

      // 如果请求是刷新token的请求，直接失败不重试
      if (
        (originalRequest.url.includes('/users/profile') &&
        originalRequest.headers['X-Refresh-Only'] === 'true') ||
        originalRequest.url.includes('refreshOnly=true')
      ) {
        console.log('token刷新请求本身失败，无法进行刷新');
        return Promise.reject(error);
      }

      try {
        // 保证同一时间只有一个请求在刷新token
        if (!isRefreshing) {
          console.log('开始刷新token...');
          isRefreshing = true;

          // 清除之前的刷新promise
          refreshPromise = null;

          refreshPromise = (async () => {
            try {
              // 尝试刷新token - 使用多种可能的刷新路径
              const timestamp = new Date().getTime();

              // 定义可能的刷新token路径
              const refreshPaths = [
                `/users/profile?_t=${timestamp}&refreshOnly=true`,
                `/profile?_t=${timestamp}&refreshOnly=true`,
                `/refresh-token?_t=${timestamp}`,
                `/users/refresh-token?_t=${timestamp}`
              ];

              let response = null;
              let refreshError = null;

              // 依次尝试所有刷新路径
              for (const path of refreshPaths) {
                try {
                  console.log(`尝试刷新token，请求URL: ${API_URL}${path}`);
                  response = await axios.get(`${API_URL}${path}`, {
                    headers: {
                      'Authorization': `Bearer ${token}`,
                      'X-Refresh-Only': 'true',
                      'Cache-Control': 'no-cache, no-store, must-revalidate',
                      'Pragma': 'no-cache'
                    },
                    timeout: 15000 // 增加超时时间到15秒
                  });

                  // 如果成功获取响应，跳出循环
                  if (response && (response.data.token || (response.data.user && response.data.token))) {
                    console.log(`成功从路径 ${path} 获取新token`);
                    break;
                  }
                } catch (error) {
                  console.warn(`从路径 ${path} 刷新token失败:`, error.message);
                  refreshError = error;
                  // 继续尝试下一个路径
                }
              }

              // 如果所有路径都失败且没有响应
              if (!response && refreshError) {
                throw refreshError;
              }

              // 检查响应中是否有新token
              if (response.data && response.data.token) {
                console.log('成功获取新token');
                // 更新localStorage中的token
                localStorage.setItem('token', response.data.token);
                return response.data.token;
              } else if (response.data && response.data.user) {
                // 处理新格式的响应（包含user对象）
                if (response.data.token) {
                  console.log('成功获取新token（带用户信息）');
                  localStorage.setItem('token', response.data.token);
                  return response.data.token;
                }
                return null;
              } else {
                console.log('服务器响应成功但未返回新token');
                return null;
              }
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
              // 清除无效的认证数据
              localStorage.removeItem('token');
              localStorage.removeItem('tokenExpireTime');
              localStorage.removeItem('userRole');
              console.log('由于刷新失败，已清除认证数据');
              return null;
            } finally {
              isRefreshing = false;
            }
          })();
        } else {
          console.log('已有刷新token请求在进行中，等待结果...');
        }

        // 等待刷新token的结果
        const newToken = await refreshPromise;

        // 如果成功获取新token
        if (newToken) {
          console.log('使用新token重新发送原始请求');
          // 更新原始请求的token
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          // 标记该请求已经刷新过token
          originalRequest._retry = true;
          // 重新发送原始请求
          return instance(originalRequest);
        } else {
          console.log('未能获取新token，原始请求失败');
          // 清除无效的认证数据
          localStorage.removeItem('token');
          localStorage.removeItem('tokenExpireTime');
          localStorage.removeItem('userRole');
          console.log('由于未能获取新token，已清除认证数据');

          // 创建更友好的错误对象
          const enhancedError = new Error('登录已过期，请重新登录');
          enhancedError.originalError = error;
          enhancedError.authExpired = true;
          return Promise.reject(enhancedError);
        }
      } catch (refreshError) {
        console.error('处理token刷新过程中出错:', refreshError);
        // 清除无效的认证数据
        localStorage.removeItem('token');
        localStorage.removeItem('tokenExpireTime');
        localStorage.removeItem('userRole');
        console.log('由于刷新过程出错，已清除认证数据');

        // 创建更友好的错误对象
        const enhancedError = new Error('登录验证过程中出错，请重新登录');
        enhancedError.originalError = error;
        enhancedError.authError = true;
        return Promise.reject(enhancedError);
      }
    }

    // 处理其他常见错误
    if (error.code === 'ECONNABORTED') {
      const timeoutError = new Error('请求超时，请检查网络连接');
      timeoutError.originalError = error;
      timeoutError.isTimeout = true;
      return Promise.reject(timeoutError);
    }

    if (error.message && error.message.includes('Network Error')) {
      const networkError = new Error('网络连接错误，请检查网络连接');
      networkError.originalError = error;
      networkError.isNetworkError = true;
      return Promise.reject(networkError);
    }

    return Promise.reject(error);
  }
);

export default instance;