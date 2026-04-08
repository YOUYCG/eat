<template>
  <div
    class="recipe-card"
    @click="handleClick"
  >
    <div class="recipe-image">
      <img 
        v-lazy="processedImageUrl" 
        :alt="recipe.name"
        @error="handleImageError"
        ref="recipeImage"
      >
      <div class="image-error" v-if="imageError">
        <span class="error-icon">🍽️</span>
        <span class="error-text">图片加载失败</span>
      </div>
      <div class="recipe-categories">
        <span
          v-for="category in recipe.categories.slice(0, 2)"
          :key="category"
          class="category-tag"
        >
          {{ category }}
        </span>
      </div>
    </div>
    <div class="recipe-info">
      <h3>{{ recipe.name }}</h3>
      <p class="recipe-description">{{ recipe.description }}</p>
      <div class="recipe-meta">
        <span class="difficulty">{{ recipe.difficulty }}</span>
        <span class="cooking-time">{{ recipe.cookingTime }}分钟</span>
      </div>
      <div class="recipe-rating">
        <el-rate
          :model-value="recipeRating"
          disabled
          text-color="#ff9900"
        />
        <span class="rating-count">({{ recipe.ratings.length }})</span>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, computed, ref } from 'vue';
import { getImageUrl } from '../../utils/imageUtils';

export default defineComponent({
  name: 'RecipeCard',
  props: {
    recipe: {
      type: Object,
      required: true
    }
  },
  emits: ['recipe-click'],
  setup(props, { emit }) {
    const recipeRating = computed(() => props.recipe.averageRating);

    // 处理图片URL
    const processedImageUrl = computed(() => {
      return getImageUrl(props.recipe.image);
    });

    const handleClick = () => {
      console.log('RecipeCard 点击事件触发，食谱ID:', props.recipe._id);
      // 发出自定义事件，而不是直接导航
      emit('recipe-click', props.recipe._id);
    };

    const imageError = ref(false);
    const recipeImage = ref(null);

    // eslint-disable-next-line no-unused-vars
    const handleImageError = () => {
      imageError.value = true;
    };

    return {
      recipeRating,
      processedImageUrl,
      handleClick,
      imageError,
      recipeImage
    };
  }
});
</script>

<style scoped>
.recipe-card {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  background-color: var(--color-background-soft);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.recipe-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.recipe-image {
  height: 180px;
  position: relative;
  overflow: hidden;
  background-color: #f5f5f5;
}

.recipe-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.recipe-card:hover .recipe-image img {
  transform: scale(1.05);
}

.recipe-categories {
  position: absolute;
  top: 10px;
  left: 10px;
  display: flex;
  gap: 5px;
}

.category-tag {
  background-color: rgba(255, 107, 107, 0.8);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.recipe-info {
  padding: 16px;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
}

.recipe-info h3 {
  font-size: 18px;
  margin-bottom: 8px;
  color: #333;
}

.recipe-description {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex-grow: 1;
}

.recipe-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #888;
  margin-bottom: 8px;
}

.difficulty {
  background-color: #f0f0f0;
  padding: 4px 8px;
  border-radius: 4px;
}

.recipe-rating {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rating-count {
  font-size: 12px;
  color: #888;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .recipe-card {
    border-radius: 6px;
  }

  .recipe-image {
    height: 160px;
  }

  .recipe-info {
    padding: 12px;
  }

  .recipe-info h3 {
    font-size: 16px;
    margin-bottom: 6px;
  }

  .recipe-description {
    font-size: 13px;
    margin-bottom: 8px;
  }

  .category-tag {
    padding: 3px 6px;
    font-size: 11px;
  }
}

/* 列表视图样式 */
.list-card {
  flex-direction: row;
  height: auto;
  max-height: 180px;
}

.list-card .recipe-image {
  width: 180px;
  height: 180px;
  flex-shrink: 0;
}

.list-card .recipe-info {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 15px;
}

.list-card .recipe-description {
  -webkit-line-clamp: 3;
  margin-bottom: 10px;
}

/* 小屏幕手机优化 */
@media (max-width: 480px) {
  .recipe-image {
    height: 180px;
  }

  .recipe-info h3 {
    font-size: 17px;
  }

  .recipe-description {
    -webkit-line-clamp: 3;
  }

  /* 增强触摸体验 */
  .category-tag,
  .difficulty {
    padding: 4px 8px;
    margin-bottom: 4px;
  }

  /* 小屏幕下的列表视图 */
  .list-card {
    flex-direction: column;
    max-height: none;
  }

  .list-card .recipe-image {
    width: 100%;
  }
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
  background-color: rgba(0, 0, 0, 0.05);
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
</style>