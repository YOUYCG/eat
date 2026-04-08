import { defineStore } from 'pinia';
import axiosInstance from '../utils/axios';

export const useSearchStore = defineStore('search', {
  state: () => ({
    searchResults: [],
    searchHistory: [],
    loading: false,
    error: null,
    totalResults: 0,
    currentPage: 1,
    pageSize: 12,
    filters: {
      query: '',
      categories: [],
      ingredients: [],
      cookingTimeMin: 0,
      cookingTimeMax: 180,
      difficulty: [],
      tastes: [],
      sortBy: 'relevance',
      sortOrder: 'desc'
    },
    availableFilters: {
      categories: [],
      ingredients: [],
      difficulties: [],
      tastes: []
    }
  }),

  getters: {
    hasMoreResults: (state) => {
      return state.totalResults > (state.currentPage * state.pageSize);
    },

    activeFiltersCount: (state) => {
      let count = 0;

      if (state.filters.query) count++;
      if (state.filters.categories.length > 0) count++;
      if (state.filters.ingredients.length > 0) count++;
      if (state.filters.difficulty.length > 0) count++;
      if (state.filters.tastes.length > 0) count++;
      if (state.filters.cookingTimeMin > 0 || state.filters.cookingTimeMax < 180) count++;

      return count;
    }
  },

  actions: {
    // 执行搜索
    async search(resetPage = true) {
      this.loading = true;
      this.error = null;

      try {
        console.log('执行搜索，重置页码:', resetPage);
        console.log('搜索过滤条件:', JSON.stringify(this.filters));

        // 如果重置页码，则从第一页开始
        if (resetPage) {
          this.currentPage = 1;
        }

        // 构建查询参数
        const params = {
          page: this.currentPage,
          limit: this.pageSize,
          sortBy: this.filters.sortBy,
          sortOrder: this.filters.sortOrder
        };

        // 添加其他过滤条件
        if (this.filters.query) {
          params.query = this.filters.query;

          // 将查询添加到搜索历史
          if (resetPage && !this.searchHistory.includes(this.filters.query)) {
            this.searchHistory.unshift(this.filters.query);
            // 限制历史记录数量
            if (this.searchHistory.length > 10) {
              this.searchHistory.pop();
            }
            // 保存到本地存储
            localStorage.setItem('searchHistory', JSON.stringify(this.searchHistory));
          }
        }

        if (this.filters.categories.length > 0) {
          params.categories = this.filters.categories.join(',');
        }

        if (this.filters.ingredients.length > 0) {
          params.ingredients = this.filters.ingredients.join(',');
        }

        if (this.filters.difficulty.length > 0) {
          params.difficulty = this.filters.difficulty.join(',');
        }

        if (this.filters.tastes.length > 0) {
          params.tastes = this.filters.tastes.join(',');
        }

        if (this.filters.cookingTimeMin > 0) {
          params.cookingTimeMin = this.filters.cookingTimeMin;
        }

        if (this.filters.cookingTimeMax < 180) {
          params.cookingTimeMax = this.filters.cookingTimeMax;
        }

        console.log('搜索参数:', params);

        // 发送请求
        const response = await axiosInstance.get(`/recipes`, { params });

        console.log('搜索结果:', response.data);
        console.log('搜索结果数量:', response.data.recipes.length);

        // 处理响应
        if (resetPage) {
          this.searchResults = response.data.recipes;
        } else {
          this.searchResults = [...this.searchResults, ...response.data.recipes];
        }

        this.totalResults = response.data.total;

        return response.data;
      } catch (error) {
        console.error('搜索失败:', error);

        // 提供更详细的错误信息
        if (error.code === 'ECONNABORTED') {
          this.error = '请求超时，请检查网络连接并重试';
        } else if (!error.response) {
          this.error = '网络连接错误，请检查网络连接并重试';
        } else {
          this.error = error.response?.data?.message || '搜索失败，请稍后重试';
        }

        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 加载更多结果
    async loadMore() {
      if (this.hasMoreResults && !this.loading) {
        this.currentPage++;
        await this.search(false);
      }
    },

    // 重置过滤器
    resetFilters() {
      this.filters = {
        query: '',
        categories: [],
        ingredients: [],
        cookingTimeMin: 0,
        cookingTimeMax: 180,
        difficulty: [],
        tastes: [],
        sortBy: 'relevance',
        sortOrder: 'desc'
      };
    },

    // 设置过滤器
    setFilter(key, value) {
      this.filters[key] = value;
    },

    // 添加或移除数组类型的过滤器值
    toggleArrayFilter(key, value) {
      const index = this.filters[key].indexOf(value);
      if (index === -1) {
        this.filters[key].push(value);
      } else {
        this.filters[key].splice(index, 1);
      }
    },

    // 获取可用的过滤选项
    async fetchAvailableFilters() {
      try {
        // 暂时使用硬编码的数据代替API请求
        const mockData = {
          categories: ['主食', '素菜', '肉类', '海鲜', '汤品', '小吃', '甜点', '饮品'],
          ingredients: ['米饭', '面条', '猪肉', '牛肉', '鸡肉', '鱼', '虾', '蔬菜', '豆腐', '鸡蛋'],
          difficulties: ['轻松上手', '小试牛刀', '得心应手', '大展身手', '大厨之道'],
          tastes: ['咸鲜', '麻辣', '酸甜', '清淡', '香辣', '鲜美', '浓郁', '五香']
        };

        this.availableFilters = mockData;
        return mockData;

        // 以下代码暂时注释掉，等后端API修复后再启用
        // const response = await axiosInstance.get(`/recipes/filters`);
        // this.availableFilters = response.data;
        // return response.data;
      } catch (error) {
        console.error('获取过滤选项失败:', error);
        throw error;
      }
    },

    // 加载搜索历史
    loadSearchHistory() {
      const history = localStorage.getItem('searchHistory');
      if (history) {
        try {
          this.searchHistory = JSON.parse(history);
        } catch (e) {
          console.error('解析搜索历史失败:', e);
          this.searchHistory = [];
        }
      }
    },

    // 清除搜索历史
    clearSearchHistory() {
      this.searchHistory = [];
      localStorage.removeItem('searchHistory');
    },

    // 初始化
    init() {
      this.loadSearchHistory();
      this.fetchAvailableFilters();
    }
  }
});