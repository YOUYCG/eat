<template>
  <div class="recommend-page">
    <h1 class="page-title">美食推荐</h1>

    <div class="filter-section">
      <div class="filter-content">
        <el-form :model="filters" label-position="top" class="filter-form">
          <div class="filter-grid">
            <div class="filter-item">
              <div class="filter-label">饮食分类</div>
              <div class="filter-control">
                <div class="filter-icon-box">🥗</div>
                <el-select
                  v-model="filters.category"
                  placeholder="选择分类"
                  clearable
                  class="custom-select"
                >
                  <el-option v-for="item in categories" :key="item" :label="item" :value="item" />
                </el-select>
              </div>
            </div>

            <div class="filter-item">
              <div class="filter-label">口味</div>
              <div class="filter-control">
                <div class="filter-icon-box">🌶️</div>
                <el-select
                  v-model="filters.taste"
                  placeholder="选择口味"
                  clearable
                  class="custom-select"
                >
                  <el-option v-for="item in tastes" :key="item" :label="item" :value="item" />
                </el-select>
              </div>
            </div>

            <div class="filter-item">
              <div class="filter-label">难度</div>
              <div class="filter-control">
                <div class="filter-icon-box">👨‍🍳</div>
                <el-select
                  v-model="filters.difficulty"
                  placeholder="选择难度"
                  clearable
                  class="custom-select"
                >
                  <el-option v-for="item in difficulties" :key="item" :label="item" :value="item" />
                </el-select>
              </div>
            </div>

            <div class="filter-item">
              <div class="filter-label">最长烹饪时间</div>
              <div class="filter-control time-control">
                <div class="time-value">{{ filters.maxTime }} 分钟</div>
                <el-slider
                  v-model="filters.maxTime"
                  :min="5"
                  :max="120"
                  :step="5"
                  :show-stops="false"
                  class="custom-slider"
                />
              </div>
            </div>
          </div>

          <div class="search-row">
            <div class="filter-icon-box search-icon-box">🔍</div>
            <el-input
              v-model="filters.search"
              placeholder="搜索食谱名称或描述"
              clearable
              class="search-input"
            />
          </div>

          <div class="filter-buttons">
            <el-button
              type="primary"
              @click="applyFilters"
              :loading="loading"
              class="action-button apply-button"
            >
              <i class="button-icon">✓</i>
              <strong>应用筛选</strong>
            </el-button>

            <el-button
              @click="clearFilters"
              class="action-button clear-button"
            >
              <i class="button-icon">↺</i>
              <strong>清除筛选</strong>
            </el-button>

            <el-button
              type="success"
              @click="getRecommendations"
              :loading="recommendLoading"
              class="action-button recommend-button"
            >
              <i class="button-icon">✨</i>
              <span class="recommend-text">获取推荐</span>
            </el-button>
          </div>
        </el-form>
      </div>
    </div>

    <div v-if="recommendLoading" class="loading-container">
      <div class="loading-message">
        <el-icon class="loading-icon"><loading /></el-icon>
        <span>正在获取推荐食谱...</span>
      </div>
      <el-skeleton :rows="5" animated />
      <el-skeleton :rows="5" animated />
      <el-skeleton :rows="5" animated />
    </div>

    <div v-else-if="loading" class="loading-container">
      <el-skeleton :rows="5" animated />
      <el-skeleton :rows="5" animated />
      <el-skeleton :rows="5" animated />
    </div>

    <div v-else-if="recipes.length === 0" class="empty-state">
      <el-empty description="没有找到符合条件的食谱" />
    </div>

    <div v-else class="recipes-grid">
      <RecipeCard
        v-for="recipe in recipes"
        :key="recipe._id"
        :recipe="recipe"
        @recipe-click="viewRecipeDetails"
      />
    </div>

    <div class="pagination-container" v-if="pagination.total > 0">
      <el-pagination
        v-model:current-page="pagination.page"
        :page-size="10"
        layout="prev, pager, next"
        :total="pagination.total"
        @current-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useRecipeStore } from '../stores/recipe';
import { ElMessage } from 'element-plus';
import { Loading } from '@element-plus/icons-vue';
import RecipeCard from '../components/ui/RecipeCard.vue';

export default defineComponent({
  name: 'RecommendPage',
  components: {
    Loading,
    RecipeCard
  },
  setup() {
    const router = useRouter();
    const recipeStore = useRecipeStore();

    const loading = ref(false);
    const recommendLoading = ref(false);

    const categories = [
      '素菜', '荤菜', '水产', '早餐', '主食', '汤与粥', '饮料', '甜品', '酱料'
    ];

    const tastes = [
      '甜', '咸', '酸', '苦', '鲜', '辛', '鲜香', '醇厚', '烟熏', '发酵'
    ];

    const difficulties = [
      '轻松上手', '小试牛刀', '得心应手', '大展身手', '大厨之道'
    ];

    const filters = reactive({
      category: null,
      taste: null,
      difficulty: null,
      maxTime: 60,
      search: ''
    });

    const pagination = reactive({
      page: 1,
      pages: 1,
      total: 0
    });

    const recipes = computed(() => recipeStore.recipes);

    onMounted(async () => {
      await fetchRecipes();
    });

    const fetchRecipes = async () => {
      loading.value = true;

      try {
        await recipeStore.fetchRecipes({
          page: pagination.page,
          ...filters
        });

        pagination.pages = recipeStore.pagination.pages;
        pagination.total = recipeStore.pagination.total;
      } catch (error) {
        console.error('Failed to fetch recipes:', error);
        ElMessage.error('获取食谱列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    const applyFilters = async () => {
      pagination.page = 1;
      recipeStore.setFilters(filters);
      await fetchRecipes();
    };

    const clearFilters = () => {
      Object.assign(filters, {
        category: null,
        taste: null,
        difficulty: null,
        maxTime: 60,
        search: ''
      });

      recipeStore.clearFilters();
      fetchRecipes();
    };

    const getRecommendations = async () => {
      recommendLoading.value = true;

      try {
        // 清空当前食谱列表，显示加载状态
        recipeStore.clearRecipes();

        // 添加时间戳参数，避免缓存
        const timestamp = new Date().getTime();

        // 获取推荐
        await recipeStore.getRecommendations({
          dietaryPreferences: filters.category ? [filters.category] : [],
          tastePreferences: filters.taste ? [filters.taste] : [],
          cookingDifficulty: filters.difficulty,
          cookingTime: filters.maxTime,
          _t: timestamp // 添加时间戳参数
        });

        // 更新食谱列表
        recipeStore.setRecipesFromRecommendations();

        // 显示成功消息
        ElMessage.success('已为您推荐新的食谱');

        // 更新分页信息
        pagination.page = 1;
        pagination.total = recipeStore.recipes.length;
        pagination.pages = 1;
      } catch (error) {
        console.error('Failed to get recommendations:', error);
        ElMessage.error('获取推荐失败，请稍后再试');
      } finally {
        recommendLoading.value = false;
      }
    };

    const handlePageChange = (page) => {
      pagination.page = page;
      fetchRecipes();
    };

    const viewRecipeDetails = (recipeId) => {
      router.push(`/recipe/${recipeId}`);
    };

    return {
      loading,
      recommendLoading,
      categories,
      tastes,
      difficulties,
      filters,
      pagination,
      recipes,
      applyFilters,
      clearFilters,
      getRecommendations,
      handlePageChange,
      viewRecipeDetails
    };
  }
});
</script>

<style scoped>
.recommend-page {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  text-align: center;
  position: relative;
}

.page-title::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 3px;
  background: linear-gradient(90deg, #ff6b6b, #ff9e7d);
  border-radius: 3px;
}

.filter-section {
  background-color: var(--color-background-soft);
  padding: 16px;
  border-radius: 12px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.filter-section:hover {
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
}

.filter-content {
  width: 100%;
}

.filter-form {
  width: 100%;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.filter-label {
  font-weight: 600;
  color: #333;
  font-size: 16px;
  margin-bottom: 8px;
}

.filter-control {
  display: flex;
  align-items: center;
  width: 100%;
  position: relative;
}

.filter-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background-color: #f5f5f5;
  border-radius: 8px;
  margin-right: 8px;
  font-size: 18px;
  flex-shrink: 0;
}

.custom-select {
  flex-grow: 1;
}

.custom-select :deep(.el-input__wrapper) {
  border-radius: 8px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  height: 36px;
}

.custom-select :deep(.el-input__wrapper:hover) {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.custom-select :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #ff6b6b inset;
}

.time-control {
  flex-direction: column;
  align-items: flex-start;
}

.time-value {
  font-weight: 600;
  color: #ff6b6b;
  font-size: 16px;
  margin: 8px 0;
  align-self: center;
}

.custom-slider {
  width: 100%;
  margin-top: 4px;
}

.custom-slider :deep(.el-slider__runway) {
  height: 8px;
  background-color: #f0f0f0;
  border-radius: 4px;
}

.custom-slider :deep(.el-slider__bar) {
  height: 8px;
  background: linear-gradient(90deg, #ff6b6b, #ff9e7d);
  border-radius: 4px;
}

.custom-slider :deep(.el-slider__button) {
  width: 20px;
  height: 20px;
  border: 2px solid #ff6b6b;
  background-color: white;
  transition: transform 0.2s ease;
}

.custom-slider :deep(.el-slider__button:hover) {
  transform: scale(1.1);
}

.search-row {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  width: 100%;
}

.search-icon-box {
  background-color: #f5f5f5;
}

.search-input {
  flex-grow: 1;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 8px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  height: 36px;
}

.search-input :deep(.el-input__wrapper:hover) {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.search-input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #ff6b6b inset;
}

.filter-buttons {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.action-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.3s ease;
  min-width: 110px;
  height: 40px;
  font-size: 16px;
  letter-spacing: 0.5px;
}

.button-icon {
  margin-right: 8px;
  font-size: 18px;
}

.apply-button {
  background: linear-gradient(135deg, #ff6b6b, #ff9e7d);
  border: none;
  color: white;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.apply-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
}

.clear-button {
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  color: #555;
  font-weight: 500;
}

.clear-button:hover {
  background-color: #e8e8e8;
  color: #333;
}

.recommend-button {
  background: linear-gradient(135deg, #e83c3c, #ff5252);
  border: none;
  color: #ffffff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  box-shadow: 0 2px 6px rgba(255, 82, 82, 0.3);
  font-weight: 700;
  letter-spacing: 1px;
}

.recommend-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 82, 82, 0.4);
}

.recommend-text {
  font-weight: 700;
  font-size: 17px;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: inherit;
}

.loading-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.loading-message {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 20px;
  color: #409EFF;
  font-size: 18px;
}

.loading-icon {
  font-size: 24px;
  animation: rotate 1.5s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-state {
  padding: 40px 0;
  text-align: center;
}

.recipes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

/* 食谱卡片样式已移至RecipeCard组件 */

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

@media (max-width: 1200px) {
  .filter-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .recommend-page {
    gap: 20px;
  }

  .page-title {
    font-size: 24px;
    margin-bottom: 10px;
  }

  .page-title::after {
    width: 50px;
    height: 2px;
    bottom: -8px;
  }

  .filter-section {
    padding: 12px;
    border-radius: 8px;
  }

  .filter-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .filter-item {
    margin-bottom: 4px;
  }

  .filter-label {
    font-size: 15px;
    margin-bottom: 6px;
  }

  .filter-control {
    flex-wrap: nowrap;
  }

  .filter-icon-box {
    width: 32px;
    height: 32px;
    font-size: 16px;
    margin-right: 6px;
  }

  .time-value {
    font-size: 15px;
    margin: 6px 0;
  }

  .custom-select :deep(.el-input__wrapper),
  .search-input :deep(.el-input__wrapper) {
    height: 36px;
  }

  .filter-buttons {
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
  }

  .action-button {
    width: 100%;
    height: 44px;
    font-size: 15px;
  }

  /* 增大触摸目标 */
  .button-icon {
    font-size: 20px;
  }

  /* 优化食谱卡片网格 */
  .recipes-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 16px;
  }

  /* 优化分页控件 */
  .pagination-container {
    margin-top: 16px;
  }

  .pagination-container :deep(.el-pagination) {
    justify-content: center;
    flex-wrap: wrap;
  }

  .pagination-container :deep(.el-pagination .el-pager li) {
    min-width: 32px;
    height: 32px;
    line-height: 32px;
  }
}

/* 小屏幕手机优化 */
@media (max-width: 480px) {
  .recommend-page {
    padding: 0 8px;
  }

  .page-title {
    font-size: 22px;
  }

  .recipes-grid {
    grid-template-columns: 1fr;
  }

  /* 食谱卡片样式已移至RecipeCard组件 */

  /* 优化加载状态 */
  .loading-container {
    grid-template-columns: 1fr;
  }
}
</style>