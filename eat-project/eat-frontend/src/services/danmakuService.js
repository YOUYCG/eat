import axios from 'axios';
import { API_URL } from '../config';

/**
 * 弹幕服务类，用于处理弹幕的保存和获取
 */
class DanmakuService {
  constructor() {
    // 弹幕缓存
    this.danmakuCache = {
      // 格式: { postId_videoIndex: { data: [...], timestamp: Date, expiresAt: Date } }
    };

    // 缓存过期时间（毫秒）
    this.cacheExpiration = 60 * 1000; // 1分钟
  }
  /**
   * 获取视频的所有弹幕
   * @param {string} postId - 帖子ID
   * @param {number} videoIndex - 视频索引
   * @param {boolean} forceRefresh - 是否强制刷新缓存
   * @returns {Promise<Array>} - 弹幕数组
   */
  async getDanmakus(postId, videoIndex, forceRefresh = false) {
    try {
      // 缓存键
      const cacheKey = `${postId}_${videoIndex}`;

      // 检查缓存是否有效
      const now = new Date();
      const cachedData = this.danmakuCache[cacheKey];

      if (!forceRefresh && cachedData && cachedData.expiresAt > now) {
        console.log(`使用缓存的弹幕数据，缓存键: ${cacheKey}`);
        return cachedData.data;
      }

      // 如果缓存无效或强制刷新，从服务器获取数据
      console.log(`从服务器获取弹幕数据，缓存键: ${cacheKey}`);
      const response = await axios.get(`${API_URL}/danmakus`, {
        params: { postId, videoIndex },
        withCredentials: true
      });

      // 更新缓存
      const expiresAt = new Date(now.getTime() + this.cacheExpiration);
      this.danmakuCache[cacheKey] = {
        data: response.data,
        timestamp: now,
        expiresAt: expiresAt
      };

      console.log(`弹幕数据已缓存，过期时间: ${expiresAt.toISOString()}`);

      return response.data;
    } catch (error) {
      console.error('获取弹幕失败:', error);

      // 如果请求失败但有缓存，返回过期的缓存数据
      const cacheKey = `${postId}_${videoIndex}`;
      const cachedData = this.danmakuCache[cacheKey];

      if (cachedData) {
        console.log(`请求失败，使用过期的缓存数据，缓存键: ${cacheKey}`);
        return cachedData.data;
      }

      return [];
    }
  }

  /**
   * 尝试刷新用户token
   * @private
   * @returns {Promise<boolean>} - 刷新是否成功
   */
  async _refreshUserToken() {
    try {
      console.log('尝试刷新用户token...');
      const token = localStorage.getItem('token');

      if (!token) {
        console.error('未找到认证令牌，无法刷新');
        return false;
      }

      // 使用现有token请求用户信息
      const response = await axios.get(`${API_URL}/users/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data && response.status === 200) {
        console.log('用户信息刷新成功:', response.data);

        // 检查是否返回了新的token
        if (response.data.token) {
          console.log('服务器返回了新token，进行更新');
          localStorage.setItem('token', response.data.token);
        }

        return true;
      } else {
        console.log('刷新请求成功但未返回有效数据');
        return false;
      }
    } catch (error) {
      console.error('刷新用户token失败:', error);

      // 如果是401错误，清除无效的token
      if (error.response && error.response.status === 401) {
        console.warn('认证无效，清除本地token');
        localStorage.removeItem('token');
      }

      return false;
    }
  }

  /**
   * 保存弹幕到服务器
   * @param {string} postId - 帖子ID
   * @param {number} videoIndex - 视频索引
   * @param {Object} danmaku - 弹幕数据
   * @param {Object} userStore - 用户存储对象
   * @returns {Promise<Object>} - 保存结果
   */
  async saveDanmaku(postId, videoIndex, danmaku, userStore = null) {
    let retryCount = 0;
    const MAX_RETRIES = 3; // 增加最大重试次数从2到3

    const attemptSave = async () => {
      try {
        // 获取认证令牌 - 优先从store获取
        let token = null;
        if (userStore && userStore.token) {
          token = userStore.token;
          console.log('从用户store获取到token');
        } else {
          token = localStorage.getItem('token');
          console.log('从localStorage获取到token');
        }

        console.log('准备发送弹幕到服务器:', { postId, videoIndex, danmaku });
        console.log('认证令牌状态:', token ? '存在' : '不存在');

        if (!token) {
          console.error('未找到认证令牌，请重新登录');
          return Promise.reject({
            response: {
              status: 401,
              data: { message: '未提供认证令牌，请重新登录', refreshRequired: true }
            }
          });
        }

        // 在发送请求前先尝试刷新token，确保token有效
        if (userStore) {
          try {
            console.log('预先刷新token，确保token有效');

            // 优先使用专门的refreshToken方法
            if (typeof userStore.refreshToken === 'function') {
              console.log('使用专门的refreshToken方法刷新token');
              const refreshResult = await userStore.refreshToken({
                maxRetries: 2,
                timeout: 5000 // 5秒超时，比fetchUserProfile更快
              });

              if (refreshResult) {
                console.log('token刷新成功');
                // 使用最新的token
                token = userStore.token;
              } else {
                console.warn('token刷新失败，但将继续尝试使用现有token');
              }
            }
            // 如果没有refreshToken方法，回退到使用fetchUserProfile
            else if (typeof userStore.fetchUserProfile === 'function') {
              console.log('未找到refreshToken方法，回退到使用fetchUserProfile');
              // 设置超时，避免长时间等待
              const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('刷新用户信息超时')), 8000);
              });

              // 使用Promise.race确保不会无限等待
              await Promise.race([
                userStore.fetchUserProfile(),
                timeoutPromise
              ]);

              console.log('用户信息刷新成功');
              // 使用最新的token
              token = userStore.token;
            }
          } catch (err) {
            console.warn('预先刷新token失败，将使用现有token:', err.message);
            // 如果是超时错误，尝试继续使用现有token
            if (err.message === '刷新用户信息超时' || err.message === '刷新token超时') {
              console.warn('刷新token超时，将使用现有token');
            }
            // 如果刷新失败但不是401错误，继续使用现有token
            else if (err.response && err.response.status === 401) {
              console.error('认证已失效，无法发送弹幕');
              return Promise.reject({
                response: {
                  status: 401,
                  data: {
                    message: '登录已过期，请重新登录后再发送弹幕',
                    refreshRequired: true,
                    tokenExpired: true
                  }
                }
              });
            }
          }
        }

        // 设置请求头
        const config = {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          withCredentials: true
        };

        console.log('完整请求配置:', {
          url: `${API_URL}/danmakus`,
          headers: config.headers,
          withCredentials: config.withCredentials
        });

        const payload = {
          postId,
          videoIndex,
          danmaku: {
            ...danmaku,
            createdAt: new Date().toISOString()
          }
        };

        console.log('发送POST请求，数据:', JSON.stringify(payload));

        const response = await axios.post(`${API_URL}/danmakus`, payload, config);

        console.log('弹幕保存成功, 响应:', response.data);
        return response.data;
      } catch (error) {
        console.error('保存弹幕失败:', error);

        // 详细记录错误信息
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误详情:', error.response.data);

          // 特殊处理认证错误
          if (error.response.status === 401) {
            console.log('发送弹幕时遇到401认证错误，详细信息:', error.response.data);

            // 如果有userStore且未超过重试次数，尝试刷新token并重试
            if (userStore && retryCount < MAX_RETRIES) {
              console.log(`认证失败，尝试刷新token并重试 (${retryCount + 1}/${MAX_RETRIES})`);
              retryCount++;

              try {
                let refreshSuccess = false;

                // 优先使用专门的refreshToken方法
                if (typeof userStore.refreshToken === 'function') {
                  console.log('使用专门的refreshToken方法刷新token');
                  refreshSuccess = await userStore.refreshToken({
                    maxRetries: 1, // 在重试过程中只尝试一次
                    timeout: 5000  // 5秒超时
                  });
                }
                // 如果没有refreshToken方法或刷新失败，回退到使用fetchUserProfile
                else if (typeof userStore.fetchUserProfile === 'function' && !refreshSuccess) {
                  console.log('未找到refreshToken方法或刷新失败，回退到使用fetchUserProfile');
                  // 设置超时，避免长时间等待
                  const timeoutPromise = new Promise((_, reject) => {
                    setTimeout(() => reject(new Error('重试刷新用户信息超时')), 5000); // 减少超时时间
                  });

                  // 使用Promise.race确保不会无限等待
                  await Promise.race([
                    userStore.fetchUserProfile(),
                    timeoutPromise
                  ]);

                  refreshSuccess = true;
                }

                if (refreshSuccess) {
                  console.log('刷新token成功，准备重试发送弹幕');
                  return await attemptSave(); // 递归调用自身重试
                } else {
                  console.error('刷新token失败，无法重试');
                  return Promise.reject({
                    response: {
                      status: 401,
                      data: {
                        message: '登录状态刷新失败，请重新登录后再发送弹幕',
                        refreshRequired: true,
                        tokenExpired: true
                      }
                    }
                  });
                }
              } catch (refreshError) {
                console.error('刷新token失败，无法重试:', refreshError);

                // 如果是超时错误
                if (refreshError.message === '重试刷新用户信息超时' || refreshError.message === '刷新token超时') {
                  console.warn('刷新token超时，返回错误信息');
                  return Promise.reject({
                    response: {
                      status: 401,
                      data: {
                        message: '验证登录状态超时，请重新登录后再发送弹幕',
                        refreshRequired: true,
                        tokenExpired: true
                      }
                    }
                  });
                }
                // 如果刷新失败是因为401，返回特殊错误对象
                else if (refreshError.response && refreshError.response.status === 401) {
                  return Promise.reject({
                    response: {
                      status: 401,
                      data: {
                        message: '登录已过期，请重新登录后再发送弹幕',
                        refreshRequired: true,
                        tokenExpired: true
                      }
                    }
                  });
                }

                throw error; // 抛出原始错误
              }
            } else {
              console.error('认证失败，无法重试或超过重试次数');
              // 返回特殊错误对象，表明需要重新登录但不应立即登出
              return Promise.reject({
                response: {
                  status: 401,
                  data: {
                    message: '登录状态已失效，请重新登录',
                    refreshRequired: true,
                    tokenExpired: true,
                    noAutoLogout: true // 标记不要自动登出
                  }
                }
              });
            }
          }
        }

        throw error;
      }
    };

    return attemptSave();
  }

  /**
   * 批量获取多个视频的弹幕
   * @param {string} postId - 帖子ID
   * @param {boolean} forceRefresh - 是否强制刷新缓存
   * @returns {Promise<Object>} - 各视频的弹幕数据，格式为 {videoIndex: [danmakus]}
   */
  async getAllDanmakusForPost(postId, forceRefresh = false) {
    try {
      // 缓存键
      const cacheKey = `${postId}_all`;

      // 检查缓存是否有效
      const now = new Date();
      const cachedData = this.danmakuCache[cacheKey];

      if (!forceRefresh && cachedData && cachedData.expiresAt > now) {
        console.log(`使用缓存的所有弹幕数据，缓存键: ${cacheKey}`);
        return cachedData.data;
      }

      // 如果缓存无效或强制刷新，从服务器获取数据
      console.log(`从服务器获取所有弹幕数据，缓存键: ${cacheKey}`);
      const response = await axios.get(`${API_URL}/danmakus/all`, {
        params: { postId },
        withCredentials: true
      });

      // 更新缓存
      const expiresAt = new Date(now.getTime() + this.cacheExpiration);
      this.danmakuCache[cacheKey] = {
        data: response.data,
        timestamp: now,
        expiresAt: expiresAt
      };

      console.log(`所有弹幕数据已缓存，过期时间: ${expiresAt.toISOString()}`);

      return response.data;
    } catch (error) {
      console.error('获取所有弹幕失败:', error);

      // 如果请求失败但有缓存，返回过期的缓存数据
      const cacheKey = `${postId}_all`;
      const cachedData = this.danmakuCache[cacheKey];

      if (cachedData) {
        console.log(`请求失败，使用过期的缓存数据，缓存键: ${cacheKey}`);
        return cachedData.data;
      }

      return {};
    }
  }

  /**
   * 根据时间点获取弹幕
   * @param {string} postId - 帖子ID
   * @param {number} videoIndex - 视频索引
   * @param {number} time - 时间点(秒)
   * @param {number} range - 时间范围(秒)
   * @param {boolean} forceRefresh - 是否强制刷新缓存
   * @returns {Promise<Array>} - 对应时间点的弹幕
   */
  async getDanmakusByTime(postId, videoIndex, time, range = 5, forceRefresh = false) {
    try {
      // 尝试从完整弹幕缓存中获取数据
      const cacheKey = `${postId}_${videoIndex}`;
      const now = new Date();
      const cachedData = this.danmakuCache[cacheKey];

      // 如果有完整弹幕缓存，直接在前端过滤时间点弹幕
      if (!forceRefresh && cachedData && cachedData.expiresAt > now) {
        console.log(`使用缓存数据过滤时间点弹幕，缓存键: ${cacheKey}, 时间点: ${time}秒, 范围: ${range}秒`);

        // 过滤出指定时间范围内的弹幕
        const filteredDanmakus = cachedData.data.filter(danmaku => {
          const danmakuTime = danmaku.time || 0;
          return danmakuTime >= time - range && danmakuTime <= time + range;
        });

        return filteredDanmakus;
      }

      // 如果没有缓存或强制刷新，从服务器获取数据
      console.log(`从服务器获取时间点弹幕，时间点: ${time}秒, 范围: ${range}秒`);
      const response = await axios.get(`${API_URL}/danmakus/time`, {
        params: { postId, videoIndex, time, range },
        withCredentials: true
      });

      return response.data;
    } catch (error) {
      console.error('获取时间点弹幕失败:', error);
      return [];
    }
  }

  /**
   * 获取指定时间戳之后的新弹幕
   * @param {string} postId - 帖子ID
   * @param {number} videoIndex - 视频索引
   * @param {string} timestamp - ISO格式的时间戳
   * @returns {Promise<Array>} - 新弹幕数组
   */
  async getNewDanmakus(postId, videoIndex, timestamp) {
    try {
      // 由于后端可能没有专门的API，我们使用现有的API并在前端过滤
      // 这里强制刷新缓存，确保获取最新的弹幕
      const allDanmakus = await this.getDanmakus(postId, videoIndex, true);

      // 将时间戳转换为Date对象
      const timestampDate = new Date(timestamp);

      // 过滤出时间戳之后的弹幕
      const newDanmakus = allDanmakus.filter(danmaku => {
        if (!danmaku.createdAt) return false;
        const danmakuDate = new Date(danmaku.createdAt);
        return danmakuDate > timestampDate;
      });

      console.log(`获取到${newDanmakus.length}条新弹幕，时间戳: ${timestamp}`);

      return newDanmakus;
    } catch (error) {
      console.error('获取新弹幕失败:', error);
      return [];
    }
  }
}

export default new DanmakuService();