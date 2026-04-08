import { defineStore } from 'pinia';
import axiosInstance from '../utils/axios';
import { API_URL } from '../config';

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
    tokenExpireTime: parseInt(localStorage.getItem('tokenExpireTime')) || null,
    loading: false,
    error: null
  }),

  getters: {
    isAuthenticated: (state) => {
      // 检查token是否存在，以及是否在有效期内
      if (!state.token) return false;

      // 如果有过期时间，检查是否已过期
      if (state.tokenExpireTime) {
        const now = Date.now();
        return now < state.tokenExpireTime;
      }

      return !!state.token;
    },
    isLoggedIn: (state) => {
      // 与isAuthenticated保持一致
      if (!state.token) return false;

      // 如果有过期时间，检查是否已过期
      if (state.tokenExpireTime) {
        const now = Date.now();
        return now < state.tokenExpireTime;
      }

      return !!state.token;
    },
    userPreferences: (state) => state.user?.preferences || {
      dietaryPreferences: [],
      tastePreferences: [],
      cookingDifficulty: '轻松上手',
      cookingTime: 30
    }
  },

  actions: {
    // 检查token是否有效
    isValidToken() {
      const token = this.token || localStorage.getItem('token');
      if (!token || typeof token !== 'string' || token.trim() === '') {
        return false;
      }

      // 检查token格式是否为JWT格式（简单验证）
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        return false;
      }

      // 检查过期时间
      const tokenExpireTime = this.tokenExpireTime || parseInt(localStorage.getItem('tokenExpireTime'));
      if (tokenExpireTime) {
        const now = Date.now();
        return now < tokenExpireTime;
      }

      return true;
    },

    // 设置token及其过期时间（默认2小时）
    setToken(token, expiresInHours = 2) {
      if (!token) return;

      this.token = token;
      localStorage.setItem('token', token);

      // 设置过期时间
      const now = Date.now();
      const expireTime = now + (expiresInHours * 60 * 60 * 1000); // 小时转毫秒

      this.tokenExpireTime = expireTime;
      localStorage.setItem('tokenExpireTime', expireTime.toString());

      console.log(`Token已设置，将在${expiresInHours}小时后过期`);
    },

    async forgotPassword(email) {
      this.loading = true;
      this.error = null;

      try {
        console.log(`发送忘记密码请求到 /forgot-password`);
        const response = await axiosInstance.post(`/forgot-password`, { email });
        console.log('忘记密码请求成功:', response.data);
        return response.data;
      } catch (error) {
        console.error('忘记密码请求失败:', error);

        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        this.error = error.response?.data?.message || '发送重置邮件失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async resetPassword(token, password) {
      this.loading = true;
      this.error = null;

      try {
        console.log(`发送重置密码请求到 /reset-password/${token}`);
        const response = await axiosInstance.put(`/reset-password/${token}`, { password });
        console.log('重置密码请求成功:', response.data);
        return response.data;
      } catch (error) {
        console.error('重置密码请求失败:', error);

        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        this.error = error.response?.data?.message || '重置密码失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async uploadAvatar(file) {
      if (!this.token) return;

      this.loading = true;

      try {
        // 创建FormData对象
        const formData = new FormData();
        formData.append('avatar', file);

        console.log('开始上传头像...');

        const response = await axiosInstance.post(
          `/avatar`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        console.log('头像上传成功，服务器响应:', response.data);
        console.log('头像路径:', response.data.avatar);

        // 更新用户信息
        this.user = {
          ...this.user,
          avatar: response.data.avatar
        };

        console.log('用户信息已更新，新的头像路径:', this.user.avatar);

        return response.data;
      } catch (error) {
        console.error('头像上传失败:', error);
        this.error = error.response?.data?.message || '上传头像失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async register(userData) {
      this.loading = true;
      this.error = null;

      try {
        console.log('发送注册请求...');
        const response = await axiosInstance.post(`/register`, userData);
        console.log('注册请求成功:', response.data);
        this.user = response.data;
        // 使用setToken方法设置token及过期时间
        this.setToken(response.data.token, 2);

        // 存储用户角色信息
        if (response.data.role) {
          localStorage.setItem('userRole', response.data.role);
        }

        return response.data;
      } catch (error) {
        console.error('注册请求失败:', error);
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        }
        this.error = error.response?.data?.message || '注册失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async login(credentials) {
      this.loading = true;
      this.error = null;

      try {
        // 在登录前先清除可能存在的旧认证数据
        console.log('登录前清除所有认证数据');
        this.clearAuthData();

        // 添加随机参数防止缓存
        const timestamp = new Date().getTime();
        console.log('登录请求时间戳:', timestamp);

        console.log('发送登录请求...');
        // 使用正确的登录路径
        console.log('登录请求URL:', `${axiosInstance.defaults.baseURL}/login`);

        // 添加请求超时和重试逻辑
        let retryCount = 0;
        const maxRetries = 2;
        let lastError = null;

        // 使用标准化的登录路径
        const loginPath = '/login';

        while (retryCount <= maxRetries) {
          try {
            console.log(`发送登录请求到标准路径: ${loginPath} (尝试 ${retryCount + 1}/${maxRetries + 1})`);

            const response = await axiosInstance.post(loginPath, credentials, {
              timeout: 15000, // 15秒超时
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache'
              }
            });

            console.log('登录请求成功:', response.data);

            // 验证响应数据
            if (!response.data || !response.data.token) {
              console.error('登录响应缺少必要的token字段');
              throw new Error('登录响应无效，缺少认证令牌');
            }

            // 存储用户数据
            this.user = response.data;

            // 使用setToken方法设置token
            this.setToken(response.data.token, 2); // 设置2小时过期

            // 存储用户角色信息
            if (response.data.role) {
              localStorage.setItem('userRole', response.data.role);
              console.log('用户角色已保存到localStorage:', response.data.role);
            }

            // 将完整用户数据保存到localStorage，以便在会话恢复时使用
            try {
              localStorage.setItem('user', JSON.stringify(response.data));
              console.log('用户数据已保存到localStorage');
            } catch (e) {
              console.error('保存用户数据到localStorage失败:', e);
            }

            return response.data;
          } catch (attemptError) {
            lastError = attemptError;

            // 只处理网络错误或超时的重试逻辑
            if (
              (attemptError.message && attemptError.message.includes('Network Error')) ||
              attemptError.code === 'ECONNABORTED'
            ) {
              retryCount++;
              if (retryCount <= maxRetries) {
                console.log(`登录请求失败，正在重试 (${retryCount}/${maxRetries})...`);
                // 等待一段时间再重试
                await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
                continue;
              }
            }

            // 其他错误或已达到最大重试次数，抛出错误
            throw attemptError;
          }
        }

        // 这里不应该到达，但为了类型安全
        throw lastError || new Error('登录失败，请稍后再试');
      } catch (error) {
        console.error('登录请求失败:', error);

        // 添加更详细的错误日志
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);

          // 根据状态码提供更具体的错误信息
          if (error.response.status === 401) {
            this.error = '邮箱或密码不正确';
          } else if (error.response.status === 403) {
            this.error = '账号已被禁用，请联系管理员';
          } else if (error.response.status === 404) {
            this.error = '登录服务不可用，请稍后再试';
          } else if (error.response.status === 429) {
            this.error = '登录尝试次数过多，请稍后再试';
          } else if (error.response.status === 500) {
            this.error = '服务器错误，请稍后再试';
          } else {
            this.error = error.response.data?.message || '登录失败';
          }
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
          this.error = '服务器未响应，请检查网络连接';
        } else if (error.code === 'ECONNABORTED') {
          this.error = '登录请求超时，请检查网络连接';
        } else if (error.message && error.message.includes('Network Error')) {
          this.error = '网络连接错误，请检查网络连接';
        } else {
          console.error('请求配置错误:', error.message);
          this.error = '登录失败: ' + error.message;
        }

        // 确保在出错时清除可能部分设置的认证数据
        this.clearAuthData();

        // 重新抛出错误，但添加我们设置的错误消息
        const enhancedError = error;
        enhancedError.storeErrorMessage = this.error;
        throw enhancedError;
      } finally {
        this.loading = false;
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      this.tokenExpireTime = null;
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('tokenExpireTime');
      console.log('用户已登出，认证数据已清除');
    },

    // 清除所有认证数据，用于解决登录问题
    clearAuthData() {
      // 重置存储状态
      this.user = null;
      this.token = null;
      this.tokenExpireTime = null;
      this.loading = false;
      this.error = null;

      // 清除localStorage中的认证数据
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('tokenExpireTime');
      localStorage.removeItem('user');

      // 尝试清除可能存在的其他认证相关数据
      try {
        // 清除sessionStorage
        sessionStorage.clear();

        // 清除所有cookie
        document.cookie.split(';').forEach(cookie => {
          const eqPos = cookie.indexOf('=');
          const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
          document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
        });
      } catch (error) {
        console.error('清除额外认证数据时出错:', error);
      }

      console.log('所有认证数据已彻底清除，可以重新登录');
      return true;
    },

    /**
     * 获取用户个人资料
     * @param {Object} options - 配置选项
     * @param {boolean} options.forceRefresh - 是否强制刷新，即使已有用户数据
     * @param {number} options.maxRetries - 最大重试次数
     * @param {boolean} options.silent - 是否静默执行，不设置loading状态和错误信息
     * @returns {Promise<Object|null>} 用户数据或null
     */
    async fetchUserProfile(options = {}) {
      const {
        forceRefresh = false,
        maxRetries = 3,
        silent = false
      } = options;

      let retryCount = 0;
      let lastError = null;

      // 验证token格式
      if (!this.token) {
        console.log('没有找到token，取消获取用户资料');
        if (!silent) this.loading = false;
        return null;
      }

      // 检查token是否有效格式
      if (typeof this.token !== 'string' || this.token.trim() === '') {
        console.error('Token格式无效');
        if (!silent) {
          this.error = 'Token格式无效，请重新登录';
          this.loading = false;
        }
        this.logout();
        return null;
      }

      // 如果已有用户数据且不是强制刷新，直接返回
      if (this.user && !forceRefresh) {
        console.log('已有用户数据且不需要强制刷新，直接返回');
        if (!silent) this.loading = false;
        return this.user;
      }

      const attemptFetch = async () => {
        try {
          if (!silent) {
            this.loading = true;
            this.error = null;
          }

          console.log('开始获取用户个人资料...');
          console.log('当前token:', this.token ? '存在' : '不存在');
          console.log('重试次数:', retryCount, '最大重试次数:', maxRetries);

          // 添加随机参数防止缓存
          const timestamp = new Date().getTime();

          // 设置超时处理
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000); // 15秒超时，更宽松

          try {
            // 使用可能的API路径尝试获取用户信息
            const response = await axiosInstance.get(`/profile`, {
              headers: {
                'Authorization': `Bearer ${this.token}`,
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Accept': 'application/json'
              },
              withCredentials: true,
              signal: controller.signal,
              params: {
                _t: timestamp // 添加时间戳防止缓存
              }
            });

            clearTimeout(timeoutId); // 清除超时
            console.log('用户资料获取成功:', response.data);

            // 适应新的响应格式
            if (response.data.user) {
              // 新格式
              this.user = response.data.user;
            } else if (response.data) {
              // 兼容旧格式
              this.user = response.data;
            } else {
              // 响应没有数据的情况
              console.error('API返回了成功状态但没有用户数据');
              throw new Error('未获取到用户数据');
            }

            // 确保用户角色信息正确存储到localStorage
            if (this.user && this.user.role) {
              console.log('更新localStorage中的用户角色:', this.user.role);
              localStorage.setItem('userRole', this.user.role);
            } else {
              console.warn('用户数据中没有角色信息');
            }

            // 检查是否有新token返回并更新
            if (response.data.token) {
              console.log('服务器返回了新token，进行更新');
              this.setToken(response.data.token, 2);
            }

            if (!silent) this.loading = false;
            return this.user;
          } catch (fetchError) {
            clearTimeout(timeoutId); // 清除超时
            throw fetchError; // 重新抛出错误以便外层捕获
          }
        } catch (error) {
          lastError = error; // 保存最后一次错误
          console.error('获取用户资料失败:', error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 处理请求被中止的情况（超时）
          if (error.name === 'AbortError' || error.code === 'ECONNABORTED') {
            console.warn('请求超时或被中止');

            // 如果是首次尝试且存在用户信息，不重置用户信息
            if (retryCount === 0 && this.user) {
              console.log('请求超时但保留现有用户信息');
              if (!silent) this.loading = false;
              return this.user;
            }

            if (!silent) {
              this.error = '网络请求超时，请检查网络连接';
            }
            if (!silent) this.loading = false;
            throw new Error('请求超时');
          }

          // 如果CORS错误或网络错误，且有用户数据，则保留现有用户数据
          if ((error.message && error.message.includes('Network Error') ||
              error.message && error.message.includes('CORS')) &&
              this.user && retryCount === 0) {
            console.log('网络错误但保留现有用户信息');
            if (!silent) this.loading = false;
            return this.user;
          }

          // 如果是401错误且还有重试机会，尝试刷新token并重试
          if (error.response && error.response.status === 401 && retryCount < maxRetries) {
            console.warn(`认证失败，尝试重试 (${retryCount + 1}/${maxRetries})`);
            retryCount++;

            // 短暂延迟后重试，延迟时间随重试次数增加
            const delay = 500 * retryCount;
            await new Promise(resolve => setTimeout(resolve, delay));
            return attemptFetch();
          }

          // 如果是401错误且已达到最大重试次数，清除认证信息
          if (error.response && error.response.status === 401) {
            console.warn('认证已过期且重试失败，清除认证信息');
            this.logout();
            if (!silent) {
              this.error = '登录已过期，请重新登录';
            }
          } else if (!silent) {
            // 设置其他错误信息
            this.error = error.response?.data?.message || '获取用户信息失败';
          }

          if (!silent) this.loading = false;
          throw error;
        }
      };

      try {
        return await attemptFetch();
      } catch (error) {
        // 如果存在现有用户数据，优先保留
        if (this.user && !forceRefresh) {
          console.warn('获取用户信息失败，但保留现有用户数据');
          return this.user;
        }

        // 如果所有重试都失败，返回更友好的错误信息
        const errorMessage = lastError?.response?.data?.message || '获取用户信息失败，请稍后再试';
        console.error('所有重试都失败，最终错误:', errorMessage);

        if (!silent) {
          this.error = errorMessage;
          this.loading = false;
        }
        throw new Error(errorMessage);
      }
    },

    async updatePreferences(preferences) {
      if (!this.token) return;

      this.loading = true;

      try {
        const response = await axiosInstance.put(
          `/preferences`,
          preferences
        );

        this.user = {
          ...this.user,
          preferences: response.data.preferences
        };

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '更新偏好失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async addToFavorites(recipeId) {
      if (!this.token) return;

      if (!recipeId) {
        console.error('添加食谱收藏失败: 食谱ID为空');
        return { success: false, error: '食谱ID不能为空' };
      }

      let retryCount = 0;
      const maxRetries = 2;

      // 尝试不同的API路径格式
      const apiPaths = [
        `/favorites/${recipeId}`,
        `/users/favorites/${recipeId}`,
        `/user/favorites/${recipeId}`,
        `/api/favorites/${recipeId}`,
        `/recipe-favorites/${recipeId}`
      ];

      const attemptAdd = async () => {
        try {
          console.log('开始添加食谱到收藏，ID:', recipeId);

          let lastError = null;
          let success = false;

          // 依次尝试所有API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试发送添加食谱收藏请求，URL: ${apiPath}`);
              const response = await axiosInstance.post(
                apiPath,
                {},
                {
                  timeout: 10000, // 10秒超时
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate'
                  }
                }
              );

              if (response && response.status >= 200 && response.status < 300) {
                console.log(`从API路径 ${apiPath} 成功添加食谱到收藏`, response.data);
                success = true;
                return response.data;
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 添加食谱收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果所有路径都失败
          if (!success && lastError) {
            throw lastError;
          } else if (!success) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }
        } catch (error) {
          console.error(`添加食谱收藏失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试添加食谱收藏 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptAdd();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试添加食谱收藏');
              return attemptAdd();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          this.error = error.response?.data?.message || '添加食谱收藏失败';
          throw error;
        }
      };

      try {
        return await attemptAdd();
      } catch (error) {
        console.error('最终添加食谱收藏失败:', error);
        // 返回一个对象表示失败，但不会导致调用方崩溃
        return { success: false, error: this.error || '添加食谱收藏失败' };
      }
    },

    async removeFromFavorites(recipeId) {
      if (!this.token) return;

      if (!recipeId) {
        console.error('移除食谱收藏失败: 食谱ID为空');
        return { success: false, error: '食谱ID不能为空' };
      }

      let retryCount = 0;
      const maxRetries = 2;

      // 尝试不同的API路径格式
      const apiPaths = [
        `/favorites/${recipeId}`,
        `/users/favorites/${recipeId}`,
        `/user/favorites/${recipeId}`,
        `/api/favorites/${recipeId}`,
        `/recipe-favorites/${recipeId}`
      ];

      const attemptRemove = async () => {
        try {
          console.log('开始从收藏中移除食谱，ID:', recipeId);

          let lastError = null;
          let success = false;

          // 依次尝试所有API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试发送移除食谱收藏请求，URL: ${apiPath}`);
              const response = await axiosInstance.delete(
                apiPath,
                {
                  timeout: 10000, // 10秒超时
                  headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate'
                  }
                }
              );

              if (response && response.status >= 200 && response.status < 300) {
                console.log(`从API路径 ${apiPath} 成功移除食谱收藏`, response.data);
                success = true;
                return response.data;
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 移除食谱收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果所有路径都失败
          if (!success && lastError) {
            throw lastError;
          } else if (!success) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }
        } catch (error) {
          console.error(`移除食谱收藏失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试移除食谱收藏 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptRemove();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试移除食谱收藏');
              return attemptRemove();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          this.error = error.response?.data?.message || '移除食谱收藏失败';
          throw error;
        }
      };

      try {
        return await attemptRemove();
      } catch (error) {
        console.error('最终移除食谱收藏失败:', error);
        // 返回一个对象表示失败，但不会导致调用方崩溃
        return { success: false, error: this.error || '移除食谱收藏失败' };
      }
    },

    async getFavorites() {
      if (!this.token) return [];

      let retryCount = 0;
      const maxRetries = 2;
      let cachedFavorites = [];

      // 尝试从localStorage获取缓存的食谱收藏列表作为备份
      try {
        const cachedData = localStorage.getItem('cachedRecipeFavorites');
        if (cachedData) {
          cachedFavorites = JSON.parse(cachedData);
          console.log('从缓存获取到食谱收藏列表:', cachedFavorites.length, '条');
        }
      } catch (e) {
        console.error('解析缓存的食谱收藏列表失败:', e);
      }

      // 尝试不同的API路径格式
      const apiPaths = [
        '/favorites',
        '/users/favorites',
        '/user/favorites',
        '/api/favorites',
        '/recipe-favorites'
      ];

      const attemptFetch = async () => {
        try {
          console.log('开始获取食谱收藏列表');
          console.log('当前token状态:', !!this.token);

          let lastError = null;
          let response = null;

          // 尝试所有可能的API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试从API路径获取食谱收藏: ${apiPath}`);
              response = await axiosInstance.get(
                apiPath,
                {
                  timeout: 15000, // 15秒超时
                  headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache'
                  }
                }
              );

              if (response && response.data) {
                console.log(`从API路径 ${apiPath} 成功获取食谱收藏列表`, response.data);
                break; // 成功获取数据，跳出循环
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 获取食谱收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果没有成功获取数据且没有捕获最后的错误，抛出一个通用错误
          if (!response && !lastError) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }

          // 如果没有成功获取数据，但有最后捕获的错误，抛出该错误
          if (!response) {
            throw lastError;
          }

          console.log('获取食谱收藏列表成功:', response.data);

          // 检查响应数据结构，更灵活地处理不同的返回格式
          let favoriteData;

          // 如果是数组
          if (Array.isArray(response.data)) {
            favoriteData = response.data;
          }
          // 如果是对象，查找可能的数组属性
          else if (typeof response.data === 'object') {
            // 按优先级尝试不同的可能字段
            const possibleFields = ['favorites', 'recipes', 'data', 'items', 'results'];
            for (const field of possibleFields) {
              if (response.data[field] && Array.isArray(response.data[field])) {
                favoriteData = response.data[field];
                break;
              }
            }

            // 如果没有找到数组，使用整个对象
            if (!favoriteData) {
              favoriteData = [response.data];
            }
          }
          // 其他情况
          else {
            favoriteData = [];
          }

          console.log('提取的收藏数据:', favoriteData);

          // 导入getImageUrl函数
          // 这里假设已经引入了imageUtils
          const { getImageUrl } = await import('../utils/imageUtils');

          // 处理收藏数据，确保每个项目都有图片信息
          favoriteData = favoriteData.map(item => {
            try {
              // 如果item是null或undefined，返回一个基本对象
              if (!item) {
                return {
                  name: '未知食谱',
                  image: '/images/default-recipe.jpg',
                  description: '暂无描述'
                };
              }

              // 获取食谱对象（可能是直接的item或嵌套在item.recipe中）
              let recipe = item.recipe || item;

              // 如果recipe还是null或undefined，创建一个基本对象
              if (!recipe) {
                recipe = {
                  _id: item._id || 'unknown-id',
                  name: '未知食谱',
                  image: '/images/default-recipe.jpg',
                  description: '暂无描述'
                };
              }

              // 规范化食谱数据
              // 处理食谱名称
              if (!recipe.name) {
                recipe.name = recipe.title || '未命名食谱';
              }

              // 处理描述
              if (!recipe.description) {
                recipe.description = recipe.summary || recipe.intro || '暂无描述';
              }

              // 处理图片路径
              const originalImage = recipe.image || recipe.coverImage || recipe.thumbnail ||
                                  recipe.mainImage || recipe.defaultImage;

              if (!originalImage || originalImage === '') {
                // 如果没有图片，使用默认图片
                recipe.image = '/images/default-recipe.jpg';
              } else {
                // 使用getImageUrl处理图片路径
                recipe.image = getImageUrl(originalImage, true);
              }

              // 确保有难度和烹饪时间字段
              if (!recipe.difficulty) {
                recipe.difficulty = '未知难度';
              }

              if (!recipe.cookingTime) {
                recipe.cookingTime = recipe.time || recipe.preparationTime || '未知';
              }

              // 确保评分字段存在
              if (!recipe.averageRating) {
                recipe.averageRating = recipe.rating || 0;
              }

              // 更新原始对象
              if (item.recipe) {
                item.recipe = recipe;
              } else {
                Object.assign(item, recipe);
              }

              return item;
            } catch (err) {
              console.error('处理食谱数据时出错:', err, item);
              return item; // 返回原始项目，避免整个列表失败
            }
          });

          // 过滤掉可能的null或undefined项
          favoriteData = favoriteData.filter(item => item);

          console.log('处理后的食谱收藏数据:', favoriteData);

          // 成功后缓存结果
          try {
            localStorage.setItem('cachedRecipeFavorites', JSON.stringify(favoriteData));
            localStorage.setItem('recipeFavoritesCacheTime', Date.now().toString());
          } catch (e) {
            console.error('缓存食谱收藏列表失败:', e);
          }

          return favoriteData;
        } catch (error) {
          console.error(`获取食谱收藏列表失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试获取食谱收藏列表 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptFetch();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试获取食谱收藏列表');
              return attemptFetch();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          // 如果所有尝试都失败，使用缓存数据
          if (cachedFavorites.length > 0) {
            console.log('使用缓存的食谱收藏列表作为备选');
            this.error = null; // 清除错误，因为有备用数据
            return cachedFavorites;
          }

          // 返回空数组而不是抛出错误，避免UI崩溃
          console.log('所有获取食谱收藏尝试均失败，返回空数组');
          this.error = error.response?.data?.message || '获取食谱收藏失败';
          return [];
        }
      };

      return attemptFetch();
    },

    // 帖子收藏相关方法
    async addPostToFavorites(postId) {
      if (!this.token) {
        console.error('添加帖子收藏失败: 用户未登录');
        return;
      }

      let retryCount = 0;
      const maxRetries = 2;

      // 尝试不同的API路径格式
      const apiPaths = [
        `/users/post-favorites/${postId}`,
        `/user/post-favorites/${postId}`,
        `/post-favorites/${postId}`,
        `/users/favorites/post/${postId}`
      ];

      const attemptAdd = async () => {
        try {
          console.log('开始添加帖子到收藏，ID:', postId);

          if (!postId) {
            console.error('添加帖子收藏失败: 帖子ID为空');
            throw new Error('帖子ID不能为空');
          }

          let lastError = null;
          let success = false;

          // 依次尝试所有API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试发送添加帖子收藏请求，URL: ${apiPath}`);
              const response = await axiosInstance.post(
                apiPath,
                {},
                {
                  timeout: 10000, // 10秒超时
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate'
                  }
                }
              );

              if (response && response.status >= 200 && response.status < 300) {
                console.log(`从API路径 ${apiPath} 成功添加帖子到收藏`, response.data);
                success = true;
                return response.data;
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 添加收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果所有路径都失败
          if (!success && lastError) {
            throw lastError;
          } else if (!success) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }
        } catch (error) {
          console.error(`添加帖子到收藏失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试添加收藏 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptAdd();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试添加收藏');
              return attemptAdd();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          this.error = error.response?.data?.message || '添加帖子收藏失败';
          throw error;
        }
      };

      try {
        return await attemptAdd();
      } catch (error) {
        console.error('最终添加收藏失败:', error);
        // 返回一个对象表示失败，但不会导致调用方崩溃
        return { success: false, error: this.error || '添加收藏失败' };
      }
    },

    async removePostFromFavorites(postId) {
      if (!this.token) {
        console.error('移除帖子收藏失败: 用户未登录');
        return;
      }

      let retryCount = 0;
      const maxRetries = 2;

      // 尝试不同的API路径格式
      const apiPaths = [
        `/users/post-favorites/${postId}`,
        `/user/post-favorites/${postId}`,
        `/post-favorites/${postId}`,
        `/users/favorites/post/${postId}`
      ];

      const attemptRemove = async () => {
        try {
          console.log('开始从收藏中移除帖子，ID:', postId);

          if (!postId) {
            console.error('移除帖子收藏失败: 帖子ID为空');
            throw new Error('帖子ID不能为空');
          }

          let lastError = null;
          let success = false;

          // 依次尝试所有API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试发送移除帖子收藏请求，URL: ${apiPath}`);
              const response = await axiosInstance.delete(
                apiPath,
                {
                  timeout: 10000, // 10秒超时
                  headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate'
                  }
                }
              );

              if (response && response.status >= 200 && response.status < 300) {
                console.log(`从API路径 ${apiPath} 成功移除帖子收藏`, response.data);
                success = true;
                return response.data;
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 移除收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果所有路径都失败
          if (!success && lastError) {
            throw lastError;
          } else if (!success) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }
        } catch (error) {
          console.error(`移除帖子收藏失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试移除收藏 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptRemove();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试移除收藏');
              return attemptRemove();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          this.error = error.response?.data?.message || '移除帖子收藏失败';
          throw error;
        }
      };

      try {
        return await attemptRemove();
      } catch (error) {
        console.error('最终移除收藏失败:', error);
        // 返回一个对象表示失败，但不会导致调用方崩溃
        return { success: false, error: this.error || '移除收藏失败' };
      }
    },

    async getPostFavorites() {
      if (!this.token) return [];

      let retryCount = 0;
      const maxRetries = 2;
      let cachedFavorites = [];

      // 尝试从localStorage获取缓存的收藏列表作为备份
      try {
        const cachedData = localStorage.getItem('cachedPostFavorites');
        if (cachedData) {
          cachedFavorites = JSON.parse(cachedData);
          console.log('从缓存获取到收藏帖子列表:', cachedFavorites.length, '条');
        }
      } catch (e) {
        console.error('解析缓存的收藏列表失败:', e);
      }

      const attemptFetch = async () => {
        try {
          console.log('开始获取收藏的帖子列表');
          console.log('当前token状态:', !!this.token);

          // 尝试不同的API路径格式
          const apiPaths = [
            '/users/post-favorites',
            '/user/post-favorites',
            '/post-favorites'
          ];

          let lastError = null;
          let response = null;

          // 尝试所有可能的API路径
          for (const apiPath of apiPaths) {
            try {
              console.log(`尝试从API路径获取收藏: ${apiPath}`);
              response = await axiosInstance.get(
                apiPath,
                {
                  timeout: 15000, // 15秒超时
                  headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache'
                  }
                }
              );

              if (response && response.data) {
                console.log(`从API路径 ${apiPath} 成功获取收藏列表`, response.data);
                break; // 成功获取数据，跳出循环
              }
            } catch (pathError) {
              console.warn(`从API路径 ${apiPath} 获取收藏失败:`, pathError.message);
              lastError = pathError;
              continue; // 继续尝试下一个路径
            }
          }

          // 如果没有成功获取数据且没有捕获最后的错误，抛出一个通用错误
          if (!response && !lastError) {
            throw new Error('所有API路径尝试都失败，但没有具体错误信息');
          }

          // 如果没有成功获取数据，但有最后捕获的错误，抛出该错误
          if (!response) {
            throw lastError;
          }

          console.log('获取收藏帖子列表成功:', response.data);

          // 检查响应数据结构，确保它是一个有效的数组或包含所需数据的对象
          let favoriteData = Array.isArray(response.data) ? response.data :
                            response.data.favorites ? response.data.favorites :
                            response.data.posts ? response.data.posts :
                            response.data;

          // 处理收藏数据，确保帖子有图片和视频封面
          favoriteData = favoriteData.map(item => {
            // 获取帖子对象（可能是直接的item或嵌套在item.post中）
            const post = item.post || item;

            // 处理视频帖子 - 使用视频封面图
            if (post.type === 'video' || post.contentType === 'video' || post.video) {
              // 优先使用封面图
              if (!post.coverImage && post.video) {
                // 使用默认路径，避免动态导入
                const defaultVideoCover = API_URL.replace('/api', '') + '/images/default-video-cover.jpg';
                post.coverImage = post.video.thumbnail || post.video.coverImage || defaultVideoCover;
              } else if (!post.coverImage) {
                // 使用默认路径，避免动态导入
                const defaultVideoCover = API_URL.replace('/api', '') + '/images/default-video-cover.jpg';
                post.coverImage = post.thumbnail || defaultVideoCover;
              }

              // 确保封面图路径正确
              if (post.coverImage && !post.coverImage.startsWith('http') && !post.coverImage.startsWith('/')) {
                post.coverImage = `/images/${post.coverImage}`;
              }

              // 添加显示图片属性
              post.displayImage = post.coverImage;
            }

            // 处理图片帖子
            if (post.type === 'image' || post.contentType === 'image' || post.images) {
              // 如果有图片数组且不为空
              if (Array.isArray(post.images) && post.images.length > 0) {
                // 获取第一个图片
                const firstImage = post.images[0];
                const imageUrl = typeof firstImage === 'string' ? firstImage :
                                firstImage.url || firstImage.src || firstImage.path;

                if (imageUrl) {
                  // 确保图片路径正确
                  post.mainImage = !imageUrl.startsWith('http') && !imageUrl.startsWith('/')
                    ? `/images/${imageUrl}` : imageUrl;
                }
              }

              // 如果没有主图，尝试其他属性
              if (!post.mainImage) {
                // 创建默认图片完整路径
                const defaultPostImage = API_URL.replace('/api', '') + '/images/default-post.jpg';
                post.mainImage = post.image || post.thumbnail || post.coverImage || defaultPostImage;

                // 确保图片路径正确
                if (post.mainImage && !post.mainImage.startsWith('http') && !post.mainImage.startsWith('/')) {
                  post.mainImage = `/images/${post.mainImage}`;
                }
              }

              // 添加显示图片属性
              post.displayImage = post.mainImage;
            }

            // 处理普通帖子 - 确保有显示图片
            if (!post.displayImage) {
              // 创建默认图片完整路径
              const defaultPostImage = API_URL.replace('/api', '') + '/images/default-post.jpg';
              post.displayImage = post.image || post.thumbnail || post.coverImage ||
                                post.mainImage || defaultPostImage;

              // 确保图片路径正确
              if (post.displayImage && !post.displayImage.startsWith('http') && !post.displayImage.startsWith('/')) {
                post.displayImage = `/images/${post.displayImage}`;
              }
            }

            // 确保帖子有标题和内容摘要
            if (!post.title || post.title === '') {
              post.title = '未命名帖子';
            }

            if (!post.summary && post.content) {
              post.summary = typeof post.content === 'string' ?
                post.content.substring(0, 100) + (post.content.length > 100 ? '...' : '') :
                '暂无内容';
            } else if (!post.summary) {
              post.summary = '暂无内容';
            }

            // 更新原始对象
            if (item.post) {
              item.post = post;
            } else {
              Object.assign(item, post);
            }

            return item;
          });

          console.log('处理后的收藏帖子数据:', favoriteData);

          // 成功后缓存结果
          try {
            localStorage.setItem('cachedPostFavorites', JSON.stringify(favoriteData));
            localStorage.setItem('postFavoritesCacheTime', Date.now().toString());
          } catch (e) {
            console.error('缓存收藏帖子列表失败:', e);
          }

          return favoriteData;
        } catch (error) {
          console.error(`获取收藏帖子列表失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

          // 详细记录错误信息
          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
          } else {
            console.error('请求配置错误:', error.message);
          }

          // 如果是网络错误或超时，且还有重试次数，则重试
          if ((error.message && error.message.includes('Network Error') ||
              error.code === 'ECONNABORTED') &&
              retryCount < maxRetries) {
            retryCount++;
            console.log(`重试获取收藏帖子列表 (${retryCount}/${maxRetries})...`);
            // 等待一段时间再重试
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            return attemptFetch();
          }

          // 如果是401或403错误，尝试刷新token后重试
          if (error.response && (error.response.status === 401 || error.response.status === 403) && retryCount < maxRetries) {
            retryCount++;
            console.log('认证失败，尝试刷新token后重试');

            try {
              // 尝试刷新token
              await this.refreshToken({ silent: true });
              console.log('Token刷新成功，重新尝试获取收藏列表');
              return attemptFetch();
            } catch (refreshError) {
              console.error('刷新token失败:', refreshError);
            }
          }

          // 如果所有尝试都失败，使用缓存数据
          if (cachedFavorites.length > 0) {
            console.log('使用缓存的收藏帖子列表作为备选');
            this.error = null; // 清除错误，因为有备用数据
            return cachedFavorites;
          }

          // 返回空数组而不是抛出错误，避免UI崩溃
          console.log('所有获取收藏尝试均失败，返回空数组');
          this.error = error.response?.data?.message || '获取收藏帖子失败';
          return [];
        }
      };

      return attemptFetch();
    },

    async checkPostFavorite(postId) {
      if (!this.token) return false;

      if (!postId) {
        console.error('检查帖子收藏状态失败: 帖子ID为空');
        return false;
      }

      // 尝试不同的API路径格式
      const apiPaths = [
        `/users/post-favorites/${postId}/check`,
        `/user/post-favorites/${postId}/check`,
        `/post-favorites/${postId}/check`,
        `/users/favorites/post/${postId}/check`
      ];

      let lastError = null;

      for (const apiPath of apiPaths) {
        try {
          console.log(`检查帖子收藏状态，尝试路径: ${apiPath}`);
          const response = await axiosInstance.get(
            apiPath,
            {
              timeout: 8000, // 8秒超时
              headers: {
                'Authorization': `Bearer ${this.token}`,
                'Cache-Control': 'no-cache'
              }
            }
          );

          if (response && response.data) {
            console.log(`从API路径 ${apiPath} 成功检查收藏状态:`, response.data);

            // 不同的API可能有不同的响应格式，做兼容处理
            if (typeof response.data.isFavorite === 'boolean') {
              return response.data.isFavorite;
            } else if (typeof response.data.status === 'boolean') {
              return response.data.status;
            } else if (typeof response.data === 'boolean') {
              return response.data;
            } else if (response.data.favorite === true || response.data.favorite === false) {
              return response.data.favorite;
            } else {
              // 如果以上都不匹配，尝试查找响应中任何可能表示布尔值的字段
              const possibleKeys = ['is_favorite', 'favorited', 'in_favorites', 'isFav'];
              for (const key of possibleKeys) {
                if (typeof response.data[key] === 'boolean') {
                  return response.data[key];
                }
              }

              // 如果没有找到布尔字段，假设状态码200表示收藏成功
              return true;
            }
          }
        } catch (error) {
          console.warn(`检查帖子收藏状态失败(路径: ${apiPath}):`, error.message);
          lastError = error;
          continue; // 继续尝试下一个路径
        }
      }

      // 所有路径都失败后的处理
      if (lastError) {
        console.error('所有API路径都无法检查收藏状态:', lastError);

        // 详细记录错误信息
        if (lastError.response) {
          console.error('错误状态码:', lastError.response.status);
          console.error('错误数据:', lastError.response.data);
        } else if (lastError.request) {
          console.error('未收到响应，请求:', lastError.request);
        } else {
          console.error('请求配置错误:', lastError.message);
        }

        this.error = lastError.response?.data?.message || '检查帖子收藏状态失败';
      }

      // 当所有API路径都失败时，返回false作为默认值
      return false;
    },

    async refreshToken(options = {}) {
      const {
        maxRetries = 1,
        timeout = 10000,
        silent = true
      } = options;

      if (!this.token) {
        console.warn('无token可刷新');
        return false;
      }

      let retryCount = 0;

      const attemptRefresh = async () => {
        try {
          if (!silent) {
            this.loading = true;
          }

          console.log(`尝试刷新token (尝试${retryCount + 1}/${maxRetries})`);

          // 添加时间戳防止缓存
          const timestamp = Date.now();

          // 设置请求控制器用于超时处理
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), timeout);

          try {
            const response = await axiosInstance.get(
              `/refresh-token`, // 正确的刷新token路径
              {
                headers: {
                  'Authorization': `Bearer ${this.token}`,
                  'Cache-Control': 'no-cache, no-store, must-revalidate',
                  'Accept': 'application/json'
                },
                params: {
                  _t: timestamp // 使用参数传递时间戳
                },
                signal: controller.signal
              }
            );

            clearTimeout(timeoutId);

            // 检查响应中是否有新token
            if (response.data && response.data.token) {
              console.log('成功获取新token');
              this.setToken(response.data.token, 2);
              return true;
            } else if (response.data && response.data.user && response.data.user.token) {
              // 兼容不同的API响应格式
              console.log('成功获取新token（用户对象中）');
              this.setToken(response.data.user.token, 2);
              return true;
            } else {
              console.warn('服务器响应成功但未返回新token');
              return false;
            }
          } catch (requestError) {
            clearTimeout(timeoutId);
            throw requestError;
          }
        } catch (error) {
          console.error('刷新token失败:', error);

          // 如果是CORS错误或网络错误，且保留现有token
          if ((error.message && error.message.includes('Network Error') ||
              error.message && error.message.includes('CORS'))) {
            console.log('CORS或网络错误，保留现有token');
            return true; // 假设token仍然有效
          }

          if (error.name === 'AbortError') {
            console.warn('刷新token请求超时');
            return true; // 超时也假设token有效，避免频繁登出
          }

          // 如果还有重试机会，继续尝试
          if (retryCount < maxRetries - 1) {
            retryCount++;
            console.log(`刷新token失败，尝试重试 ${retryCount}/${maxRetries}`);
            const delay = 1000 * retryCount;
            await new Promise(resolve => setTimeout(resolve, delay));
            return attemptRefresh();
          }

          // 如果是401错误，返回false表示token已失效
          if (error.response && error.response.status === 401) {
            return false;
          }

          // 其他错误情况下，假设token仍然有效，避免中断用户体验
          return true;
        } finally {
          if (!silent) {
            this.loading = false;
          }
        }
      };

      return attemptRefresh();
    },

    // 检查并恢复用户会话
    async checkAndRestoreSession() {
      if (!this.token) {
        console.log('无token，无法恢复会话');

        // 尝试从localStorage恢复token
        const storedToken = localStorage.getItem('token');
        if (storedToken) {
          console.log('从localStorage恢复token');
          this.token = storedToken;

          // 恢复过期时间
          const expireTime = localStorage.getItem('tokenExpireTime');
          if (expireTime) {
            this.tokenExpireTime = parseInt(expireTime);
          }
        } else {
          return false;
        }
      }

      try {
        // 先验证token格式
        if (!this.isValidToken()) {
          console.warn('token格式无效或已过期');
          this.logout();
          return false;
        }

        // 尝试从localStorage恢复用户数据
        if (!this.user) {
          const storedUser = localStorage.getItem('user');
          if (storedUser) {
            try {
              this.user = JSON.parse(storedUser);
              console.log('从localStorage恢复用户数据成功');
            } catch (e) {
              console.error('解析localStorage中的用户数据失败:', e);
            }
          }
        }

        // 尝试获取用户信息
        let user = null;
        try {
          user = await this.fetchUserProfile({
            forceRefresh: true,
            silent: true
          });
        } catch (error) {
          console.error('获取用户信息失败，但不中断会话恢复:', error);

          // 如果已有用户数据，即使获取失败也认为会话有效
          if (this.user) {
            console.log('使用现有用户数据作为回退');
            user = this.user;
          }
        }

        if (user) {
          console.log('成功恢复用户会话');
          return true;
        } else if (this.user) {
          console.log('使用localStorage中的用户数据');
          return true;
        } else {
          console.warn('恢复会话失败：未能获取用户信息');
          return false;
        }
      } catch (error) {
        console.error('恢复会话出错:', error);
        return this.user ? true : false; // 如果有用户数据，认为会话有效
      }
    }
  }
});