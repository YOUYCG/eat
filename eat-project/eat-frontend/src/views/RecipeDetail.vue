<template>
  <div class="recipe-detail-page">
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="10" animated />
    </div>

    <div v-else-if="!recipe" class="not-found">
      <el-empty description="未找到食谱">
        <router-link to="/recommend">
          <el-button type="primary">返回推荐页</el-button>
        </router-link>
      </el-empty>
    </div>

    <div v-else class="recipe-container">
      <div class="recipe-header">
        <div class="recipe-image">
          <img v-lazy="getImageUrl(recipe.image)" :alt="recipe.name">
          <div class="recipe-categories">
            <span v-for="category in recipe.categories" :key="category" class="category-tag">
              {{ category }}
            </span>
          </div>
        </div>

        <div class="recipe-info">
          <h1>{{ recipe.name }}</h1>

          <div class="recipe-meta">
            <div class="meta-item">
              <span class="meta-label">难度</span>
              <span class="meta-value difficulty">{{ recipe.difficulty }}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">烹饪时间</span>
              <span class="meta-value">{{ recipe.cookingTime }}分钟</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">评分</span>
              <div class="meta-value rating">
                <el-rate
                  v-model="recipe.averageRating"
                  disabled
                  text-color="#ff9900"
                />
                <span class="rating-count">({{ recipe.ratings.length }})</span>
              </div>
            </div>
          </div>

          <div class="recipe-description">
            <p>{{ recipe.description }}</p>
          </div>

          <div class="recipe-actions">
            <el-button
              type="primary"
              @click="toggleFavorite"
              :disabled="!isAuthenticated"
            >
              <el-icon>
                <component :is="isFavorite ? 'StarFilled' : 'Star'" />
              </el-icon>
              {{ isFavorite ? '已收藏' : '收藏' }}
            </el-button>

            <el-button
              type="success"
              @click="showRatingDialog"
              :disabled="!isAuthenticated"
            >
              <el-icon><Comment /></el-icon>
              评价
            </el-button>

            <ShareButton
              :title="recipe.name"
              :text="`我发现了一道美味的食谱：${recipe.name}，快来看看吧！`"
              type="info"
              icon="Share"
              @share-success="handleShareSuccess"
            >
              分享
            </ShareButton>
          </div>
        </div>
      </div>

      <div class="recipe-content">
        <div class="ingredients-section">
          <h2>食材</h2>
          <ul class="ingredients-list">
            <li v-for="(ingredient, index) in recipe.ingredients" :key="index">
              <span class="ingredient-name">{{ ingredient.name }}</span>
              <span class="ingredient-amount">{{ ingredient.amount }}</span>
            </li>
          </ul>
        </div>

        <div class="steps-section">
          <h2>烹饪步骤</h2>
          <!-- 隐藏调试信息 -->
          <div v-if="false" class="debug-info" style="background: #f5f5f5; padding: 10px; margin-bottom: 20px; border-radius: 4px;">
            <p style="color: red;">原始步骤数据:</p>
            <pre>{{ JSON.stringify(recipe.steps, null, 2) }}</pre>
          </div>

          <ol class="steps-list">
            <li v-for="(step, index) in recipe.steps" :key="index">
              <div class="step-content">
                <!-- 更强健的步骤显示逻辑 -->
                <p class="step-text">
                  <!-- 1. 如果是字符串，直接显示 -->
                  <span v-if="typeof step === 'string'">{{ step }}</span>

                  <!-- 2. 如果是对象且有非空的description属性 -->
                  <span v-else-if="typeof step === 'object' && step.description && step.description.trim()">
                    {{ step.description }}
                  </span>

                  <!-- 3. 如果是对象但没有description，尝试从original属性重建 -->
                  <span v-else-if="typeof step === 'object' && step.original && typeof step.original === 'object'">
                    <!-- 使用计算好的描述或显示默认提示 -->
                    {{ getStepDescriptionFromObject(step.original) || `步骤${index + 1}的内容已丢失` }}
                  </span>

                  <!-- 4. 如果是特殊的对象格式（有数字键） -->
                  <span v-else-if="typeof step === 'object' && step['0']">
                    {{ getStepDescriptionFromObject(step) || `步骤${index + 1}的内容已丢失` }}
                  </span>

                  <!-- 5. 其他情况都显示默认提示 -->
                  <span v-else>步骤{{ index + 1 }}的内容已丢失</span>
                </p>

                <!-- 步骤图片显示 -->
                <div class="step-image" v-if="typeof step === 'object' && step.image">
                  <img :src="getImageUrl(step.image)" alt="步骤图片" @click="previewImage(step.image)" />
                </div>
              </div>
            </li>
          </ol>
        </div>

        <div class="tastes-section">
          <h2>口味特点</h2>
          <div class="tastes-list">
            <span
              v-for="taste in recipe.tastes"
              :key="taste"
              class="taste-tag"
            >
              {{ taste }}
            </span>
          </div>
        </div>

        <div class="ratings-section">
          <h2>用户评价</h2>

          <div v-if="recipe.ratings.length === 0" class="no-ratings">
            <p>暂无评价</p>
          </div>

          <div v-else class="ratings-list">
            <div
              v-for="(rating, index) in recipe.ratings"
              :key="index"
              class="rating-item"
            >
              <div class="rating-header">
                <span class="rating-user">{{ getUsernameFromRating(rating) }}</span>
                <el-rate
                  v-model="rating.rating"
                  disabled
                  text-color="#ff9900"
                />
                <span class="rating-date">{{ formatDate(rating.createdAt) }}</span>
              </div>

              <div v-if="rating.comment" class="rating-comment">
                {{ rating.comment }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 评分对话框 -->
    <el-dialog
      v-model="ratingDialogVisible"
      title="评价食谱"
      width="500px"
    >
      <el-form
        :model="ratingForm"
        :rules="ratingRules"
        ref="ratingFormRef"
        label-position="top"
        @submit.prevent="submitRating"
      >
        <el-form-item label="评分" prop="rating">
          <el-rate
            v-model="ratingForm.rating"
            :colors="['#99A9BF', '#F7BA2A', '#FF9900']"
            :show-text="true"
            :texts="['很差', '较差', '一般', '不错', '很好']"
          />
          <div class="rating-tip" v-if="ratingForm.rating < 1">
            <small style="color: #F56C6C;">请选择评分</small>
          </div>
        </el-form-item>

        <el-form-item label="评价内容" prop="comment">
          <el-input
            v-model="ratingForm.comment"
            type="textarea"
            :rows="4"
            placeholder="分享您的烹饪体验和建议"
            :maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <!-- 添加错误信息显示 -->
      <div v-if="ratingResponseError" class="rating-error">
        <el-alert
          :title="ratingResponseError"
          type="error"
          show-icon
          :closable="false"
        />
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="ratingDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="validateAndSubmit" :loading="submitting">
            提交评价
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 图片预览 -->
    <el-image-viewer
      v-if="previewVisible"
      :url-list="[previewImageUrl]"
      :initial-index="0"
      @close="previewVisible = false"
    />
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRecipeStore } from '../stores/recipe';
import { useUserStore } from '../stores/user';
import { ElMessage } from 'element-plus';
import { Star, StarFilled, Comment, Share } from '@element-plus/icons-vue';
import ShareButton from '../components/common/ShareButton.vue';
import { getImageUrl } from '../utils/imageUtils';

export default defineComponent({
  name: 'RecipeDetailPage',
  components: {
    Star,
    StarFilled,
    Comment,
    Share,
    ShareButton
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const recipeStore = useRecipeStore();
    const userStore = useUserStore();

    const loading = ref(true);
    const submitting = ref(false);
    const ratingDialogVisible = ref(false);
    const isFavorite = ref(false);
    const previewVisible = ref(false);
    const previewImageUrl = ref('');
    const ratingResponseError = ref('');

    const recipe = computed(() => recipeStore.currentRecipe);
    const isAuthenticated = computed(() => userStore.isAuthenticated);

    const ratingFormRef = ref(null);
    const ratingForm = ref({
      rating: 5,
      comment: ''
    });

    // 评价表单验证规则
    const ratingRules = {
      rating: [
        { required: true, message: '请选择评分', trigger: 'change' },
        { type: 'number', min: 1, max: 5, message: '评分必须在1到5之间', trigger: 'change' }
      ],
      comment: [
        { max: 500, message: '评价内容不能超过500个字符', trigger: 'blur' }
      ]
    };

    onMounted(async () => {
      const recipeId = route.params.id;

      if (!recipeId) {
        router.push('/recommend');
        return;
      }

      await fetchRecipe(recipeId);

      if (isAuthenticated.value) {
        checkIfFavorite(recipeId);
      }
    });

    const fetchRecipe = async (recipeId) => {
      loading.value = true;

      try {
        console.log('正在获取食谱详情，ID:', recipeId);

        // 验证 ID 格式
        if (!recipeId || typeof recipeId !== 'string') {
          console.error('无效的食谱ID格式:', recipeId);
          throw new Error('无效的食谱ID格式');
        }

        // 尝试从缓存中获取食谱信息
        const cachedRecipe = recipeStore.getRecipeFromCache(recipeId);
        if (cachedRecipe) {
          console.log('从缓存中获取食谱信息成功');
          recipeStore.currentRecipe = cachedRecipe;
          loading.value = false;
          return cachedRecipe;
        }

        // 如果缓存中没有，则从后端获取
        console.log('缓存中没有找到食谱信息，从后端获取');
        await recipeStore.fetchRecipeById(recipeId);
        console.log('从后端获取食谱信息成功');
      } catch (error) {
        console.error('获取食谱详情失败:', error);
        if (error.message === '无效的食谱ID格式') {
          ElMessage.error('无效的食谱ID，请返回搜索页面重试');
        } else if (error.response && error.response.status === 404) {
          ElMessage.error('未找到该食谱，可能已被删除');
        } else {
          ElMessage.error('获取食谱详情失败，请稍后再试');
        }
      } finally {
        loading.value = false;
      }
    };

    const checkIfFavorite = async (recipeId) => {
      try {
        const favorites = await userStore.getFavorites();
        isFavorite.value = favorites.some(fav => fav._id === recipeId);
      } catch (error) {
        console.error('Failed to check favorites:', error);
      }
    };

    const toggleFavorite = async () => {
      if (!isAuthenticated.value) {
        ElMessage.warning('请先登录');
        router.push('/login');
        return;
      }

      try {
        if (isFavorite.value) {
          await userStore.removeFromFavorites(recipe.value._id);
          isFavorite.value = false;
          ElMessage.success('已从收藏中移除');
        } else {
          await userStore.addToFavorites(recipe.value._id);
          isFavorite.value = true;
          ElMessage.success('已添加到收藏');
        }
      } catch (error) {
        console.error('Failed to toggle favorite:', error);
        ElMessage.error('操作失败，请稍后再试');
      }
    };

    const showRatingDialog = () => {
      if (!isAuthenticated.value) {
        ElMessage.warning('请先登录');
        router.push('/login');
        return;
      }

      ratingResponseError.value = '';
      ratingDialogVisible.value = true;
    };

    // 验证表单并提交
    const validateAndSubmit = () => {
      if (!ratingFormRef.value) return;

      ratingFormRef.value.validate((valid) => {
        if (valid) {
          submitRating();
        } else {
          ElMessage.warning('请完善评价表单');
        }
      });
    };

    const submitRating = async () => {
      // 1. 表单验证已在validateAndSubmit中完成

      // 2. 检查用户登录状态
      if (!userStore.isAuthenticated || !userStore.token) {
        console.log('用户未登录或token无效，无法提交评价');
        ratingResponseError.value = '请先登录后再评价食谱';
        ElMessage.warning('请先登录后再评价食谱');

        // 保存当前页面URL，登录后可以返回
        const currentPath = router.currentRoute.value.fullPath;
        router.push({ path: '/login', query: { redirect: currentPath } });
        return;
      }

      // 3. 设置提交状态和清除错误
      submitting.value = true;
      ratingResponseError.value = '';

      try {
        // 4. 记录当前认证状态和token信息
        console.log('提交评价前的认证状态:', {
          isAuthenticated: userStore.isAuthenticated,
          hasToken: !!userStore.token,
          tokenLength: userStore.token ? userStore.token.length : 0,
          tokenExpiry: userStore.tokenExpireTime ? new Date(userStore.tokenExpireTime).toISOString() : 'N/A',
          currentTime: new Date().toISOString()
        });

        // 5. 检查token是否有效
        if (!userStore.isValidToken()) {
          console.log('Token无效或已过期，尝试刷新...');
          try {
            // 尝试刷新token
            await userStore.refreshToken();
            console.log('Token刷新成功，新Token有效性:', userStore.isValidToken());
            console.log('刷新后Token信息:', {
              hasToken: !!userStore.token,
              tokenLength: userStore.token ? userStore.token.length : 0,
              tokenExpiry: userStore.tokenExpireTime ? new Date(userStore.tokenExpireTime).toISOString() : 'N/A'
            });
          } catch (refreshError) {
            console.error('Token刷新失败:', refreshError);
            ElMessage.error('登录已过期，请重新登录');
            router.push('/login');
            submitting.value = false;
            return;
          }
        }

        // 6. 准备评价数据
        console.log('提交评价，食谱ID:', recipe.value._id);
        console.log('提交评价，评分:', ratingForm.value.rating);
        console.log('提交评价，评论长度:', ratingForm.value.comment ? ratingForm.value.comment.length : 0);

        // 记录即将使用的token信息（安全起见，只记录长度）
        const tokenToUse = userStore.token;
        console.log('使用token提交评价:', tokenToUse ? `有效 (${tokenToUse.length}字符)` : '无效');

        // 7. 提交评价
        const response = await recipeStore.rateRecipe(
          recipe.value._id,
          ratingForm.value.rating,
          ratingForm.value.comment,
          tokenToUse
        );

        // 8. 处理成功响应
        console.log('评价提交成功，服务器响应:', response);
        ElMessage.success('评价已提交');
        ratingDialogVisible.value = false;

        // 9. 重置表单
        ratingForm.value = {
          rating: 5,
          comment: ''
        };

        // 10. 刷新食谱详情
        console.log('刷新食谱详情，ID:', recipe.value._id);
        await fetchRecipe(recipe.value._id);
      } catch (error) {
        // 11. 详细记录错误信息
        console.error('提交评价失败:', error);
        console.error('错误详情:', {
          message: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          errorData: error.response?.data,
          codeLocation: '提交评价函数 - catch块',
          timestamp: new Date().toISOString()
        });

        // 12. 根据错误类型处理不同情况
        if (error.response) {
          // 服务器返回了响应
          const status = error.response.status;
          const errorData = error.response.data;

          if (status === 401) {
            // 认证失败
            ratingResponseError.value = '身份验证失败，请重新登录';
            ElMessage.error('身份验证失败，请重新登录');

            // 清除无效的认证数据
            userStore.logout();

            // 跳转到登录页面
            const currentPath = router.currentRoute.value.fullPath;
            router.push({ path: '/login', query: { redirect: currentPath } });
          } else if (status === 400) {
            // 请求参数错误
            const errorMessage = errorData?.message || '请求参数错误';
            const errorCode = errorData?.code || 'UNKNOWN_ERROR';

            ratingResponseError.value = `提交失败：${errorMessage} (${errorCode})`;
            ElMessage.error(`提交评价失败：${errorMessage}`);
          } else if (status === 404) {
            // 资源不存在
            ratingResponseError.value = '食谱不存在或已被删除';
            ElMessage.error('食谱不存在或已被删除');
          } else if (status >= 500) {
            // 服务器错误
            ratingResponseError.value = '服务器处理请求时出错，请稍后再试';
            ElMessage.error('服务器处理请求时出错，请稍后再试');
          } else {
            // 其他错误
            const errorMessage = errorData?.message || error.message || '未知错误';
            ratingResponseError.value = '提交失败：' + errorMessage;
            ElMessage.error('提交评价失败：' + errorMessage);
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          ratingResponseError.value = '网络连接问题，请检查您的网络连接';
          ElMessage.error('网络连接问题，请检查您的网络连接');
        } else {
          // 请求设置时出错
          ratingResponseError.value = '提交失败：' + error.message;
          ElMessage.error('提交评价失败：' + error.message);
        }
      } finally {
        // 13. 重置提交状态
        submitting.value = false;
      }
    };

    const formatDate = (dateString) => {
      if (!dateString) return '';

      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN');
    };

    // 获取图片URL的辅助函数
    const getImageUrlHandler = (image) => {
      return getImageUrl(image, true); // 开启调试日志
    };

    // 获取用户名的辅助函数
    const getUsernameFromRating = (rating) => {
      // 如果rating.user是对象且有username属性，则使用username
      if (rating.user && typeof rating.user === 'object' && rating.user.username) {
        return rating.user.username;
      }
      // 如果rating.user是字符串，则显示"用户"
      else if (rating.user && typeof rating.user === 'string') {
        return '匿名用户';
      }
      // 如果没有用户信息，则显示"匿名用户"
      else {
        return '匿名用户';
      }
    };

    // 处理分享成功
    const handleShareSuccess = (method) => {
      let message = '';

      switch (method) {
        case 'native':
          message = '分享成功！';
          break;
        case 'copy':
          message = '链接已复制，快去分享吧！';
          break;
        case 'weibo':
          message = '正在前往微博分享...';
          break;
        case 'qq':
          message = '正在前往QQ分享...';
          break;
        default:
          message = '分享成功！';
      }

      ElMessage({
        message,
        type: 'success',
        duration: 2000
      });
    };

    // 图片预览
    const previewImage = (image) => {
      previewImageUrl.value = getImageUrlHandler(image);
      previewVisible.value = true;
    };

    // 格式化步骤数据
    const formattedSteps = computed(() => {
      if (!recipe.value || !recipe.value.steps) {
        return [];
      }

      return recipe.value.steps.map(step => {
        // 如果步骤是字符串，直接使用字符串作为描述
        if (typeof step === 'string') {
          return { description: step, image: '' };
        }
        // 如果步骤是对象但description为空，且step本身有值，则使用step本身作为description
        else if (typeof step === 'object') {
          const desc = step.description || (typeof step === 'object' && Object.keys(step).length === 0 ? step.toString() : '');
          // 添加额外的日志来帮助调试
          console.log('处理步骤对象:', step, '得到描述:', desc);
          return {
            description: desc,
            image: step.image || ''
          };
        }
        return step;
      });
    });

    // 添加从对象中获取步骤描述的辅助函数
    const getStepDescriptionFromObject = (obj) => {
      if (!obj || typeof obj !== 'object') return '';

      // 尝试从数字键重建字符串
      let i = 0;
      let result = '';

      while (obj[i.toString()] !== undefined) {
        result += obj[i.toString()];
        i++;
      }

      return result || '';
    };

    return {
      recipe,
      loading,
      isAuthenticated,
      isFavorite,
      ratingDialogVisible,
      ratingForm,
      ratingFormRef,
      ratingRules,
      submitting,
      previewVisible,
      previewImageUrl,
      ratingResponseError,
      toggleFavorite,
      showRatingDialog,
      validateAndSubmit,
      submitRating,
      formatDate,
      getUsernameFromRating,
      handleShareSuccess,
      getImageUrl: getImageUrlHandler,
      previewImage,
      formattedSteps,
      getStepDescriptionFromObject
    };
  }
});
</script>

<style scoped>
.recipe-detail-page {
  padding: 20px;
}

.loading-container {
  max-width: 800px;
  margin: 0 auto;
}

.not-found {
  padding: 60px 0;
  text-align: center;
}

.recipe-container {
  max-width: 1000px;
  margin: 0 auto;
}

.recipe-header {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  margin-bottom: 40px;
}

.recipe-image {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.recipe-image img {
  width: 100%;
  height: 400px;
  object-fit: cover;
}

.recipe-categories {
  position: absolute;
  top: 16px;
  left: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-tag {
  background-color: rgba(255, 107, 107, 0.8);
  color: white;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 14px;
}

.recipe-info {
  display: flex;
  flex-direction: column;
}

.recipe-info h1 {
  font-size: 28px;
  color: #333;
  margin: 0 0 20px;
}

.recipe-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 20px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-label {
  font-size: 14px;
  color: #888;
}

.meta-value {
  font-size: 16px;
  color: #333;
}

.difficulty {
  background-color: #f0f0f0;
  padding: 4px 10px;
  border-radius: 4px;
}

.rating {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rating-count {
  font-size: 14px;
  color: #888;
}

.recipe-description {
  margin-bottom: 30px;
  color: #555;
  line-height: 1.6;
}

.recipe-actions {
  display: flex;
  gap: 16px;
  margin-top: auto;
}

.recipe-content {
  background-color: var(--color-background-soft);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 30px;
}

.recipe-content h2 {
  font-size: 20px;
  color: #ff6b6b;
  margin: 0 0 16px;
}

.ingredients-section {
  grid-column: 1;
}

.ingredients-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.ingredients-list li {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed #eee;
}

.ingredient-name {
  color: #333;
}

.ingredient-amount {
  color: #888;
}

.steps-section {
  grid-column: 2;
  grid-row: 1 / span 2;
}

.steps-list {
  padding-left: 20px;
  margin: 0;
}

.steps-list li {
  margin-bottom: 24px;
  color: #555;
  line-height: 1.6;
}

.step-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.step-content p {
  margin: 0;
}

.step-image {
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.step-image img {
  width: 100%;
  height: auto;
  object-fit: cover;
  cursor: pointer;
  transition: transform 0.3s;
}

.step-image img:hover {
  transform: scale(1.02);
}

.tastes-section {
  grid-column: 1;
  grid-row: 2;
}

.tastes-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.taste-tag {
  background-color: #f0f0f0;
  color: #555;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 14px;
}

.ratings-section {
  grid-column: 1 / span 2;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.no-ratings {
  color: #888;
  font-style: italic;
}

.ratings-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rating-item {
  background-color: #f9f9f9;
  border-radius: 8px;
  padding: 16px;
}

.rating-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
}

.rating-user {
  font-weight: bold;
  color: #333;
}

.rating-date {
  color: #888;
  font-size: 14px;
  margin-left: auto;
}

.rating-comment {
  color: #555;
  line-height: 1.5;
}

@media (max-width: 768px) {
  .recipe-detail-page {
    padding: 12px;
  }

  .recipe-header {
    grid-template-columns: 1fr;
    gap: 20px;
    margin-bottom: 24px;
  }

  .recipe-image img {
    height: 250px;
  }

  .recipe-info h1 {
    font-size: 24px;
    margin-bottom: 16px;
  }

  .recipe-meta {
    gap: 12px;
    margin-bottom: 16px;
  }

  .recipe-actions {
    flex-wrap: wrap;
  }

  .recipe-actions .el-button {
    flex: 1;
    min-width: 120px;
  }

  .recipe-content {
    grid-template-columns: 1fr;
    padding: 20px;
    gap: 24px;
  }

  .steps-section,
  .tastes-section,
  .ratings-section {
    grid-column: 1;
  }

  .steps-section {
    grid-row: auto;
  }

  .rating-header {
    flex-wrap: wrap;
    gap: 8px;
  }

  .rating-date {
    margin-left: 0;
    width: 100%;
  }

  /* 增加触摸目标大小 */
  .ingredients-list li,
  .taste-tag,
  .category-tag {
    padding: 8px 12px;
    margin-bottom: 8px;
  }

  /* 优化步骤显示 */
  .steps-list li {
    margin-bottom: 20px;
  }

  .step-image {
    margin-top: 8px;
  }

  /* 优化评分对话框 */
  :deep(.el-dialog) {
    width: 90% !important;
    max-width: 500px;
  }
}

.rating-error {
  margin-bottom: 15px;
}

.rating-tip {
  margin-top: 5px;
  font-size: 12px;
}

:deep(.el-rate__text) {
  margin-left: 10px;
  font-size: 14px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-textarea__inner) {
  border-radius: 4px;
  transition: all 0.3s;
}

:deep(.el-textarea__inner:focus) {
  border-color: #ff6b6b;
  box-shadow: 0 0 0 2px rgba(255, 107, 107, 0.2);
}
</style>