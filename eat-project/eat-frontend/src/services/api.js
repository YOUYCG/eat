import axios from 'axios';
import { API_URL } from '../config';

// 创建axios实例
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // 检查是否是FormData对象
    if (config.data instanceof FormData) {
      // 删除Content-Type，让浏览器自动设置正确的Content-Type和boundary
      delete config.headers['Content-Type'];
    }
    
    // 添加请求ID，方便调试
    config.headers['X-Request-ID'] = Date.now().toString(36) + Math.random().toString(36).substring(2);
    
    return config;
  },
  (error) => {
    console.error('请求拦截器错误:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    // 直接返回响应对象
    return response;
  },
  (error) => {
    console.error('API请求错误:', error);
    
    // 添加详细的错误信息记录，便于调试
    const requestUrl = error.config?.url || '未知URL';
    const status = error.response?.status || '未知状态码';
    const method = error.config?.method?.toUpperCase() || '未知方法';
    
    console.error(`${method} ${requestUrl} 失败 (${status}):`, error.message);
    
    // 如果是服务器错误或网络错误，显示一致的错误提示
    if (error.response?.status >= 500 || !error.response) {
      console.error('服务器连接错误，请稍后再试或联系管理员');
    }
    
    return Promise.reject(error);
  }
);

// 方便调用的API方法
export const apiService = {
  // 通用请求方法
  async request(method, url, data = null, options = {}) {
    try {
      const config = {
        method,
        url,
        ...options
      };
      
      if (method.toLowerCase() === 'get') {
        config.params = data;
      } else {
        config.data = data;
      }
      
      const response = await api(config);
      return response.data;
    } catch (error) {
      console.error(`API ${method} ${url} 请求失败:`, error);
      throw error;
    }
  },
  
  // GET请求
  get(url, params = {}, options = {}) {
    return this.request('get', url, params, options);
  },
  
  // POST请求
  post(url, data = {}, options = {}) {
    return this.request('post', url, data, options);
  },
  
  // PUT请求
  put(url, data = {}, options = {}) {
    return this.request('put', url, data, options);
  },
  
  // DELETE请求
  delete(url, data = {}, options = {}) {
    return this.request('delete', url, data, options);
  }
};

export default api;