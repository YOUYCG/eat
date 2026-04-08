<template>
  <div class="admin-recipes">
    <div class="page-header">
      <h1 class="page-title">食谱管理</h1>
      <el-button type="primary" @click="handleCreateRecipe" class="create-recipe-btn">
        <el-icon><plus /></el-icon>
        新增食谱
      </el-button>
    </div>

    <!-- 搜索和过滤 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索食谱名称或内容"
        class="search-input"
        clearable
        @clear="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
        <template #append>
          <el-button @click="handleSearch">搜索</el-button>
        </template>
      </el-input>

      <el-select v-model="categoryFilter" placeholder="食谱分类" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option
          v-for="category in categories"
          :key="category"
          :label="category"
          :value="category"
        />
      </el-select>

      <el-select v-model="difficultyFilter" placeholder="难度等级" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option label="轻松上手" value="轻松上手" />
        <el-option label="小试牛刀" value="小试牛刀" />
        <el-option label="得心应手" value="得心应手" />
        <el-option label="大展身手" value="大展身手" />
        <el-option label="大厨之道" value="大厨之道" />
      </el-select>

      <el-select v-model="sortBy" placeholder="排序方式" @change="handleSearch">
        <el-option label="创建时间" value="createdAt" />
        <el-option label="评分" value="averageRating" />
        <el-option label="浏览量" value="viewCount" />
        <el-option label="点赞数" value="likeCount" />
      </el-select>

      <el-select v-model="sortOrder" placeholder="排序方向" @change="handleSearch">
        <el-option label="降序" value="desc" />
        <el-option label="升序" value="asc" />
      </el-select>
    </div>

    <!-- 食谱列表 -->
    <el-card shadow="hover" class="recipe-list-card">
      <el-table
        :data="recipes"
        style="width: 100%"
        v-loading="loading"
        border
      >
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column prop="name" label="食谱名称" min-width="180" />
        <el-table-column label="封面图" width="120">
          <template #default="scope">
            <div class="recipe-cover">
              <img
                v-if="scope.row.image"
                :src="getImageUrl(scope.row.image)"
                alt="食谱封面"
                @click="previewImage(scope.row.image)"
                @error="handleImageError"
              />
              <div v-else class="default-image">
                <span class="error-icon">🍽️</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="作者" width="150">
          <template #default="scope">
            <div class="author-info">
              <div class="author-avatar" v-if="scope.row.author?.avatar">
                <img :src="getAvatarUrl(scope.row.author.avatar)" alt="作者头像" />
              </div>
              <div class="author-avatar" v-else>
                {{ scope.row.author?.username?.charAt(0).toUpperCase() || '?' }}
              </div>
              <span class="author-name">{{ scope.row.author?.username || '未知用户' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="180">
          <template #default="scope">
            <div class="category-tags">
              <el-tag v-for="(category, index) in scope.row.categories" :key="index" class="category-tag" size="small">
                {{ category }}
              </el-tag>
              <span v-if="!scope.row.categories || scope.row.categories.length === 0">未分类</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="difficulty" label="难度" width="100">
          <template #default="scope">
            <el-tag :type="getDifficultyTagType(scope.row.difficulty)">
              {{ getDifficultyLabel(scope.row.difficulty) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="评分" width="120">
          <template #default="scope">
            <div class="rating-display">
              <el-rate
                v-model="scope.row.averageRating"
                disabled
                text-color="#ff9900"
                score-template="{value}"
              />
              <span class="rating-value">{{ scope.row.averageRating?.toFixed(1) || '无评分' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="统计" width="180">
          <template #default="scope">
            <div class="recipe-stats">
              <div class="stat-item">
                <el-icon><View /></el-icon>
                <span>{{ scope.row.viewCount || 0 }}</span>
              </div>
              <div class="stat-item">
                <el-icon><Star /></el-icon>
                <span>{{ scope.row.likeCount || 0 }}</span>
              </div>
              <div class="stat-item">
                <el-icon><ChatLineRound /></el-icon>
                <span>{{ scope.row.commentCount || 0 }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="发布时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="220">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleViewRecipe(scope.row)"
            >
              查看
            </el-button>
            <el-button
              type="warning"
              size="small"
              @click="handleEditRecipe(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDeleteRecipe(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 食谱详情对话框 -->
    <el-dialog
      v-model="recipeDetailDialogVisible"
      title="食谱详情"
      width="800px"
      class="recipe-detail-dialog"
    >
      <div v-if="selectedRecipe" class="recipe-detail">
        <h2 class="recipe-title">{{ selectedRecipe.name }}</h2>

        <div class="recipe-meta">
          <div class="author-info">
            <div class="author-avatar" v-if="selectedRecipe.author?.avatar">
              <img :src="getAvatarUrl(selectedRecipe.author.avatar)" alt="作者头像" />
            </div>
            <div class="author-avatar" v-else>
              {{ selectedRecipe.author?.username?.charAt(0).toUpperCase() || '?' }}
            </div>
            <span class="author-name">{{ selectedRecipe.author?.username || '未知用户' }}</span>
          </div>

          <div class="recipe-time">
            发布于 {{ formatDate(selectedRecipe.createdAt) }}
          </div>

          <div class="recipe-category">
            分类:
            <el-tag v-for="(category, index) in selectedRecipe.categories" :key="index" class="category-tag">
              {{ category }}
            </el-tag>
            <span v-if="!selectedRecipe.categories || selectedRecipe.categories.length === 0">未分类</span>
          </div>

          <div class="recipe-difficulty">
            难度:
            <el-tag :type="getDifficultyTagType(selectedRecipe.difficulty)">
              {{ selectedRecipe.difficulty || '未知' }}
            </el-tag>
          </div>

          <div class="recipe-rating">
            评分:
            <el-rate
              v-model="selectedRecipe.averageRating"
              disabled
              text-color="#ff9900"
            />
            <span>{{ selectedRecipe.averageRating?.toFixed(1) || '无评分' }}</span>
          </div>
        </div>

        <div class="recipe-cover-large" v-if="selectedRecipe.image">
          <img :src="getImageUrl(selectedRecipe.image)" alt="食谱封面" @click="previewImage(selectedRecipe.image)" />
        </div>

        <div class="recipe-description">
          <h3>简介</h3>
          <p>{{ selectedRecipe.description }}</p>
        </div>

        <div class="recipe-ingredients">
          <h3>食材</h3>
          <ul>
            <li v-for="(ingredient, index) in selectedRecipe.ingredients" :key="index">
              {{ ingredient.name }}: {{ ingredient.amount }}
            </li>
          </ul>
        </div>

        <div class="recipe-steps">
          <h3>烹饪步骤</h3>
          <ol class="steps-list">
            <li v-for="(step, index) in selectedRecipe.steps" :key="index">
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

        <div class="recipe-tips" v-if="selectedRecipe.tips">
          <h3>小贴士</h3>
          <p>{{ selectedRecipe.tips }}</p>
        </div>
      </div>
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
import { defineComponent, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus';
import { Search, View, Star, ChatLineRound, Plus } from '@element-plus/icons-vue';
import api from '../../utils/axios';
import { getImageUrl } from '../../utils/imageUtils';

export default defineComponent({
  name: 'AdminRecipes',
  components: {
    Search,
    View,
    Star,
    ChatLineRound,
    Plus
  },
  setup() {
    const router = useRouter();

    // 状态
    const loading = ref(false);
    const recipes = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const searchQuery = ref('');
    const categoryFilter = ref('');
    const difficultyFilter = ref('');
    const sortBy = ref('createdAt');
    const sortOrder = ref('desc');
    const categories = ref([]);
    const recipeDetailDialogVisible = ref(false);
    const selectedRecipe = ref(null);
    const previewVisible = ref(false);
    const previewImageUrl = ref('');

    // 获取食谱列表
    const fetchRecipes = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          search: searchQuery.value,
          category: categoryFilter.value,
          difficulty: difficultyFilter.value,
          sortBy: sortBy.value,
          sortOrder: sortOrder.value
        };

        const response = await api.get('/admin/recipes', { params });

        recipes.value = response.data.recipes;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取食谱列表失败:', error);
        ElMessage.error('获取食谱列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 获取分类列表
    const fetchCategories = async () => {
      try {
        const response = await api.get('/recipes/categories');
        categories.value = response.data.categories;
      } catch (error) {
        console.error('获取分类列表失败:', error);
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchRecipes();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchRecipes();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchRecipes();
    };

    // 查看食谱详情
    const handleViewRecipe = (recipe) => {
      selectedRecipe.value = recipe;
      recipeDetailDialogVisible.value = true;
    };

    // 编辑食谱
    const handleEditRecipe = (recipe) => {
      // 获取食谱详情并打开编辑页面
      selectedRecipe.value = recipe;
      router.push({
        name: 'EditRecipe',
        params: { id: recipe._id },
        query: { admin: 'true' } // 添加管理员标记，以便编辑页面知道是管理员在编辑
      });
    };

    // 创建新食谱
    const handleCreateRecipe = () => {
      router.push({
        name: 'CreateRecipe',
        query: { admin: 'true' } // 添加管理员标记，以便创建页面知道是管理员在创建
      });
    };

    // 删除食谱
    const handleDeleteRecipe = async (recipe) => {
      try {
        await ElMessageBox.confirm(
          `确定要删除食谱 "${recipe.name}" 吗？删除后将无法恢复，相关评论也会被删除。`,
          '删除食谱',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        // 显示加载状态
        const loadingInstance = ElLoading.service({
          lock: true,
          text: '正在删除食谱...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        try {
          // 设置较长的超时时间
          const response = await api.delete(`/admin/recipes/${recipe._id}`, {
            timeout: 30000, // 30秒超时
            headers: {
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          });

          // 关闭加载状态
          loadingInstance.close();

          console.log('删除食谱响应:', response.data);

          if (response.data && response.data.success) {
            // 从列表中移除
            recipes.value = recipes.value.filter(r => r._id !== recipe._id);
            total.value -= 1;

            ElMessage.success(`食谱 "${recipe.name}" 已成功删除`);
          } else {
            // 服务器返回了响应，但没有成功标志
            console.warn('服务器返回了响应，但没有成功标志:', response.data);
            ElMessage.success('食谱已删除');

            // 从列表中移除（假设删除成功）
            recipes.value = recipes.value.filter(r => r._id !== recipe._id);
            total.value -= 1;
          }
        } catch (apiError) {
          // 关闭加载状态
          loadingInstance.close();

          console.error('删除食谱API调用失败:', apiError);

          // 提供更详细的错误信息
          if (apiError.response) {
            // 服务器返回了错误响应
            const statusCode = apiError.response.status;
            const errorData = apiError.response.data;

            console.error('服务器错误响应:', statusCode, errorData);

            if (statusCode === 404) {
              ElMessage.error('食谱不存在或已被删除');
            } else if (statusCode === 403) {
              ElMessage.error('您没有权限删除此食谱');
            } else if (errorData && errorData.message) {
              ElMessage.error(`删除失败: ${errorData.message}`);
            } else {
              ElMessage.error(`服务器错误 (${statusCode}), 请稍后再试`);
            }
          } else if (apiError.request) {
            // 请求已发送但没有收到响应
            console.error('没有收到服务器响应:', apiError.request);
            ElMessage.error('服务器无响应，请检查网络连接');
          } else {
            // 请求设置时出现问题
            console.error('请求设置错误:', apiError.message);
            ElMessage.error(`请求错误: ${apiError.message}`);
          }
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除食谱操作失败:', error);
          ElMessage.error('删除食谱操作失败，请稍后再试');
        }
      }
    };

    // 预览图片
    const previewImage = (image) => {
      previewImageUrl.value = getImageUrl(image);
      previewVisible.value = true;
    };

    // 处理图片加载错误
    const handleImageError = (e) => {
      console.error('图片加载失败:', e.target?.src);
      // 设置默认图片
      e.target.src = '/images/default-food.jpg';
    };

    // 格式化日期
    const formatDate = (dateString) => {
      if (!dateString) return '';

      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    // 获取头像URL
    const getAvatarUrl = (avatar) => {
      if (!avatar) return '';

      // 如果是完整URL，直接返回
      if (avatar.startsWith('http')) {
        return avatar;
      }

      // 否则拼接API地址
      return `${import.meta.env.VITE_API_URL}/${avatar}`;
    };

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (image) => {
      return getImageUrl(image, false); // 不需要调试日志
    };

    // 获取难度标签类型
    const getDifficultyTagType = (difficulty) => {
      switch (difficulty) {
        case '轻松上手':
          return 'success';
        case '小试牛刀':
          return 'success';
        case '得心应手':
          return 'warning';
        case '大展身手':
          return 'warning';
        case '大厨之道':
          return 'danger';
        default:
          return 'info';
      }
    };

    // 获取难度标签文本
    const getDifficultyLabel = (difficulty) => {
      // 直接返回原始难度值，因为已经是中文
      return difficulty || '未知';
    };

    // 从对象中获取步骤描述的辅助函数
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

    onMounted(() => {
      fetchRecipes();
      fetchCategories();
    });

    return {
      loading,
      recipes,
      total,
      currentPage,
      pageSize,
      searchQuery,
      categoryFilter,
      difficultyFilter,
      categories,
      recipeDetailDialogVisible,
      selectedRecipe,
      previewVisible,
      previewImageUrl,
      handleSearch,
      handleSizeChange,
      handleCurrentChange,
      handleViewRecipe,
      handleEditRecipe,
      handleCreateRecipe,
      handleDeleteRecipe,
      previewImage,
      formatDate,
      getAvatarUrl,
      getImageUrl: getImageUrlHandler,
      getDifficultyTagType,
      getDifficultyLabel,
      getStepDescriptionFromObject,
      handleImageError,
      sortBy,
      sortOrder
    };
  }
});
</script>

<style scoped>
.admin-recipes {
  padding: 20px 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
  margin: 0;
}

.create-recipe-btn {
  display: flex;
  align-items: center;
  gap: 5px;
}

.filter-container {
  display: flex;
  margin-bottom: 20px;
  gap: 15px;
  flex-wrap: wrap;
}

.search-input {
  width: 300px;
}

.recipe-list-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: var(--el-color-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  overflow: hidden;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.recipe-cover {
  width: 60px;
  height: 60px;
  overflow: hidden;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
}

.recipe-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.default-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
}

.error-icon {
  font-size: 24px;
  color: #909399;
}

.recipe-stats {
  display: flex;
  gap: 15px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rating-display {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rating-value {
  font-size: 14px;
  color: #ff9900;
}

.category-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.category-tag {
  margin-right: 5px;
}

/* 食谱详情样式 */
.recipe-detail {
  padding: 0 20px;
}

.recipe-title {
  font-size: 22px;
  margin-bottom: 15px;
  color: var(--color-text-primary);
}

.recipe-meta {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 15px;
}

.recipe-time, .recipe-category, .recipe-difficulty, .recipe-rating {
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 5px;
}

.recipe-cover-large {
  width: 100%;
  max-height: 300px;
  overflow: hidden;
  border-radius: 8px;
  margin-bottom: 20px;
  cursor: pointer;
}

.recipe-cover-large img {
  width: 100%;
  object-fit: cover;
}

.recipe-description,
.recipe-ingredients,
.recipe-steps,
.recipe-tips {
  margin-bottom: 20px;
}

.recipe-description h3,
.recipe-ingredients h3,
.recipe-steps h3,
.recipe-tips h3 {
  font-size: 18px;
  margin-bottom: 10px;
  color: var(--color-text-primary);
}

.recipe-ingredients ul {
  list-style-type: disc;
  padding-left: 20px;
}

.recipe-steps ol {
  padding-left: 20px;
}

.step-content {
  margin-bottom: 15px;
}

.step-image {
  width: 200px;
  height: 150px;
  overflow: hidden;
  border-radius: 4px;
  margin-top: 10px;
  cursor: pointer;
}

.step-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .filter-container {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input {
    width: 100%;
  }

  .recipe-detail-dialog {
    width: 95% !important;
    margin: 0 auto;
  }

  .recipe-meta {
    flex-direction: column;
    align-items: flex-start;
  }

  .recipe-cover-large {
    max-height: 200px;
  }

  .step-image {
    width: 100%;
    height: auto;
  }
}
</style>