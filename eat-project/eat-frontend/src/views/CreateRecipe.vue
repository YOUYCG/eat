<template>
  <div class="create-recipe-container">
    <div class="page-header theme-card">
      <h1 class="page-title">创建食谱</h1>
      <p class="page-description">分享您的美食创作，让更多人了解您的独家烹饪秘方</p>
    </div>

    <RecipeForm ref="recipeFormRef">
      <template #actions>
        <el-button @click="cancelCreate">取消</el-button>
        <el-button type="primary" @click="submitRecipe" :loading="submitting">
          <el-icon><upload /></el-icon>
          发布食谱
        </el-button>
      </template>
    </RecipeForm>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useRecipeStore } from '../stores/recipe';
import { useUserStore } from '../stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Upload } from '@element-plus/icons-vue';
import RecipeForm from '../components/recipe/RecipeForm.vue';

export default defineComponent({
  name: 'CreateRecipe',
  components: {
    RecipeForm,
    Upload
  },
  setup() {
    const router = useRouter();
    const route = useRoute();
    const recipeStore = useRecipeStore();
    const userStore = useUserStore();

    const recipeFormRef = ref(null);
    const submitting = ref(false);

    // 检查用户是否已登录
    onMounted(() => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再创建食谱');
        router.push({ name: 'Login', query: { redirect: '/recipes/create' } });
      }

      // 检查是否是管理员模式
      isAdminMode.value = route.query.admin === 'true';
    });

    // 是否是管理员模式
    const isAdminMode = ref(false);

    // 取消创建
    const cancelCreate = () => {
      ElMessageBox.confirm(
        '确定要取消创建食谱吗？已编辑的内容将不会保存。',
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
          router.push({ name: 'Home' });
        }
      }).catch(() => {
        // 继续编辑，不做处理
      });
    };

    // 提交食谱
    const submitRecipe = async () => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再创建食谱');
        router.push({ name: 'Login', query: { redirect: '/recipes/create' } });
        return;
      }

      submitting.value = true;

      try {
        // 表单验证并获取数据
        const formData = await recipeFormRef.value.validate();

        // 创建食谱
        const newRecipe = await recipeStore.createRecipe(formData);

        ElMessage.success('食谱创建成功！');

        // 根据是否是管理员模式决定跳转路径
        if (isAdminMode.value) {
          // 如果是管理员模式，返回食谱管理页面
          router.push({ name: 'AdminRecipes' });
        } else {
          // 否则跳转到食谱详情页
          router.push({ name: 'RecipeDetail', params: { id: newRecipe._id } });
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
            ElMessage.error('您需要登录后才能创建食谱');
            router.push({ name: 'Login', query: { redirect: route.fullPath } });
          } else if (status >= 500) {
            // 服务器错误
            ElMessage.error('服务器错误，请稍后再试');
          } else {
            // 其他错误
            ElMessage.error(error.response.data?.message || '创建食谱失败，请稍后再试');
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          ElMessage.error('网络连接问题，请检查您的网络连接');
        } else {
          // 请求设置时出错
          console.error('创建食谱失败:', error);
          ElMessage.error('创建食谱失败，请稍后再试');
        }
      } finally {
        submitting.value = false;
      }
    };

    return {
      recipeFormRef,
      submitting,
      isAdminMode,
      cancelCreate,
      submitRecipe
    };
  }
});
</script>

<style scoped>
.create-recipe-container {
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

/* 响应式布局 */
@media (max-width: 768px) {
  .create-recipe-container {
    padding: 10px;
  }
}
</style>