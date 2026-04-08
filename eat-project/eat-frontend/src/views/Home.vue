<template>
  <div class="home-page">
    <section class="hero-section">
      <div class="hero-content">
        <h1>美食推荐</h1>
        <p>个性化美食推荐，让烹饪变得轻松愉快</p>
        <router-link to="/recommend" class="discover-btn">
          发现美食
        </router-link>
      </div>
    </section>

    <section class="preferences-section">
      <h2 class="section-title">
        <span class="title-icon">🍽️</span>
        定制
      </h2>

      <div class="preference-groups">
        <div class="preference-card">
          <div class="card-header">
            <span class="card-icon">🥗</span>
            <h3>饮食偏好</h3>
          </div>
          <div class="preference-options">
            <div
              v-for="item in dietaryOptions"
              :key="item.value"
              :class="['option-tag', { active: dietaryPreferences.includes(item.value) }]"
              @click="toggleDietaryPreference(item.value)"
            >
              <span class="option-icon">{{ item.icon }}</span>
              {{ item.label }}
            </div>
          </div>
        </div>

        <div class="preference-card">
          <div class="card-header">
            <span class="card-icon">👅</span>
            <h3>口味偏好</h3>
          </div>
          <div class="preference-options">
            <div
              v-for="item in tasteOptions"
              :key="item.value"
              :class="['option-tag', { active: tastePreferences.includes(item.value) }]"
              @click="toggleTastePreference(item.value)"
            >
              <span class="option-icon">{{ item.icon }}</span>
              {{ item.label }}
            </div>
          </div>
        </div>

        <div class="preference-card">
          <div class="card-header">
            <span class="card-icon">👨‍🍳</span>
            <h3>烹饪难度</h3>
          </div>
          <div class="preference-options difficulty-options">
            <div
              v-for="item in difficultyOptions"
              :key="item.value"
              :class="['option-tag', 'difficulty-tag', { active: cookingDifficulty === item.value }]"
              @click="cookingDifficulty = item.value"
            >
              <span class="option-icon">{{ item.icon }}</span>
              {{ item.label }}
            </div>
          </div>
        </div>

        <div class="preference-card">
          <div class="card-header">
            <span class="card-icon">⏱️</span>
            <h3>烹饪时间 ({{ cookingTime }} 分钟)</h3>
          </div>
          <div class="preference-options">
            <div class="time-slider-container">
              <div class="time-labels">
                <span>5分钟</span>
                <span>1小时</span>
                <span>2小时</span>
              </div>
              <el-slider
                v-model="cookingTime"
                :min="5"
                :max="120"
                :step="5"
                show-stops
                class="custom-slider"
              />
              <div class="time-value">
                <span class="time-icon">⏱️</span>
                <span>{{ cookingTime }} 分钟</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="action-buttons">
        <button class="save-btn" @click="savePreferences" :disabled="loading">
          <span class="btn-icon">💾</span>
          <span class="btn-text">保存偏好</span>
          <span v-if="loading" class="loading-spinner"></span>
        </button>
        <button class="recommend-btn" @click="getRecommendations" :disabled="recommendLoading">
          <span class="btn-icon">🔍</span>
          <span class="btn-text">获取推荐</span>
          <span v-if="recommendLoading" class="loading-spinner"></span>
        </button>
      </div>
    </section>

    <section v-if="recommendLoading" class="recommendations-section">
      <h2 class="section-title">
        <span class="title-icon">🍲</span>
        为您推荐
      </h2>
      <div class="loading-message">
        <el-icon class="loading-icon"><loading /></el-icon>
        <span>正在获取推荐食谱...</span>
      </div>
      <div class="recipe-cards">
        <el-skeleton :rows="5" animated v-for="i in 3" :key="i" style="margin-bottom: 20px;" />
      </div>
    </section>

    <section v-else-if="recommendedRecipes.length > 0" class="recommendations-section">
      <h2 class="section-title">
        <span class="title-icon">🍲</span>
        为您推荐
      </h2>
      <div class="recipe-cards">
        <div
          v-for="recipe in recommendedRecipes"
          :key="recipe._id"
          class="recipe-card"
          @click="() => viewRecipeDetails(recipe._id)"
        >
          <div class="recipe-image">
            <img
              :src="getImageUrl(recipe.image)"
              :alt="recipe.name"
              @error="handleImageError($event, recipe)"
            >
            <div class="image-error" v-if="imageErrors[recipe._id]">
              <span class="error-icon">🍽️</span>
              <span class="error-text">图片加载失败</span>
            </div>
            <div class="recipe-badges">
              <span class="difficulty-badge">{{ recipe.difficulty }}</span>
              <span class="time-badge">{{ recipe.cookingTime }}分钟</span>
            </div>
          </div>
          <div class="recipe-info">
            <h3>{{ recipe.name }}</h3>
            <p class="recipe-description">{{ recipe.description }}</p>
            <div class="recipe-meta">
              <div class="recipe-categories">
                <span v-for="(category, index) in recipe.categories.slice(0, 2)" :key="index" class="category-tag">
                  {{ category }}
                </span>
              </div>
              <div class="recipe-rating">
                <el-rate
                  v-model="recipe.averageRating"
                  disabled
                  text-color="#ff9900"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { useRecipeStore } from '../stores/recipe';
import { ElMessage } from 'element-plus';
import { Loading } from '@element-plus/icons-vue';
import { getImageUrl } from '../utils/imageUtils';

export default defineComponent({
  name: 'HomePage',
  components: {
    Loading
  },
  setup() {
    const router = useRouter();
    const userStore = useUserStore();
    const recipeStore = useRecipeStore();

    const loading = ref(false);
    const recommendLoading = ref(false);
    const dietaryPreferences = ref([]);
    const tastePreferences = ref([]);
    const cookingDifficulty = ref('轻松上手');
    const cookingTime = ref(30);

    // 用于跟踪每个食谱图片是否加载失败
    const imageErrors = ref({});

    const dietaryOptions = reactive([
      { value: '素菜', label: '素菜', icon: '🥬' },
      { value: '荤菜', label: '荤菜', icon: '🍖' },
      { value: '水产', label: '水产', icon: '🐟' },
      { value: '早餐', label: '早餐', icon: '🍳' },
      { value: '主食', label: '主食', icon: '🍚' },
      { value: '汤与粥', label: '汤与粥', icon: '🍲' },
      { value: '饮料', label: '饮料', icon: '🥤' },
      { value: '甜品', label: '甜品', icon: '🍰' },
      { value: '酱料', label: '酱料', icon: '🧂' }
    ]);

    const tasteOptions = reactive([
      { value: '甜', label: '甜', icon: '🍯' },
      { value: '咸', label: '咸', icon: '🧂' },
      { value: '酸', label: '酸', icon: '🍋' },
      { value: '苦', label: '苦', icon: '☕' },
      { value: '鲜', label: '鲜', icon: '🌿' },
      { value: '辛', label: '辛', icon: '🌶️' },
      { value: '鲜香', label: '鲜香', icon: '🍄' },
      { value: '醇厚', label: '醇厚', icon: '🍯' },
      { value: '烟熏', label: '烟熏', icon: '🔥' },
      { value: '发酵', label: '发酵', icon: '🍞' }
    ]);

    const difficultyOptions = reactive([
      { value: '轻松上手', label: '轻松上手', icon: '👶' },
      { value: '小试牛刀', label: '小试牛刀', icon: '🔪' },
      { value: '得心应手', label: '得心应手', icon: '👌' },
      { value: '大展身手', label: '大展身手', icon: '💪' },
      { value: '大厨之道', label: '大厨之道', icon: '👨‍🍳' }
    ]);

    const recommendedRecipes = computed(() => recipeStore.recommendedRecipes);
    const isAuthenticated = computed(() => userStore.isAuthenticated);

    // 如果用户已登录，加载用户偏好
    onMounted(async () => {
      if (isAuthenticated.value) {
        const userPrefs = userStore.userPreferences;
        dietaryPreferences.value = userPrefs.dietaryPreferences || [];
        tastePreferences.value = userPrefs.tastePreferences || [];
        cookingDifficulty.value = userPrefs.cookingDifficulty || '轻松上手';
        cookingTime.value = userPrefs.cookingTime || 30;
      }

      // 获取初始推荐
      await getRecommendations();
    });

    const toggleDietaryPreference = (value) => {
      const index = dietaryPreferences.value.indexOf(value);
      if (index === -1) {
        dietaryPreferences.value.push(value);
      } else {
        dietaryPreferences.value.splice(index, 1);
      }
    };

    const toggleTastePreference = (value) => {
      const index = tastePreferences.value.indexOf(value);
      if (index === -1) {
        tastePreferences.value.push(value);
      } else {
        tastePreferences.value.splice(index, 1);
      }
    };

    const savePreferences = async () => {
      if (!isAuthenticated.value) {
        ElMessage.warning('请先登录以保存您的偏好');
        router.push('/login');
        return;
      }

      loading.value = true;

      try {
        await userStore.updatePreferences({
          dietaryPreferences: dietaryPreferences.value,
          tastePreferences: tastePreferences.value,
          cookingDifficulty: cookingDifficulty.value,
          cookingTime: cookingTime.value
        });

        ElMessage.success('偏好设置已保存');
      } catch (error) {
        ElMessage.error('保存偏好失败');
        console.error(error);
      } finally {
        loading.value = false;
      }
    };

    const getRecommendations = async () => {
      recommendLoading.value = true;

      try {
        // 清空之前的推荐结果
        recipeStore.recommendedRecipes = [];

        // 添加时间戳参数，避免缓存
        const timestamp = new Date().getTime();

        await recipeStore.getRecommendations({
          dietaryPreferences: dietaryPreferences.value,
          tastePreferences: tastePreferences.value,
          cookingDifficulty: cookingDifficulty.value,
          cookingTime: cookingTime.value,
          _t: timestamp // 添加时间戳参数
        });

        // 显示成功消息
        if (recipeStore.recommendedRecipes.length > 0) {
          ElMessage.success('已为您推荐新的食谱');
        } else {
          ElMessage.info('没有找到符合条件的食谱');
        }
      } catch (error) {
        ElMessage.error('获取推荐失败，请稍后再试');
        console.error(error);
      } finally {
        recommendLoading.value = false;
      }
    };

    const viewRecipeDetails = (recipeId) => {
      router.push(`/recipe/${recipeId}`);
    };

    // 处理图片加载错误
    const handleImageError = (event, recipe) => {
      console.log('图片加载失败:', recipe.name, recipe.image);
      // 设置该食谱的图片加载失败状态
      imageErrors.value[recipe._id] = true;
    };

    return {
      loading,
      recommendLoading,
      dietaryPreferences,
      tastePreferences,
      cookingDifficulty,
      cookingTime,
      dietaryOptions,
      tasteOptions,
      difficultyOptions,
      recommendedRecipes,
      toggleDietaryPreference,
      toggleTastePreference,
      savePreferences,
      getRecommendations,
      viewRecipeDetails,
      // 新增
      getImageUrl,
      handleImageError,
      imageErrors
    };
  }
});
</script>

<style scoped>
.home-page {
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.hero-section {
  background: linear-gradient(135deg, rgba(255, 107, 107, 0.9) 0%, rgba(255, 142, 142, 0.9) 100%), url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80');
  background-size: cover;
  background-position: center;
  color: white;
  padding: 80px 20px;
  text-align: center;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(255, 107, 107, 0.2);
}

.hero-content {
  max-width: 600px;
  margin: 0 auto;
}

.hero-content h1 {
  font-size: 42px;
  margin-bottom: 16px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.hero-content p {
  font-size: 18px;
  margin-bottom: 32px;
  opacity: 0.9;
}

.discover-btn {
  display: inline-block;
  background-color: white;
  color: #ff6b6b;
  padding: 14px 28px;
  border-radius: 50px;
  text-decoration: none;
  font-weight: bold;
  font-size: 16px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.discover-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.section-title {
  font-size: 28px;
  margin-bottom: 30px;
  color: #333;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.title-icon {
  font-size: 28px;
}

.preferences-section {
  background-color: var(--color-background-soft);
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
}

.preference-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
}

.preference-card {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.preference-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.card-icon {
  font-size: 24px;
}

.card-header h3 {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.preference-options {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.option-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-right: 8px;
  margin-bottom: 12px;
  padding: 8px 16px;
  border-radius: 50px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: var(--el-bg-color);
  color: var(--el-text-color-primary);
  border: 1px solid var(--el-border-color);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.option-tag:hover {
  transform: translateY(-2px);
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}

.option-tag.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

/* 深色模式适配 */
:deep(html.dark) .option-tag {
  background-color: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.85);
}

:deep(html.dark) .option-tag:hover {
  background-color: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.95);
}

:deep(html.dark) .option-tag.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
}

.option-icon {
  font-size: 16px;
}

.difficulty-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.difficulty-tag {
  width: 100%;
  justify-content: flex-start;
}

.time-slider-container {
  width: 100%;
  padding: 10px 0;
}

.time-labels {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  color: #888;
  font-size: 12px;
}

.custom-slider {
  margin: 10px 0 20px;
}

.time-value {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 16px;
  color: #ff6b6b;
  font-weight: 500;
}

.time-icon {
  font-size: 18px;
}

.action-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 40px;
}

.save-btn,
.recommend-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 28px;
  border-radius: 50px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  position: relative;
}

.save-btn {
  background-color: white;
  color: #ff6b6b;
  border: 2px solid #ff6b6b;
}

.save-btn:hover:not(:disabled) {
  background-color: rgba(255, 107, 107, 0.1);
  transform: translateY(-3px);
  box-shadow: 0 6px 12px rgba(255, 107, 107, 0.2);
}

.recommend-btn {
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
}

.recommend-btn:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: 0 8px 16px rgba(255, 107, 107, 0.4);
}

.btn-icon {
  font-size: 18px;
}

.loading-spinner {
  position: absolute;
  right: 15px;
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.save-btn:disabled,
.recommend-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.recommendations-section {
  background-color: var(--color-background-soft);
  padding: 40px;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
}

.loading-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 30px;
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

.recipe-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
}

.recipe-card {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  cursor: pointer;
}

.recipe-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.12);
}

.recipe-image {
  height: 200px;
  position: relative;
  overflow: hidden;
}

.recipe-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.recipe-card:hover .recipe-image img {
  transform: scale(1.1);
}

/* 图片错误样式 */
.image-error {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  color: #888;
  z-index: 1;
}

.error-icon {
  font-size: 36px;
  margin-bottom: 8px;
}

.error-text {
  font-size: 14px;
}

.recipe-badges {
  position: absolute;
  bottom: 12px;
  left: 12px;
  display: flex;
  gap: 8px;
}

.difficulty-badge,
.time-badge {
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 10px;
  border-radius: 50px;
  font-size: 12px;
  backdrop-filter: blur(4px);
}

.recipe-info {
  padding: 20px;
}

.recipe-info h3 {
  font-size: 20px;
  margin-bottom: 10px;
  color: #333;
}

.recipe-description {
  font-size: 14px;
  color: #666;
  margin-bottom: 16px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}

.recipe-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.recipe-categories {
  display: flex;
  gap: 8px;
}

.category-tag {
  background-color: #f0f0f0;
  color: #555;
  padding: 4px 10px;
  border-radius: 50px;
  font-size: 12px;
}

@media (max-width: 768px) {
  .hero-section {
    padding: 60px 20px;
  }

  .hero-content h1 {
    font-size: 32px;
  }

  .hero-content p {
    font-size: 16px;
  }

  .preferences-section,
  .recommendations-section {
    padding: 30px 20px;
  }

  .preference-groups {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    flex-direction: column;
    gap: 15px;
  }

  .save-btn,
  .recommend-btn {
    width: 100%;
  }
}
</style>