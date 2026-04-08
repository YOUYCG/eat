import { defineStore } from 'pinia';
import axiosInstance from '../utils/axios';

// 缓存配置
const CACHE_EXPIRATION = 30 * 60 * 1000; // 30分钟
const MAX_CACHE_SIZE = 100; // 最多缓存100个食谱

export const useRecipeStore = defineStore('recipe', {
  state: () => ({
    recipes: [],
    recommendedRecipes: [],
    currentRecipe: null,
    loading: false,
    error: null,
    pagination: {
      page: 1,
      pages: 1,
      total: 0
    },
    filters: {
      category: null,
      taste: null,
      difficulty: null,
      maxTime: null,
      search: ''
    },
    cachedRecipes: {}, // 用于缓存食谱信息
    cacheTimestamps: {}, // 用于记录缓存时间
  }),

  actions: {
    // 辅助方法：统一处理食谱步骤的格式
    formatRecipeSteps(recipe) {
      if (!recipe || !recipe.steps) {
        console.log('formatRecipeSteps: 食谱或步骤不存在');
        return recipe;
      }

      console.log('formatRecipeSteps: 处理前的步骤数据类型:', typeof recipe.steps);
      const stepsLength = recipe.steps.length;
      console.log(`formatRecipeSteps: 处理前的步骤数量: ${stepsLength}`);

      // 尝试从对象中重建字符串的辅助函数
      const rebuildStringFromObject = (obj) => {
        if (!obj || typeof obj !== 'object') return '';

        // 尝试从数字键重建字符串
        let i = 0;
        let result = '';

        while (obj[i.toString()] !== undefined) {
          result += obj[i.toString()];
          i++;
        }

        return result;
      };

      // 更强健的步骤处理逻辑
      recipe.steps = recipe.steps.map((step, index) => {
        console.log(`步骤 ${index+1} 类型:`, typeof step);

        // 如果步骤是字符串，保持不变
        if (typeof step === 'string') {
          console.log(`步骤 ${index+1} 是字符串，保持不变:`, step);
          return step;
        }
        // 如果步骤是对象且有description，保持不变
        else if (typeof step === 'object' && step.description && step.description.trim()) {
          console.log(`步骤 ${index+1} 是带description的对象，保持不变`);
          return step;
        }
        // 特殊情况1：检查是否有序号键（0, 1, 2...）的对象
        else if (typeof step === 'object' && step['0'] !== undefined) {
          const rebuiltString = rebuildStringFromObject(step);
          if (rebuiltString) {
            console.log(`步骤 ${index+1} 从序号键重建成功:`, rebuiltString);
            return rebuiltString;
          }
        }
        // 特殊情况2：检查是否有original字段
        else if (typeof step === 'object' && step.original && typeof step.original === 'object') {
          const rebuiltString = rebuildStringFromObject(step.original);
          if (rebuiltString) {
            console.log(`步骤 ${index+1} 从original字段重建成功:`, rebuiltString);
            return rebuiltString;
          }
        }

        // 默认情况：为对象添加提示信息
        if (typeof step === 'object') {
          console.log(`步骤 ${index+1} 无法重建，添加提示`);
          return {
            description: `步骤${index+1}的内容已丢失`,
            image: step.image || '',
            original: step
          };
        }

        console.log(`步骤 ${index+1} 未知类型，添加提示`);
        return `步骤${index+1}的内容已丢失`;
      });

      console.log('formatRecipeSteps: 处理后的步骤数量:', recipe.steps.length);

      return recipe;
    },

    async fetchRecipes(params = {}) {
      this.loading = true;

      try {
        const queryParams = {
          page: this.pagination.page,
          ...this.filters,
          ...params
        };

        // 移除空值
        Object.keys(queryParams).forEach(key => {
          if (queryParams[key] === null || queryParams[key] === '') {
            delete queryParams[key];
          }
        });

        const response = await axiosInstance.get(`/recipes`, { params: queryParams });

        // 处理每个食谱的步骤格式
        if (response.data.recipes && Array.isArray(response.data.recipes)) {
          response.data.recipes = response.data.recipes.map(recipe => this.formatRecipeSteps(recipe));
        }

        this.recipes = response.data.recipes;
        this.pagination = {
          page: response.data.page,
          pages: response.data.pages,
          total: response.data.total
        };

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '获取食谱列表失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchRecipeById(id) {
      this.loading = true;

      try {
        // 验证 ID 格式
        if (!id || typeof id !== 'string') {
          console.error('无效的食谱ID格式:', id);
          throw new Error('无效的食谱ID格式');
        }

        // 首先尝试从缓存中获取
        const cachedRecipe = this.getRecipeFromCache(id);
        if (cachedRecipe) {
          console.log('从缓存中获取食谱信息:', id);
          this.currentRecipe = cachedRecipe;
          return cachedRecipe;
        }

        // 如果缓存中没有，则从后端获取
        console.log('从后端获取食谱信息:', id);
        const response = await axiosInstance.get(`/recipes/${id}`);

        // 处理食谱步骤格式
        if (response.data) {
          response.data = this.formatRecipeSteps(response.data);
          console.log('步骤格式化后的数据 (详细):', JSON.parse(JSON.stringify(response.data.steps)));
        }

        this.currentRecipe = response.data;

        // 将获取到的食谱信息缓存起来
        const now = Date.now();
        this.cachedRecipes[id] = response.data;
        this.cacheTimestamps[id] = now;

        // 如果缓存大小超过限制，清理最旧的缓存
        this.limitCacheSize();

        return response.data;
      } catch (error) {
        console.error('获取食谱详情失败:', error);
        this.error = error.response?.data?.message || '获取食谱详情失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async getRecommendations(preferences = {}) {
      this.loading = true;

      try {
        // 清空之前的推荐结果
        this.recommendedRecipes = [];

        // 添加时间戳参数，避免缓存
        const timestamp = new Date().getTime();
        const params = {
          ...preferences,
          _t: timestamp
        };

        // 移除空值
        Object.keys(params).forEach(key => {
          if (params[key] === null || params[key] === '' ||
              (Array.isArray(params[key]) && params[key].length === 0)) {
            delete params[key];
          }
        });

        const response = await axiosInstance.get(`/recipes/recommend`, {
          params: params
        });

        // 处理每个食谱的步骤格式
        if (response.data && Array.isArray(response.data)) {
          response.data = response.data.map(recipe => this.formatRecipeSteps(recipe));
        }

        this.recommendedRecipes = response.data;
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '获取推荐失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async rateRecipe(recipeId, rating, comment, token) {
      if (!token) return;

      try {
        const response = await axiosInstance.post(
          `/recipes/${recipeId}/rate`,
          { rating, comment },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // 更新当前食谱的评分
        if (this.currentRecipe && this.currentRecipe._id === recipeId) {
          this.currentRecipe = response.data.recipe;
        }

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '评分失败';
        throw error;
      }
    },

    setFilters(filters) {
      this.filters = { ...this.filters, ...filters };
      this.pagination.page = 1; // 重置页码
    },

    clearFilters() {
      this.filters = {
        category: null,
        taste: null,
        difficulty: null,
        maxTime: null,
        search: ''
      };
    },

    // 新增方法：清空食谱列表
    clearRecipes() {
      this.recipes = [];
      this.pagination = {
        page: 1,
        pages: 1,
        total: 0
      };
    },

    // 新增方法：将推荐结果设置为当前食谱列表
    setRecipesFromRecommendations() {
      this.recipes = [...this.recommendedRecipes];
      this.pagination = {
        page: 1,
        pages: 1,
        total: this.recommendedRecipes.length
      };
    },

    // 缓存搜索结果
    cacheSearchResults(recipes) {
      if (!recipes || !Array.isArray(recipes)) {
        console.warn('尝试缓存无效的搜索结果:', recipes);
        return;
      }

      console.log('缓存搜索结果:', recipes.length, '个食谱');

      // 清理过期缓存
      this.cleanCache();

      // 缓存新的搜索结果
      const now = Date.now();
      recipes.forEach(recipe => {
        if (recipe && recipe._id) {
          this.cachedRecipes[recipe._id] = recipe;
          this.cacheTimestamps[recipe._id] = now;
        }
      });

      // 如果缓存大小超过限制，清理最旧的缓存
      this.limitCacheSize();
    },

    // 创建食谱
    async createRecipe(formData) {
      this.loading = true;

      try {
        console.log('创建食谱请求');

        // 获取认证令牌
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('请先登录后再创建食谱');
        }

        // 发送请求
        const response = await axiosInstance.post(
          `/recipes`,
          formData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        console.log('食谱创建成功:', response.data);

        // 更新缓存
        if (response.data.recipe) {
          const now = Date.now();
          this.cachedRecipes[response.data.recipe._id] = response.data.recipe;
          this.cacheTimestamps[response.data.recipe._id] = now;

          // 如果缓存大小超过限制，清理最旧的缓存
          this.limitCacheSize();
        }

        return response.data.recipe;
      } catch (error) {
        console.error('创建食谱失败:', error);
        this.error = error.response?.data?.message || '创建食谱失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 更新食谱
    async updateRecipe(recipeId, formData) {
      this.loading = true;

      try {
        console.log(`更新食谱请求, ID: ${recipeId}`);

        // 获取认证令牌
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('请先登录后再更新食谱');
        }

        // 发送请求
        const response = await axiosInstance.put(
          `/recipes/${recipeId}`,
          formData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        console.log('食谱更新成功:', response.data);

        // 更新缓存和当前食谱
        if (response.data.recipe) {
          const now = Date.now();
          this.cachedRecipes[response.data.recipe._id] = response.data.recipe;
          this.cacheTimestamps[response.data.recipe._id] = now;

          if (this.currentRecipe && this.currentRecipe._id === response.data.recipe._id) {
            this.currentRecipe = response.data.recipe;
          }
        }

        return response.data.recipe;
      } catch (error) {
        console.error('更新食谱失败:', error);
        this.error = error.response?.data?.message || '更新食谱失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 从缓存中获取食谱信息
    getRecipeFromCache(recipeId) {
      if (!recipeId) {
        console.warn('尝试从缓存中获取无效的食谱ID:', recipeId);
        return null;
      }

      const recipe = this.cachedRecipes[recipeId];
      const timestamp = this.cacheTimestamps[recipeId];

      // 检查缓存是否存在且未过期
      if (recipe && timestamp && Date.now() - timestamp < CACHE_EXPIRATION) {
        console.log('从缓存中找到食谱:', recipeId);
        return recipe;
      }

      // 如果缓存不存在或已过期，删除缓存
      if (recipe) {
        console.log('缓存已过期，删除缓存:', recipeId);
        delete this.cachedRecipes[recipeId];
        delete this.cacheTimestamps[recipeId];
      } else {
        console.log('缓存中没有找到食谱:', recipeId);
      }

      return null;
    },

    // 清理过期缓存
    cleanCache() {
      const now = Date.now();
      Object.keys(this.cacheTimestamps).forEach(id => {
        if (now - this.cacheTimestamps[id] > CACHE_EXPIRATION) {
          delete this.cachedRecipes[id];
          delete this.cacheTimestamps[id];
        }
      });
    },

    // 限制缓存大小
    limitCacheSize() {
      const ids = Object.keys(this.cacheTimestamps);
      if (ids.length <= MAX_CACHE_SIZE) {
        return;
      }

      // 按时间戳排序，删除最旧的缓存
      const sortedIds = ids.sort((a, b) => this.cacheTimestamps[a] - this.cacheTimestamps[b]);
      const idsToRemove = sortedIds.slice(0, ids.length - MAX_CACHE_SIZE);

      idsToRemove.forEach(id => {
        delete this.cachedRecipes[id];
        delete this.cacheTimestamps[id];
      });

      console.log(`清理了 ${idsToRemove.length} 个过期缓存`);
    }
  }
});