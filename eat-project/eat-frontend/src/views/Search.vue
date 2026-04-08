<template>
  <div class="search-page">
    <div class="search-header theme-card">
      <h1 class="page-title">寻找美食灵感</h1>

      <div class="search-container">
        <div class="search-bar-wrapper">
          <el-input
            v-model="searchQuery"
            placeholder="搜索食谱、食材或烹饪方法..."
            class="search-input"
            clearable
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon class="search-icon"><Search /></el-icon>
            </template>
            <template #append>
              <el-button
                @click="handleSearch"
                :loading="searchStore.loading"
                class="search-button"
              >
                搜索
              </el-button>
            </template>
          </el-input>
        </div>

        <div class="quick-filters" v-if="!searchStore.loading">
          <div class="quick-filters-header">
            <span>快速筛选:</span>
          </div>
          <div class="quick-filter-tags">
            <div
              class="quick-filter-tag"
              :class="{ active: isQuickFilterActive('素菜') }"
              @click="toggleQuickFilter('素菜')"
            >
              <span class="tag-icon">🥬</span>
              <span>素食</span>
            </div>
            <div
              class="quick-filter-tag"
              :class="{ active: isQuickFilterActive('快手菜') }"
              @click="toggleQuickFilter('快手菜')"
            >
              <span class="tag-icon">⏱️</span>
              <span>快手菜</span>
            </div>
            <div
              class="quick-filter-tag"
              :class="{ active: cookingTimeFilter <= 30 }"
              @click="setQuickTimeFilter(30)"
            >
              <span class="tag-icon">🕒</span>
              <span>30分钟内</span>
            </div>
            <div
              class="quick-filter-tag"
              :class="{ active: isQuickFilterActive('轻松上手') }"
              @click="toggleQuickFilter('轻松上手', 'difficulty')"
            >
              <span class="tag-icon">👶</span>
              <span>新手友好</span>
            </div>
            <div
              class="quick-filter-tag"
              :class="{ active: isQuickFilterActive('甜') }"
              @click="toggleQuickFilter('甜', 'tastes')"
            >
              <span class="tag-icon">🍯</span>
              <span>甜味</span>
            </div>
          </div>
        </div>

        <div class="search-history" v-if="searchStore.searchHistory.length > 0">
          <div class="history-header">
            <span>搜索历史</span>
            <el-button type="text" @click="clearHistory" class="clear-button">清除</el-button>
          </div>
          <div class="history-tags">
            <div
              v-for="(item, index) in searchStore.searchHistory"
              :key="index"
              @click="useHistoryItem(item)"
              class="history-tag"
            >
              <el-icon class="history-icon"><Clock /></el-icon>
              {{ item }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="search-content">
      <div class="filters-column">
        <AdvancedFilters
          :loading="searchStore.loading"
          @filter-applied="scrollToResults"
        />
      </div>

      <div class="results-column">
        <div class="results-header theme-card">
          <div class="results-info">
            <h2 v-if="searchStore.searchResults.length > 0" class="results-title">
              <span class="results-count">{{ searchStore.totalResults }}</span> 个美食发现
              <span v-if="searchStore.filters.query" class="search-query">
                关于 "{{ searchStore.filters.query }}"
              </span>
            </h2>
            <h2 v-else-if="!searchStore.loading && searchInitiated" class="results-title">
              没有找到匹配的结果
            </h2>
            <h2 v-else-if="!searchInitiated" class="results-title">
              请输入搜索词或使用筛选条件
            </h2>

            <div v-if="searchStore.activeFiltersCount > 0" class="active-filters">
              <span class="active-filters-label">已选筛选条件:</span>
              <div class="active-filter-tags">
                <div
                  v-for="(category, index) in searchStore.filters.categories"
                  :key="`cat-${index}`"
                  class="active-filter-tag"
                  @click="toggleQuickFilter(category)"
                >
                  {{ category }}
                  <el-icon class="remove-icon"><Close /></el-icon>
                </div>
                <div
                  v-for="(difficulty, index) in searchStore.filters.difficulty"
                  :key="`diff-${index}`"
                  class="active-filter-tag"
                  @click="toggleQuickFilter(difficulty, 'difficulty')"
                >
                  {{ difficulty }}
                  <el-icon class="remove-icon"><Close /></el-icon>
                </div>
                <div
                  v-for="(taste, index) in searchStore.filters.tastes"
                  :key="`taste-${index}`"
                  class="active-filter-tag"
                  @click="toggleQuickFilter(taste, 'tastes')"
                >
                  {{ taste }}
                  <el-icon class="remove-icon"><Close /></el-icon>
                </div>
                <div
                  v-if="searchStore.filters.cookingTimeMax < 180"
                  class="active-filter-tag"
                  @click="searchStore.setFilter('cookingTimeMax', 180); performSearch();"
                >
                  {{ searchStore.filters.cookingTimeMax }}分钟内
                  <el-icon class="remove-icon"><Close /></el-icon>
                </div>
              </div>
            </div>
          </div>

          <div class="results-actions" v-if="searchStore.searchResults.length > 0">
            <div class="sort-options">
              <span class="sort-label">
                <el-icon><Filter /></el-icon>
                排序:
              </span>
              <el-select
                v-model="sortOption"
                placeholder="排序方式"
                size="small"
                @change="updateSort"
                style="min-width: 120px;"
              >
                <el-option label="相关度" value="relevance">
                  <div class="option-with-icon">
                    <el-icon><Aim /></el-icon>
                    <span>相关度</span>
                  </div>
                </el-option>
                <el-option label="最新发布" value="createdAt">
                  <div class="option-with-icon">
                    <el-icon><Calendar /></el-icon>
                    <span>最新发布</span>
                  </div>
                </el-option>
                <el-option label="评分最高" value="averageRating">
                  <div class="option-with-icon">
                    <el-icon><Star /></el-icon>
                    <span>评分最高</span>
                  </div>
                </el-option>
                <el-option label="烹饪时间" value="cookingTime">
                  <div class="option-with-icon">
                    <el-icon><Timer /></el-icon>
                    <span>烹饪时间</span>
                  </div>
                </el-option>
              </el-select>

              <el-select
                v-model="sortDirection"
                size="small"
                @change="updateSort"
                style="min-width: 100px;"
              >
                <el-option label="降序" value="desc">
                  <div class="option-with-icon">
                    <el-icon><SortDown /></el-icon>
                    <span>降序</span>
                  </div>
                </el-option>
                <el-option label="升序" value="asc">
                  <div class="option-with-icon">
                    <el-icon><SortUp /></el-icon>
                    <span>升序</span>
                  </div>
                </el-option>
              </el-select>

              <el-button
                size="small"
                type="default"
                @click="clearAllFilters"
                class="reset-button"
                title="重置所有筛选条件"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>

            <div class="view-options">
              <el-tooltip content="网格视图" placement="top">
                <el-button
                  :type="viewMode === 'grid' ? 'primary' : 'default'"
                  size="small"
                  circle
                  @click="viewMode = 'grid'"
                >
                  <el-icon><Grid /></el-icon>
                </el-button>
              </el-tooltip>

              <el-tooltip content="列表视图" placement="top">
                <el-button
                  :type="viewMode === 'list' ? 'primary' : 'default'"
                  size="small"
                  circle
                  @click="viewMode = 'list'"
                >
                  <el-icon><List /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </div>
        </div>

        <div v-if="searchStore.loading && !loadingMore" class="loading-container">
          <div class="loading-animation">
            <div class="loading-icon"></div>
            <p class="loading-text">正在搜索美食...</p>
          </div>
          <div class="skeleton-grid">
            <div class="skeleton-card" v-for="i in 6" :key="i">
              <div class="skeleton-image"></div>
              <div class="skeleton-content">
                <div class="skeleton-title"></div>
                <div class="skeleton-text"></div>
                <div class="skeleton-text short"></div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else-if="searchStore.searchResults.length > 0"
          :class="['results-grid', viewMode === 'list' ? 'list-view' : '']"
          ref="resultsGrid"
        >
          <transition-group name="recipe-fade">
            <RecipeCard
              v-for="recipe in searchStore.searchResults"
              :key="recipe._id"
              :recipe="recipe"
              @recipe-click="viewRecipeDetails"
              :class="{ 'list-card': viewMode === 'list' }"
            />
          </transition-group>

          <div v-if="searchStore.hasMoreResults" class="load-more">
            <el-button
              @click="loadMore"
              :loading="loadingMore"
              type="primary"
              class="load-more-button"
            >
              <span>加载更多美食</span>
              <el-icon class="load-more-icon"><ArrowDown /></el-icon>
            </el-button>
          </div>
        </div>

        <div v-else-if="searchInitiated" class="no-results theme-card">
          <el-empty description="没有找到匹配的结果" :image-size="200">
            <template #image>
              <div class="empty-image">
                <el-icon :size="100" class="empty-icon"><Bowl /></el-icon>
              </div>
            </template>
          </el-empty>
          <div class="no-results-tips">
            <h3>尝试以下方法:</h3>
            <ul>
              <li>使用更简单的搜索词</li>
              <li>减少筛选条件</li>
              <li>尝试不同的食材或烹饪方式</li>
            </ul>
            <el-button type="primary" @click="clearAllFilters" class="clear-filters-button">
              清除所有筛选条件
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted, nextTick, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSearchStore } from '../stores/search';
import { useRecipeStore } from '../stores/recipe';
import { Search, Clock, Close, Grid, List, ArrowDown, Bowl, Filter, Star, Timer, Calendar, SortUp, SortDown, Aim, Refresh } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import AdvancedFilters from '../components/search/AdvancedFilters.vue';
import RecipeCard from '../components/ui/RecipeCard.vue';

export default defineComponent({
  name: 'SearchPage',
  components: {
    Search,
    Clock,
    Close,
    Grid,
    List,
    ArrowDown,
    Bowl,
    Filter,
    Star,
    Timer,
    Calendar,
    SortUp,
    SortDown,
    Aim,
    Refresh,
    AdvancedFilters,
    RecipeCard
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const searchStore = useSearchStore();
    const recipeStore = useRecipeStore();

    const searchQuery = ref('');
    const searchInitiated = ref(false);
    const loadingMore = ref(false);
    const resultsGrid = ref(null);
    const cookingTimeFilter = computed(() => searchStore.filters.cookingTimeMax);
    const viewMode = ref('grid'); // 'grid' 或 'list'
    const sortOption = ref('relevance');
    const sortDirection = ref('desc');

    // 从URL参数初始化搜索
    const initFromQuery = () => {
      const query = route.query.q || '';
      searchQuery.value = query;

      if (query) {
        searchStore.setFilter('query', query);
        performSearch();
      }

      // 初始化其他过滤器
      const categories = route.query.categories ? route.query.categories.split(',') : [];
      if (categories.length > 0) {
        searchStore.setFilter('categories', categories);
      }

      const ingredients = route.query.ingredients ? route.query.ingredients.split(',') : [];
      if (ingredients.length > 0) {
        searchStore.setFilter('ingredients', ingredients);
      }

      const difficulty = route.query.difficulty ? route.query.difficulty.split(',') : [];
      if (difficulty.length > 0) {
        searchStore.setFilter('difficulty', difficulty);
      }

      const tastes = route.query.tastes ? route.query.tastes.split(',') : [];
      if (tastes.length > 0) {
        searchStore.setFilter('tastes', tastes);
      }

      const cookingTimeMin = route.query.cookingTimeMin ? parseInt(route.query.cookingTimeMin) : 0;
      if (cookingTimeMin > 0) {
        searchStore.setFilter('cookingTimeMin', cookingTimeMin);
      }

      const cookingTimeMax = route.query.cookingTimeMax ? parseInt(route.query.cookingTimeMax) : 180;
      if (cookingTimeMax < 180) {
        searchStore.setFilter('cookingTimeMax', cookingTimeMax);
      }

      const sortBy = route.query.sortBy || 'relevance';
      searchStore.setFilter('sortBy', sortBy);

      const sortOrder = route.query.sortOrder || 'desc';
      searchStore.setFilter('sortOrder', sortOrder);

      // 如果有任何过滤器，执行搜索
      if (searchStore.activeFiltersCount > 0) {
        performSearch();
      }
    };

    // 执行搜索
    const performSearch = async () => {
      try {
        console.log('执行搜索，过滤条件:', JSON.stringify(searchStore.filters));
        await searchStore.search();
        console.log('搜索完成，结果数量:', searchStore.searchResults.length);

        // 缓存搜索结果
        if (searchStore.searchResults.length > 0) {
          recipeStore.cacheSearchResults(searchStore.searchResults);
        }

        searchInitiated.value = true;
        updateQueryParams();
      } catch (error) {
        ElMessage.error('搜索失败，请稍后再试');
        console.error('搜索失败:', error);
      }
    };

    // 处理搜索按钮点击
    const handleSearch = () => {
      searchStore.setFilter('query', searchQuery.value);
      performSearch();
    };

    // 使用历史记录项
    const useHistoryItem = (item) => {
      searchQuery.value = item;
      searchStore.setFilter('query', item);
      performSearch();
    };

    // 清除历史记录
    const clearHistory = () => {
      searchStore.clearSearchHistory();
    };

    // 加载更多结果
    const loadMore = async () => {
      loadingMore.value = true;
      try {
        await searchStore.loadMore();
      } catch (error) {
        ElMessage.error('加载更多结果失败');
        console.error('加载更多结果失败:', error);
      } finally {
        loadingMore.value = false;
      }
    };

    // 滚动到结果区域
    const scrollToResults = () => {
      nextTick(() => {
        if (resultsGrid.value) {
          resultsGrid.value.scrollIntoView({ behavior: 'smooth' });
        }
      });
    };

    // 查看食谱详情
    const viewRecipeDetails = (recipeId) => {
      if (!recipeId) {
        console.error('无效的食谱ID:', recipeId);
        ElMessage.error('无效的食谱ID');
        return;
      }

      console.log('点击食谱卡片，ID:', recipeId);

      // 确保搜索结果已缓存
      if (searchStore.searchResults.length > 0) {
        recipeStore.cacheSearchResults(searchStore.searchResults);
      }

      // 导航到详情页面
      router.push(`/recipe/${recipeId}`);
    };

    // 更新URL查询参数
    const updateQueryParams = () => {
      const query = {};

      if (searchStore.filters.query) {
        query.q = searchStore.filters.query;
      }

      if (searchStore.filters.categories.length > 0) {
        query.categories = searchStore.filters.categories.join(',');
      }

      if (searchStore.filters.ingredients.length > 0) {
        query.ingredients = searchStore.filters.ingredients.join(',');
      }

      if (searchStore.filters.difficulty.length > 0) {
        query.difficulty = searchStore.filters.difficulty.join(',');
      }

      if (searchStore.filters.tastes.length > 0) {
        query.tastes = searchStore.filters.tastes.join(',');
      }

      if (searchStore.filters.cookingTimeMin > 0) {
        query.cookingTimeMin = searchStore.filters.cookingTimeMin;
      }

      if (searchStore.filters.cookingTimeMax < 180) {
        query.cookingTimeMax = searchStore.filters.cookingTimeMax;
      }

      if (searchStore.filters.sortBy !== 'relevance') {
        query.sortBy = searchStore.filters.sortBy;
      }

      if (searchStore.filters.sortOrder !== 'desc') {
        query.sortOrder = searchStore.filters.sortOrder;
      }

      router.replace({ query });
    };

    // 监听路由变化
    watch(() => route.query, () => {
      if (route.name === 'Search') {
        initFromQuery();
      }
    }, { deep: true });

    onMounted(() => {
      // 初始化搜索存储
      searchStore.init();

      // 从URL参数初始化搜索
      initFromQuery();

      // 如果没有任何过滤器，加载所有食谱
      if (searchStore.activeFiltersCount === 0) {
        console.log('没有过滤条件，加载所有食谱');
        performSearch();
      }
    });

    // 检查快速筛选是否激活
    const isQuickFilterActive = (value, filterType = 'categories') => {
      if (filterType === 'categories') {
        return searchStore.filters.categories.includes(value);
      } else if (filterType === 'difficulty') {
        return searchStore.filters.difficulty.includes(value);
      } else if (filterType === 'tastes') {
        return searchStore.filters.tastes.includes(value);
      }
      return false;
    };

    // 切换快速筛选
    const toggleQuickFilter = (value, filterType = 'categories') => {
      searchStore.toggleArrayFilter(filterType, value);
      performSearch();
    };

    // 设置烹饪时间快速筛选
    const setQuickTimeFilter = (minutes) => {
      searchStore.setFilter('cookingTimeMax', minutes);
      performSearch();
    };

    // 更新排序选项
    const updateSort = () => {
      searchStore.setFilter('sortBy', sortOption.value);
      searchStore.setFilter('sortOrder', sortDirection.value);
      performSearch();
    };

    // 清除所有筛选条件
    const clearAllFilters = () => {
      searchStore.resetFilters();
      searchQuery.value = '';
      performSearch();
    };

    return {
      searchStore,
      searchQuery,
      searchInitiated,
      loadingMore,
      resultsGrid,
      cookingTimeFilter,
      viewMode,
      sortOption,
      sortDirection,
      handleSearch,
      useHistoryItem,
      clearHistory,
      loadMore,
      scrollToResults,
      viewRecipeDetails,
      isQuickFilterActive,
      toggleQuickFilter,
      setQuickTimeFilter,
      updateSort,
      clearAllFilters
    };
  }
});
</script>

<style scoped>
.search-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 15px;
}

.search-header {
  text-align: center;
  margin-bottom: 20px;
  padding: 30px;
  border-radius: 16px;
  background: linear-gradient(135deg, #ff8e8e 0%, #ff6b6b 100%);
  box-shadow: 0 8px 20px rgba(255, 107, 107, 0.2);
  position: relative;
  overflow: hidden;
}

.search-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: radial-gradient(circle at top right, rgba(255, 255, 255, 0.2), transparent 70%);
  pointer-events: none;
}

.page-title {
  font-size: 36px;
  margin-bottom: 24px;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  font-weight: 700;
  letter-spacing: 0.5px;
}

.search-container {
  max-width: 800px;
  margin: 0 auto;
}

.search-bar-wrapper {
  position: relative;
  margin-bottom: 20px;
  transform: translateY(0);
  transition: transform 0.3s ease;
}

.search-bar-wrapper:focus-within {
  transform: translateY(-5px);
}

.search-input {
  width: 100%;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 50px 0 0 50px;
  padding: 0 20px;
  height: 50px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border: none;
}

.search-input :deep(.el-input__inner) {
  font-size: 16px;
}

.search-input :deep(.el-input-group__append) {
  border-radius: 0 50px 50px 0;
  border: none;
}

.search-icon {
  font-size: 18px;
  color: #ff6b6b;
}

.search-button {
  height: 50px;
  padding: 0 24px;
  font-size: 16px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border: none;
  color: white;
  transition: all 0.3s ease;
}

.search-button:hover {
  background: linear-gradient(135deg, #ff5c5c 0%, #ff7f7f 100%);
  transform: translateY(-2px);
}

.quick-filters {
  margin-bottom: 20px;
}

.quick-filters-header {
  margin-bottom: 10px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
}

.quick-filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-start;
}

.quick-filter-tag {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background-color: var(--color-background-soft);
  color: white;
  border-radius: 50px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
}

.quick-filter-tag:hover {
  background-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.quick-filter-tag.active {
  background-color: white;
  color: #ff6b6b;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  font-weight: 500;
}

.tag-icon {
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-history {
  max-width: 800px;
  margin: 0 auto;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
}

.clear-button {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
}

.clear-button:hover {
  color: white;
}

.history-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-start;
}

.history-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background-color: var(--color-background-soft);
  color: white;
  border-radius: 50px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(5px);
}

.history-tag:hover {
  background-color: rgba(255, 255, 255, 0.25);
  transform: translateY(-2px);
}

.history-icon {
  font-size: 14px;
}

.search-content {
  display: grid;
  grid-template-columns: 280px 1fr; /* 减小筛选区域宽度 */
  gap: 20px; /* 减小间距 */
}

.results-header {
  margin-bottom: 20px;
  padding: 20px;
  border-radius: 12px;
  background-color: var(--color-background-soft);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.results-info {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.results-title {
  font-size: 22px;
  color: var(--el-text-color-primary);
  margin: 0;
  font-weight: 600;
}

.results-count {
  color: #ff6b6b;
  font-weight: 700;
}

.search-query {
  font-style: italic;
  color: var(--el-text-color-secondary);
  font-weight: normal;
}

.active-filters {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.active-filters-label {
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.active-filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.active-filter-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background-color: var(--color-background-soft);
  color: var(--el-text-color-regular);
  border-radius: 50px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.active-filter-tag:hover {
  background-color: var(--el-fill-color-dark);
}

.remove-icon {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.active-filter-tag:hover .remove-icon {
  color: #ff6b6b;
}

.results-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 15px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.sort-options {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
  min-width: 300px;
  background-color: var(--el-fill-color-light);
  padding: 8px 12px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.sort-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-regular);
  display: flex;
  align-items: center;
  gap: 5px;
}

.view-options {
  display: flex;
  gap: 8px;
}

.option-with-icon {
  display: flex;
  align-items: center;
  gap: 8px;
}

.option-with-icon .el-icon {
  font-size: 16px;
  color: #ff6b6b;
}

.reset-button {
  padding: 7px;
  border-radius: 4px;
  transition: all 0.3s;
}

.reset-button:hover {
  background-color: #f0f0f0;
  transform: rotate(45deg);
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  transition: all 0.3s ease;
}

.results-grid.list-view {
  grid-template-columns: 1fr;
}

.loading-container {
  margin-top: 20px;
}

.loading-animation {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 30px;
}

.loading-icon {
  width: 50px;
  height: 50px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #ff6b6b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 15px;
}

.loading-text {
  color: #666;
  font-size: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.skeleton-card {
  border-radius: 12px;
  overflow: hidden;
  background-color: var(--color-background-soft);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.skeleton-image {
  height: 180px;
  background: linear-gradient(90deg, var(--el-fill-color-light) 25%, var(--el-fill-color) 50%, var(--el-fill-color-light) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-content {
  padding: 15px;
}

.skeleton-title {
  height: 24px;
  margin-bottom: 12px;
  background: linear-gradient(90deg, var(--el-fill-color-light) 25%, var(--el-fill-color) 50%, var(--el-fill-color-light) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 4px;
}

.skeleton-text {
  height: 16px;
  margin-bottom: 8px;
  background: linear-gradient(90deg, var(--el-fill-color-light) 25%, var(--el-fill-color) 50%, var(--el-fill-color-light) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 4px;
}

.skeleton-text.short {
  width: 60%;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.load-more {
  grid-column: 1 / -1;
  text-align: center;
  margin-top: 30px;
  margin-bottom: 40px;
}

.load-more-button {
  padding: 12px 24px;
  font-size: 16px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border: none;
  color: white;
  border-radius: 50px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
}

.load-more-button:hover {
  background: linear-gradient(135deg, #ff5c5c 0%, #ff7f7f 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.2);
}

.load-more-icon {
  font-size: 16px;
  transition: transform 0.3s ease;
}

.load-more-button:hover .load-more-icon {
  transform: translateY(2px);
}

.no-results {
  text-align: center;
  margin-top: 40px;
  padding: 40px 20px;
  border-radius: 12px;
  background-color: var(--color-background-soft);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.empty-image {
  margin-bottom: 20px;
}

.empty-image img {
  max-width: 200px;
  opacity: 0.7;
}

.no-results-tips {
  max-width: 400px;
  margin: 0 auto;
  text-align: left;
}

.no-results-tips h3 {
  margin-bottom: 15px;
  color: #333;
  font-size: 18px;
}

.no-results-tips ul {
  margin-bottom: 20px;
  padding-left: 20px;
  color: #666;
}

.no-results-tips li {
  margin-bottom: 8px;
}

.clear-filters-button {
  margin-top: 10px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border: none;
  color: white;
  transition: all 0.3s ease;
}

.clear-filters-button:hover {
  background: linear-gradient(135deg, #ff5c5c 0%, #ff7f7f 100%);
  transform: translateY(-2px);
}

@media (max-width: 992px) {
  .search-content {
    grid-template-columns: 1fr;
    gap: 15px;
  }

  .filters-column {
    order: 2;
    position: sticky;
    top: 0;
    z-index: 10;
    background-color: white;
    padding: 15px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    margin-bottom: 15px;
  }

  .results-column {
    order: 1;
  }

  .results-actions {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }

  .sort-options {
    width: 100%;
    justify-content: space-between;
  }

  .view-options {
    align-self: center;
  }
}

@media (max-width: 768px) {
  .search-header {
    padding: 20px 15px;
  }

  .page-title {
    font-size: 28px;
  }

  .search-input :deep(.el-input__wrapper) {
    height: 45px;
  }

  .search-button {
    height: 45px;
    padding: 0 15px;
  }

  .quick-filter-tags {
    justify-content: center;
    flex-wrap: wrap;
  }

  .quick-filter-tag {
    padding: 6px 14px;
    font-size: 13px;
  }

  .results-grid {
    grid-template-columns: 1fr;
  }

  .skeleton-grid {
    grid-template-columns: 1fr;
  }

  .results-title {
    font-size: 20px;
  }

  .active-filter-tags {
    justify-content: center;
  }

  .sort-options {
    padding: 10px;
    flex-wrap: nowrap;
    overflow-x: auto;
    gap: 8px;
    min-width: 100%;
    justify-content: flex-start;
  }

  .sort-options::-webkit-scrollbar {
    height: 4px;
  }

  .sort-options::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.2);
    border-radius: 4px;
  }
}

@media (max-width: 480px) {
  .search-header {
    padding: 15px 10px;
  }

  .page-title {
    font-size: 24px;
    margin-bottom: 15px;
  }

  .quick-filter-tag {
    padding: 5px 10px;
    font-size: 12px;
  }

  .tag-icon {
    font-size: 16px;
  }

  .history-tag {
    padding: 4px 10px;
    font-size: 12px;
  }

  .results-header {
    padding: 15px;
  }

  .sort-label {
    white-space: nowrap;
  }

  .el-select {
    min-width: auto !important;
  }
}

/* 动画效果 */
.recipe-fade-enter-active,
.recipe-fade-leave-active {
  transition: all 0.5s ease;
}

.recipe-fade-enter-from {
  opacity: 0;
  transform: translateY(30px);
}

.recipe-fade-leave-to {
  opacity: 0;
  transform: translateY(-30px);
}

/* 确保transition-group不影响布局 */
.results-grid > .recipe-fade-move {
  transition: transform 0.5s ease;
}

/* 主题卡片悬停效果 */
.theme-card {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.theme-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
}

/* 搜索框聚焦动画 */
.search-input:focus-within :deep(.el-input__wrapper) {
  box-shadow: 0 6px 16px rgba(255, 107, 107, 0.15);
}

/* 筛选标签点击波纹效果 */
.filter-tag {
  position: relative;
  overflow: hidden;
}

.filter-tag::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 5px;
  height: 5px;
  background: rgba(255, 255, 255, 0.5);
  opacity: 0;
  border-radius: 100%;
  transform: scale(1, 1) translate(-50%, -50%);
  transform-origin: 50% 50%;
}

.filter-tag:active::after {
  animation: ripple 0.6s ease-out;
}

@keyframes ripple {
  0% {
    transform: scale(0, 0) translate(-50%, -50%);
    opacity: 0.5;
  }
  100% {
    transform: scale(20, 20) translate(-50%, -50%);
    opacity: 0;
  }
}
</style>