<template>
  <div class="admin-comments">
    <h1 class="page-title">评论管理</h1>

    <!-- 搜索 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索评论内容"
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
    </div>

    <!-- 评论列表 -->
    <el-card shadow="hover" class="comment-list-card">
      <el-table
        :data="comments"
        style="width: 100%"
        v-loading="loading"
        border
      >
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column prop="content" label="评论内容" min-width="300" show-overflow-tooltip />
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
        <el-table-column label="所属帖子" width="200">
          <template #default="scope">
            <el-link
              type="primary"
              @click="handleViewPost(scope.row.post)"
              :underline="false"
            >
              {{ scope.row.post?.title || '未知帖子' }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="评论时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="150">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleViewComment(scope.row)"
            >
              查看
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDeleteComment(scope.row)"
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

    <!-- 评论详情对话框 -->
    <el-dialog
      v-model="commentDetailDialogVisible"
      title="评论详情"
      width="600px"
      class="comment-detail-dialog"
    >
      <div v-if="selectedComment" class="comment-detail">
        <div class="comment-meta">
          <div class="author-info">
            <div class="author-avatar" v-if="selectedComment.author?.avatar">
              <img :src="getAvatarUrl(selectedComment.author.avatar)" alt="作者头像" />
            </div>
            <div class="author-avatar" v-else>
              {{ selectedComment.author?.username?.charAt(0).toUpperCase() || '?' }}
            </div>
            <span class="author-name">{{ selectedComment.author?.username || '未知用户' }}</span>
          </div>

          <div class="comment-time">
            评论于 {{ formatDate(selectedComment.createdAt) }}
          </div>
        </div>

        <div class="comment-post">
          所属帖子:
          <el-link
            type="primary"
            @click="handleViewPost(selectedComment.post)"
            :underline="false"
          >
            {{ selectedComment.post?.title || '未知帖子' }}
          </el-link>
        </div>

        <div class="comment-content">
          {{ selectedComment.content }}
        </div>

        <div class="comment-actions">
          <el-button
            type="danger"
            @click="handleDeleteFromDialog"
          >
            删除评论
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import api from '../../utils/axios';
import { API_URL } from '../../config';

export default defineComponent({
  name: 'AdminComments',
  components: {
    Search
  },
  setup() {
    const router = useRouter();

    // 状态
    const loading = ref(false);
    const comments = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const searchQuery = ref('');
    const commentDetailDialogVisible = ref(false);
    const selectedComment = ref(null);

    // 获取评论列表
    const fetchComments = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          search: searchQuery.value
        };

        const response = await api.get('/admin/comments', { params });

        comments.value = response.data.comments;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取评论列表失败:', error);
        ElMessage.error('获取评论列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchComments();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchComments();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchComments();
    };

    // 查看评论
    const handleViewComment = (comment) => {
      selectedComment.value = comment;
      commentDetailDialogVisible.value = true;
    };

    // 查看帖子
    const handleViewPost = (post) => {
      if (post && post._id) {
        router.push(`/post/${post._id}`);
      }
    };

    // 删除评论
    const handleDeleteComment = async (comment) => {
      try {
        await ElMessageBox.confirm(
          '确定要删除这条评论吗？删除后将无法恢复。',
          '删除评论',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        // 显示加载状态
        const loadingInstance = ElLoading.service({
          lock: true,
          text: '正在删除评论...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        // 详细记录评论信息
        console.log('准备删除评论，详细信息:', {
          id: comment._id,
          content: comment.content,
          author: comment.author,
          post: comment.post,
          parentId: comment.parentId,
          createdAt: comment.createdAt
        });

        // 添加随机参数防止缓存
        const timestamp = new Date().getTime();
        const url = `/admin/comments/${comment._id}?_t=${timestamp}`;
        console.log('删除评论请求URL:', url);

        try {
          // 设置较长的超时时间
          const response = await api.delete(url, {
            timeout: 30000, // 30秒超时
            headers: {
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          });

          console.log('删除评论响应:', response.data);

          // 关闭加载状态
          loadingInstance.close();

          if (response.data && response.data.success) {
            // 从列表中移除
            comments.value = comments.value.filter(c => c._id !== comment._id);
            total.value -= 1;

            ElMessage.success(`评论已删除 (${response.data.deletedCount || 1}条)`);
          } else {
            // 服务器返回了响应，但没有成功标志
            console.warn('服务器返回了响应，但没有成功标志:', response.data);
            ElMessage.warning('评论可能已删除，但服务器返回了不明确的结果，请刷新页面确认');

            // 刷新评论列表
            fetchComments();
          }
        } catch (apiError) {
          // 关闭加载状态
          loadingInstance.close();
          throw apiError; // 抛出错误，由外层catch处理
        }
      } catch (error) {
        if (error === 'cancel') {
          return; // 用户取消操作，不做处理
        }

        console.error('删除评论失败:', error);

        // 提取更详细的错误信息
        let errorMessage = '删除评论失败，请稍后再试';
        let errorDetails = '';

        if (error.response) {
          console.error('错误响应数据:', error.response.data);
          console.error('错误状态码:', error.response.status);
          console.error('错误头信息:', error.response.headers);

          errorDetails = `状态码: ${error.response.status}`;

          // 使用服务器返回的错误消息（如果有）
          if (error.response.data && error.response.data.message) {
            errorMessage = `删除失败: ${error.response.data.message}`;
            if (error.response.data.error) {
              errorDetails += `, 错误: ${error.response.data.error}`;
            }
          } else if (error.response.data && error.response.data.error) {
            errorMessage = `删除失败: ${error.response.data.error}`;
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          console.error('未收到服务器响应:', error.request);
          errorMessage = '服务器无响应，请检查网络连接';
          errorDetails = '请求已发送，但未收到响应';
        } else {
          // 请求设置时出错
          console.error('请求设置错误:', error.message);
          errorMessage = `请求错误: ${error.message}`;
        }

        // 显示错误消息，包含详细信息
        ElMessageBox.alert(
          `${errorMessage}\n\n详细信息: ${errorDetails}`,
          '删除评论失败',
          {
            confirmButtonText: '确定',
            type: 'error'
          }
        );

        // 尝试刷新评论列表
        try {
          await fetchComments();
        } catch (refreshError) {
          console.error('刷新评论列表失败:', refreshError);
        }
      }
    };

    // 从对话框中删除评论
    const handleDeleteFromDialog = async () => {
      if (!selectedComment.value) return;

      try {
        await ElMessageBox.confirm(
          '确定要删除这条评论吗？删除后将无法恢复。',
          '删除评论',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        // 显示加载状态
        const loadingInstance = ElLoading.service({
          lock: true,
          text: '正在删除评论...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        // 详细记录评论信息
        console.log('从对话框准备删除评论，详细信息:', {
          id: selectedComment.value._id,
          content: selectedComment.value.content,
          author: selectedComment.value.author,
          post: selectedComment.value.post,
          parentId: selectedComment.value.parentId,
          createdAt: selectedComment.value.createdAt
        });

        // 添加随机参数防止缓存
        const timestamp = new Date().getTime();
        const url = `/admin/comments/${selectedComment.value._id}?_t=${timestamp}`;
        console.log('删除评论请求URL:', url);

        try {
          // 设置较长的超时时间
          const response = await api.delete(url, {
            timeout: 30000, // 30秒超时
            headers: {
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          });

          console.log('删除评论响应:', response.data);

          // 关闭加载状态
          loadingInstance.close();

          if (response.data && response.data.success) {
            // 从列表中移除
            comments.value = comments.value.filter(c => c._id !== selectedComment.value._id);
            total.value -= 1;

            // 关闭对话框
            commentDetailDialogVisible.value = false;

            ElMessage.success(`评论已删除 (${response.data.deletedCount || 1}条)`);
          } else {
            // 服务器返回了响应，但没有成功标志
            console.warn('服务器返回了响应，但没有成功标志:', response.data);

            // 关闭对话框
            commentDetailDialogVisible.value = false;

            ElMessage.warning('评论可能已删除，但服务器返回了不明确的结果，请刷新页面确认');

            // 刷新评论列表
            fetchComments();
          }
        } catch (apiError) {
          // 关闭加载状态
          loadingInstance.close();
          throw apiError; // 抛出错误，由外层catch处理
        }
      } catch (error) {
        if (error === 'cancel') {
          return; // 用户取消操作，不做处理
        }

        console.error('从对话框删除评论失败:', error);

        // 提取更详细的错误信息
        let errorMessage = '删除评论失败，请稍后再试';
        let errorDetails = '';

        if (error.response) {
          console.error('错误响应数据:', error.response.data);
          console.error('错误状态码:', error.response.status);
          console.error('错误头信息:', error.response.headers);

          errorDetails = `状态码: ${error.response.status}`;

          // 使用服务器返回的错误消息（如果有）
          if (error.response.data && error.response.data.message) {
            errorMessage = `删除失败: ${error.response.data.message}`;
            if (error.response.data.error) {
              errorDetails += `, 错误: ${error.response.data.error}`;
            }
          } else if (error.response.data && error.response.data.error) {
            errorMessage = `删除失败: ${error.response.data.error}`;
          }
        } else if (error.request) {
          // 请求已发送但没有收到响应
          console.error('未收到服务器响应:', error.request);
          errorMessage = '服务器无响应，请检查网络连接';
          errorDetails = '请求已发送，但未收到响应';
        } else {
          // 请求设置时出错
          console.error('请求设置错误:', error.message);
          errorMessage = `请求错误: ${error.message}`;
        }

        // 显示错误消息，包含详细信息
        ElMessageBox.alert(
          `${errorMessage}\n\n详细信息: ${errorDetails}`,
          '删除评论失败',
          {
            confirmButtonText: '确定',
            type: 'error'
          }
        );

        // 尝试刷新评论列表
        try {
          await fetchComments();
        } catch (refreshError) {
          console.error('刷新评论列表失败:', refreshError);
        }
      }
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

      // 否则拼接API基础URL - 移除/api部分，因为头像路径可能已经包含
      const baseUrl = API_URL.replace('/api', '');

      // 确保路径正确
      let path = avatar;
      if (path.startsWith('/')) {
        path = path.substring(1);
      }

      return `${baseUrl}/${path}`;
    };

    onMounted(() => {
      fetchComments();
    });

    return {
      loading,
      comments,
      total,
      currentPage,
      pageSize,
      searchQuery,
      commentDetailDialogVisible,
      selectedComment,
      handleSearch,
      handleSizeChange,
      handleCurrentChange,
      handleViewComment,
      handleViewPost,
      handleDeleteComment,
      handleDeleteFromDialog,
      formatDate,
      getAvatarUrl
    };
  }
});
</script>

<style scoped>
.admin-comments {
  padding: 20px 0;
}

.page-title {
  margin-bottom: 24px;
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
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

.comment-list-card {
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

/* 评论详情样式 */
.comment-detail {
  padding: 0 20px;
}

.comment-meta {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  justify-content: space-between;
}

.comment-time {
  color: var(--color-text-secondary);
  font-size: 14px;
}

.comment-post {
  margin-bottom: 15px;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.comment-content {
  margin-bottom: 20px;
  line-height: 1.6;
  white-space: pre-wrap;
  padding: 15px;
  background-color: var(--el-fill-color-light);
  border-radius: 4px;
}

.comment-actions {
  display: flex;
  justify-content: flex-end;
}
</style>