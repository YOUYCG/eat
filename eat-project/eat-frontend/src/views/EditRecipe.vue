<template>
  <div class="edit-recipe-container">
    <div class="page-header theme-card">
      <h1 class="page-title">编辑食谱</h1>
      <p class="page-description">更新您的食谱信息，完善烹饪细节</p>
    </div>

    <div v-if="loading" class="loading-state">
      <el-skeleton :rows="10" animated />
    </div>

    <div v-else-if="error" class="error-state theme-card">
      <el-result
        icon="error"
        title="获取食谱失败"
        :sub-title="error"
      >
        <template #extra>
          <el-button type="primary" @click="fetchRecipe">重试</el-button>
          <el-button @click="goBack">返回</el-button>
        </template>
      </el-result>
    </div>

    <RecipeForm v-else ref="recipeFormRef" :initialData="recipeData">
      <template #actions>
        <el-button @click="cancelEdit">取消</el-button>
        <el-button type="primary" @click="submitEdit" :loading="submitting">
          <el-icon><check /></el-icon>
          保存修改
        </el-button>
      </template>
    </RecipeForm>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRecipeStore } from '../stores/recipe';
import { useUserStore } from '../stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import RecipeForm from '../components/recipe/RecipeForm.vue';
import { API_URL } from '../config';

export default defineComponent({
  name: 'EditRecipe',
  components: {
    RecipeForm,
    Check
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const recipeStore = useRecipeStore();
    const userStore = useUserStore();

    const recipeId = ref(route.params.id);
    const recipeFormRef = ref(null);
    const loading = ref(true);
    const submitting = ref(false);
    const error = ref(null);

    // 食谱数据
    const recipeData = reactive({
      name: '',
      description: '',
      categories: [],
      difficulty: '轻松上手',
      cookingTime: 30,
      ingredients: [{ name: '', amount: '' }],
      steps: [{ description: '', image: '', imageFile: null }],
      tips: '',
      image: ''
    });

    // 获取食谱详情
    const fetchRecipe = async () => {
      loading.value = true;
      error.value = null;

      try {
        // 获取食谱信息
        const recipe = await recipeStore.fetchRecipeById(recipeId.value);

        // 检查用户权限
        // 如果是管理员模式（通过URL参数判断），则允许管理员编辑任何食谱
        const isAdminMode = route.query.admin === 'true';

        if (!userStore.isAuthenticated ||
            (!isAdminMode && recipe.author._id !== userStore.user._id && userStore.user.role !== 'admin')) {
          ElMessage.error('您没有权限编辑此食谱');
          router.push({ name: 'RecipeDetail', params: { id: recipeId.value } });
          return;
        }

        // 设置表单数据
        recipeData.name = recipe.name;
        recipeData.description = recipe.description;
        recipeData.categories = recipe.categories || [];
        recipeData.difficulty = recipe.difficulty;
        recipeData.cookingTime = recipe.cookingTime;
        recipeData.tips = recipe.tips || '';

        // 处理图片URL，确保完整路径
        if (recipe.image) {
          recipeData.image = recipe.image.startsWith('http')
            ? recipe.image
            : `${API_URL.replace('/api', '')}/${recipe.image}`;
        }

        // 处理食材
        if (recipe.ingredients && recipe.ingredients.length > 0) {
          recipeData.ingredients = recipe.ingredients;
        }

        // 处理步骤
        if (recipe.steps && recipe.steps.length > 0) {
          recipeData.steps = recipe.steps.map(step => {
            // 处理步骤图片URL
            if (step.image) {
              const stepImage = step.image.startsWith('http')
                ? step.image
                : `${API_URL.replace('/api', '')}/${step.image}`;

              return {
                ...step,
                image: stepImage
              };
            }
            return step;
          });
        }
      } catch (err) {
        console.error('获取食谱详情失败:', err);
        // 提供更详细的错误信息
        if (err.response) {
          // 服务器返回了错误状态码
          const status = err.response.status;
          if (status === 404) {
            error.value = '找不到该食谱，可能已被删除';
          } else if (status === 403) {
            error.value = '您没有权限查看此食谱';
          } else if (status >= 500) {
            error.value = '服务器错误，请稍后再试';
          } else {
            error.value = err.response.data?.message || '加载食谱失败';
          }
        } else if (err.request) {
          // 请求已发送但没有收到响应
          error.value = '网络连接问题，请检查您的网络连接';
        } else {
          // 请求设置时出错
          error.value = err.message || '无法加载食谱信息，请稍后再试';
        }
      } finally {
        loading.value = false;
      }
    };

    // 是否是管理员模式
    const isAdminMode = ref(route.query.admin === 'true');

    // 取消编辑
    const cancelEdit = () => {
      ElMessageBox.confirm(
        '确定要取消编辑吗？未保存的修改将会丢失。',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '继续编辑',
          type: 'warning'
        }
      ).then(() => {
        // 根据是否是管理员模式决定返回路径
        if (isAdminMode.value) {
          router.push({ name: 'AdminRecipes' });
        } else {
          router.push({ name: 'RecipeDetail', params: { id: recipeId.value } });
        }
      }).catch(() => {
        // 继续编辑，不做处理
      });
    };

    // 返回上一页
    const goBack = () => {
      // 根据是否是管理员模式决定返回路径
      if (isAdminMode.value) {
        router.push({ name: 'AdminRecipes' });
      } else {
        router.push({ name: 'RecipeDetail', params: { id: recipeId.value } });
      }
    };

    // 提交编辑
    const submitEdit = async () => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录');
        router.push({ name: 'Login', query: { redirect: route.fullPath } });
        return;
      }

      submitting.value = true;

      try {
        // 表单验证并获取数据
        const formData = await recipeFormRef.value.validate();

        // 更新食谱
        await recipeStore.updateRecipe(recipeId.value, formData);

        ElMessage.success('食谱更新成功！');

        // 根据是否是管理员模式决定跳转路径
        if (isAdminMode.value) {
          // 如果是管理员模式，返回食谱管理页面
          router.push({ name: 'AdminRecipes' });
        } else {
          // 否则跳转到食谱详情页
          router.push({ name: 'RecipeDetail', params: { id: recipeId.value } });
        }
      } catch (error) {
        if (typeof error === 'string') {
          ElMessage.error(error);
        } else if (error.response) {
          // 服务器返回了错误状态码
          const status = error.response.status;
          if (status === 400) {
            // 表单验证错误
            const message = error.response.data?.message || '表单数据有误，请检查后重试';
            ElMessage.error(message);
          } else if (status === 401) {
            // 未授权
            ElMessage.error('您需要登录后才能编辑食谱');
            router.push({ name: 'Login', query: { redirect: route.fullPath } });
          } else if (status === 403) {
            // 无权限
            ElMessage.error('您没有权限编辑此食谱');
            goBack();
          } else if (status === 404) {
            // 食谱不存在
            ElMessage.error('食谱不存在或已被删除');
            goBack();
          } else if (status >= 500) {
            // 服务器错误
            ElMessage.error('服务器错误，请稍后再试');
          } else {
            // 其他错误
            ElMessage.error(error.response.data?.message || '更新食谱失败，请稍后再试');
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          ElMessage.error('网络连接问题，请检查您的网络连接');
        } else {
          // 请求设置时出错
          console.error('更新食谱失败:', error);
          ElMessage.error('更新食谱失败，请稍后再试');
        }
      } finally {
        submitting.value = false;
      }
    };

    // 生命周期钩子
    onMounted(() => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再编辑食谱');
        router.push({ name: 'Login', query: { redirect: route.fullPath } });
        return;
      }

      fetchRecipe();
    });

    return {
      recipeId,
      recipeFormRef,
      recipeData,
      loading,
      submitting,
      error,
      isAdminMode,
      fetchRecipe,
      cancelEdit,
      goBack,
      submitEdit
    };
  }
});
</script>

<style scoped>
.edit-recipe-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.theme-card {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 20px;
}

.page-header {
  text-align: center;
  padding: 30px 20px;
}

.page-title {
  font-size: 1.8rem;
  color: var(--color-text-primary);
  margin-bottom: 10px;
}

.page-description {
  color: var(--color-text-light);
  margin-bottom: 20px;
}

.loading-state, .error-state {
  margin: 30px 0;
}

/* 响应式布局 */
@media (max-width: 768px) {
  .edit-recipe-container {
    padding: 10px;
  }
}
</style>