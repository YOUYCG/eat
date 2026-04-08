<template>
  <div class="advanced-filters theme-card">
    <div class="filters-header" @click="toggleCollapse">
      <div class="header-title">
        <span class="filter-icon">🔍</span>
        <h3>高级筛选</h3>
        <div class="filter-badge" v-if="hasActiveFilters">{{ searchStore.activeFiltersCount }}</div>
      </div>
      <div class="header-actions">
        <el-button
          type="text"
          @click.stop="resetFilters"
          :disabled="!hasActiveFilters"
          class="reset-button"
        >
          <el-icon><i class="el-icon-refresh"></i></el-icon>
          重置筛选
        </el-button>
        <el-icon class="collapse-icon" :class="{ 'is-collapsed': isCollapsed }">
          <ArrowDown />
        </el-icon>
      </div>
    </div>

    <div class="filters-content" v-show="!isCollapsed">
      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">📋</span>
            分类
          </div>
          <div class="section-count" v-if="filters.categories.length > 0">
            已选 {{ filters.categories.length }} 项
          </div>
        </div>
        <div class="filter-tags">
          <div
            v-for="category in availableFilters.categories"
            :key="category"
            :class="{ active: filters.categories.includes(category) }"
            @click="toggleFilter('categories', category)"
            class="filter-tag"
          >
            {{ category }}
          </div>
        </div>
      </div>

      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">🥕</span>
            食材
          </div>
          <div class="section-count" v-if="filters.ingredients.length > 0">
            已选 {{ filters.ingredients.length }} 项
          </div>
        </div>
        <div class="filter-tags">
          <div
            v-for="ingredient in availableFilters.ingredients"
            :key="ingredient"
            :class="{ active: filters.ingredients.includes(ingredient) }"
            @click="toggleFilter('ingredients', ingredient)"
            class="filter-tag"
          >
            {{ ingredient }}
          </div>
        </div>
      </div>

      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">👨‍🍳</span>
            烹饪难度
          </div>
          <div class="section-count" v-if="filters.difficulty.length > 0">
            已选 {{ filters.difficulty.length }} 项
          </div>
        </div>
        <div class="filter-tags">
          <div
            v-for="difficulty in availableFilters.difficulties"
            :key="difficulty"
            :class="{ active: filters.difficulty.includes(difficulty) }"
            @click="toggleFilter('difficulty', difficulty)"
            class="filter-tag"
          >
            {{ difficulty }}
          </div>
        </div>
      </div>

      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">🌶️</span>
            口味
          </div>
          <div class="section-count" v-if="filters.tastes.length > 0">
            已选 {{ filters.tastes.length }} 项
          </div>
        </div>
        <div class="filter-tags">
          <div
            v-for="taste in availableFilters.tastes"
            :key="taste"
            :class="{ active: filters.tastes.includes(taste) }"
            @click="toggleFilter('tastes', taste)"
            class="filter-tag"
          >
            {{ taste }}
          </div>
        </div>
      </div>

      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">⏲️</span>
            烹饪时间
          </div>
          <div class="time-range">{{ filters.cookingTimeMin }} - {{ filters.cookingTimeMax }} 分钟</div>
        </div>
        <el-slider
          v-model="cookingTimeRange"
          range
          :min="0"
          :max="180"
          :step="5"
          @change="updateCookingTime"
          class="time-slider"
        />
        <div class="time-presets">
          <div
            class="time-preset"
            :class="{ active: filters.cookingTimeMax <= 30 }"
            @click="updateTimePreset(0, 30)"
          >
            30分钟内
          </div>
          <div
            class="time-preset"
            :class="{ active: filters.cookingTimeMax <= 60 && filters.cookingTimeMin >= 30 }"
            @click="updateTimePreset(30, 60)"
          >
            30-60分钟
          </div>
          <div
            class="time-preset"
            :class="{ active: filters.cookingTimeMin >= 60 }"
            @click="updateTimePreset(60, 180)"
          >
            60分钟以上
          </div>
        </div>
      </div>

      <div class="filter-section">
        <div class="section-header">
          <div class="section-title">
            <span class="section-icon">🔄</span>
            排序方式
          </div>
        </div>
        <div class="sort-options">
          <div
            class="sort-option"
            :class="{ active: sortBy === 'relevance' }"
            @click="updateSortOption('relevance')"
          >
            <span class="sort-icon">🎯</span>
            相关度
          </div>
          <div
            class="sort-option"
            :class="{ active: sortBy === 'rating' }"
            @click="updateSortOption('rating')"
          >
            <span class="sort-icon">⭐</span>
            评分
          </div>
          <div
            class="sort-option"
            :class="{ active: sortBy === 'cookingTime' }"
            @click="updateSortOption('cookingTime')"
          >
            <span class="sort-icon">⏱️</span>
            烹饪时间
          </div>
          <div
            class="sort-option"
            :class="{ active: sortBy === 'createdAt' }"
            @click="updateSortOption('createdAt')"
          >
            <span class="sort-icon">📅</span>
            最新发布
          </div>
        </div>

        <div class="sort-direction">
          <div
            class="direction-option"
            :class="{ active: sortOrder === 'asc' }"
            @click="updateSortDirection('asc')"
          >
            <span class="sort-icon">⬆️</span>
            升序
          </div>
          <div
            class="direction-option"
            :class="{ active: sortOrder === 'desc' }"
            @click="updateSortDirection('desc')"
          >
            <span class="sort-icon">⬇️</span>
            降序
          </div>
        </div>
      </div>

      <div class="filter-actions">
        <el-button
          type="primary"
          @click="applyFilters"
          :loading="loading"
          class="apply-button"
        >
          应用筛选
          <span class="apply-icon">🔍</span>
        </el-button>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed, watch } from 'vue';
import { useSearchStore } from '../../stores/search';
import { ArrowDown } from '@element-plus/icons-vue';

export default defineComponent({
  name: 'AdvancedFilters',
  components: {
    ArrowDown
  },
  props: {
    loading: {
      type: Boolean,
      default: false
    }
  },
  emits: ['filter-applied'],
  setup(props, { emit }) {
    const searchStore = useSearchStore();

    // 在移动设备上默认折叠
    const isCollapsed = ref(window.innerWidth <= 768);

    const toggleCollapse = (event) => {
      // 阻止重置按钮的点击事件冒泡
      if (event.target.closest('.el-button')) {
        return;
      }
      isCollapsed.value = !isCollapsed.value;
    };

    // 从 store 获取过滤器和可用选项
    const filters = computed(() => searchStore.filters);
    const availableFilters = computed(() => searchStore.availableFilters);

    // 烹饪时间范围
    const cookingTimeRange = ref([
      filters.value.cookingTimeMin,
      filters.value.cookingTimeMax
    ]);

    // 排序方式
    const sortBy = ref(filters.value.sortBy);
    const sortOrder = ref(filters.value.sortOrder);

    // 是否有激活的过滤器
    const hasActiveFilters = computed(() => searchStore.activeFiltersCount > 0);

    // 监听过滤器变化，更新本地状态
    watch(() => filters.value, (newFilters) => {
      cookingTimeRange.value = [newFilters.cookingTimeMin, newFilters.cookingTimeMax];
      sortBy.value = newFilters.sortBy;
      sortOrder.value = newFilters.sortOrder;
    }, { deep: true });

    // 切换数组类型的过滤器
    const toggleFilter = (key, value) => {
      searchStore.toggleArrayFilter(key, value);
    };

    // 更新烹饪时间
    const updateCookingTime = (value) => {
      searchStore.setFilter('cookingTimeMin', value[0]);
      searchStore.setFilter('cookingTimeMax', value[1]);
    };

    // 更新排序方式
    const updateSort = () => {
      searchStore.setFilter('sortBy', sortBy.value);
      searchStore.setFilter('sortOrder', sortOrder.value);
    };

    // 设置排序选项
    const updateSortOption = (option) => {
      sortBy.value = option;
      updateSort();
    };

    // 设置排序方向
    const updateSortDirection = (direction) => {
      sortOrder.value = direction;
      updateSort();
    };

    // 设置时间预设
    const updateTimePreset = (min, max) => {
      cookingTimeRange.value = [min, max];
      updateCookingTime(cookingTimeRange.value);
    };

    // 应用过滤器
    const applyFilters = async () => {
      try {
        await searchStore.search();
        emit('filter-applied');
      } catch (error) {
        console.error('应用过滤器失败:', error);
      }
    };

    // 重置过滤器
    const resetFilters = () => {
      searchStore.resetFilters();
      cookingTimeRange.value = [0, 180];
      sortBy.value = 'relevance';
      sortOrder.value = 'desc';
    };

    return {
      searchStore,
      filters,
      availableFilters,
      cookingTimeRange,
      sortBy,
      sortOrder,
      hasActiveFilters,
      toggleFilter,
      updateCookingTime,
      updateSort,
      updateSortOption,
      updateSortDirection,
      updateTimePreset,
      applyFilters,
      resetFilters,
      isCollapsed,
      toggleCollapse
    };
  }
});
</script>

<style scoped>
.advanced-filters {
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  background-color: var(--color-background-soft);
  border: 1px solid var(--el-border-color-lighter);
}

.filters-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  cursor: pointer;
  padding-bottom: 15px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-icon {
  font-size: 20px;
  display: inline-block;
}

.filters-header h3 {
  font-size: 18px;
  margin: 0;
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.filter-badge {
  background-color: #ff6b6b;
  color: white;
  border-radius: 50%;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.reset-button {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.reset-button:hover {
  color: #ff6b6b;
}

.collapse-icon {
  transition: transform 0.3s ease;
  font-size: 16px;
  color: var(--el-text-color-secondary);
}

.collapse-icon.is-collapsed {
  transform: rotate(-180deg);
}

.filters-content {
  transition: all 0.3s ease;
}

.filter-section {
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}

.filter-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.filter-section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-icon {
  color: var(--el-color-primary);
  font-size: 18px;
}

.filter-content {
  padding: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.filter-notice {
  color: var(--el-text-color-secondary);
  font-size: 14px;
  margin-top: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title .el-icon,
.section-icon {
  font-size: 18px;
  display: inline-block;
}

.section-count {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  background-color: var(--el-bg-color);
  padding: 3px 8px;
  border-radius: 12px;
  border: 1px solid var(--el-border-color);
}

.time-range {
  font-size: 13px;
  color: var(--el-text-color-secondary);
  background-color: var(--el-bg-color);
  padding: 3px 8px;
  border-radius: 12px;
  border: 1px solid var(--el-border-color);
}

.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-tag {
  cursor: pointer;
  background-color: var(--el-bg-color);
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color);
  transition: all 0.2s ease;
  border-radius: 50px;
  padding: 6px 12px;
  font-size: 14px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.filter-tag:hover {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
  transform: translateY(-2px);
}

.filter-tag.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

.time-slider {
  margin-bottom: 15px;
}

.time-slider :deep(.el-slider__bar) {
  background-color: #ff6b6b;
}

.time-slider :deep(.el-slider__button) {
  border-color: #ff6b6b;
}

.time-presets {
  display: flex;
  gap: 10px;
  margin-top: 15px;
}

.time-preset {
  background-color: var(--el-bg-color);
  color: var(--el-text-color-regular);
  padding: 6px 12px;
  border-radius: 50px;
  font-size: 14px;
  border: 1px solid var(--el-border-color);
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.time-preset:hover {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}

.time-preset.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

.sort-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 15px;
}

.sort-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  background-color: var(--el-bg-color);
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.sort-icon {
  font-size: 18px;
  display: inline-block;
}

.sort-option:hover {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}

.sort-option.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

.sort-direction {
  display: flex;
  gap: 10px;
}

.direction-option {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  background-color: var(--el-bg-color);
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.direction-option:hover {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}

.direction-option.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

.filter-actions {
  display: flex;
  justify-content: center;
  margin-top: 25px;
}

.apply-button {
  width: 100%;
  height: 44px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border: none;
  border-radius: 50px;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.apply-button:hover {
  background: linear-gradient(135deg, #ff5c5c 0%, #ff7f7f 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.2);
}

.apply-icon {
  font-size: 16px;
  display: inline-block;
}

@media (max-width: 768px) {
  .advanced-filters {
    padding: 15px;
  }

  .filters-header {
    padding: 10px;
    background-color: var(--el-bg-color-overlay);
    border-radius: 8px;
    margin-bottom: 15px;
  }

  .filter-section {
    margin-bottom: 20px;
    padding-bottom: 15px;
  }

  .section-title {
    font-size: 15px;
  }

  .filter-tags {
    gap: 8px;
  }

  .filter-tag {
    font-size: 13px;
    padding: 5px 10px;
  }

  .sort-options {
    grid-template-columns: 1fr;
  }
}
</style>