<template>
  <div class="community-container">
    <div class="community-header theme-card">
      <h1 class="page-title">美食社区</h1>
      <p class="page-description">在这里分享您的烹饪经验、美食感受和饮食心得</p>

      <div class="action-bar">
        <el-button type="primary" @click="goToCreatePost" v-if="isAuthenticated">
          <el-icon><plus /></el-icon>
          发布帖子
        </el-button>
        <el-button type="primary" plain @click="loginToPost" v-else>
          <el-icon><user /></el-icon>
          登录发帖
        </el-button>
      </div>
    </div>

    <div class="filter-section theme-card">
      <div class="filter-groups">
        <div class="category-filters">
          <el-radio-group v-model="currentCategory" @change="handleCategoryChange">
            <el-radio-button label="">全部</el-radio-button>
            <el-radio-button
              v-for="category in categories"
              :key="category.value"
              :label="category.value"
            >
              {{ category.label }}
            </el-radio-button>
          </el-radio-group>
        </div>

        <div class="sort-and-view-options">
          <div class="view-switcher">
            <el-button-group>
              <el-button 
                :type="viewMode === 'list' ? 'primary' : 'default'" 
                @click="viewMode = 'list'"
              >
                <el-icon><list /></el-icon>
              </el-button>
              <el-button 
                :type="viewMode === 'grid' ? 'primary' : 'default'" 
                @click="viewMode = 'grid'"
              >
                <el-icon><grid /></el-icon>
              </el-button>
            </el-button-group>
          </div>

          <div class="sort-options">
            <el-dropdown @command="handleSortChange">
              <el-button type="default">
                <span>{{ getSortLabel(currentSort) }}</span>
                <el-icon class="el-icon--right"><arrow-down /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="createdAt_desc">最新发布</el-dropdown-item>
                  <el-dropdown-item command="likes_desc">最多点赞</el-dropdown-item>
                  <el-dropdown-item command="comments_desc">最多评论</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
    </div>

    <div class="posts-section" v-if="!loading">
      <div 
        :class="['post-list', {'post-grid': viewMode === 'grid'}]" 
        v-if="posts.length > 0"
      >
        <post-card 
          v-for="post in posts" 
          :key="post._id" 
          :post="post"
        />

        <div class="load-more" v-if="hasMorePosts">
          <el-button
            type="primary"
            plain
            @click="loadMorePosts"
            :loading="loadingMore"
          >
            加载更多
          </el-button>
        </div>
      </div>

      <div class="empty-state theme-card" v-else>
        <el-empty description="暂无帖子，快来分享您的美食心得吧！">
          <el-button type="primary" @click="goToCreatePost" v-if="isAuthenticated">发布帖子</el-button>
          <el-button type="primary" @click="loginToPost" v-else>登录发帖</el-button>
        </el-empty>
      </div>
    </div>

    <div class="loading-state" v-else>
      <el-skeleton :rows="3" animated v-for="i in 3" :key="i" style="margin-bottom: 20px;" />
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useCommunityStore } from '../stores/community';
import { useUserStore } from '../stores/user';
import { ElMessage } from 'element-plus';
import {
  Plus,
  User,
  ArrowDown,
  Grid,
  List
} from '@element-plus/icons-vue';
import PostCard from '../components/community/PostCard.vue';

export default defineComponent({
  name: 'CommunityPage',
  components: {
    Plus,
    User,
    ArrowDown,
    Grid,
    List,
    PostCard
  },
  setup() {
    const router = useRouter();
    const communityStore = useCommunityStore();
    const userStore = useUserStore();

    const posts = ref([]);
    const loading = ref(true);
    const loadingMore = ref(false);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const currentCategory = ref('');
    const currentSort = ref('createdAt_desc');
    const viewMode = ref('list');

    const categories = [
      { value: '分享心得', label: '分享心得' },
      { value: '求助问答', label: '求助问答' },
      { value: '作品展示', label: '作品展示' },
      { value: '食材百科', label: '食材百科' },
      { value: '厨具推荐', label: '厨具推荐' }
    ];

    const isAuthenticated = computed(() => userStore.isAuthenticated);
    const hasMorePosts = computed(() => communityStore.hasMorePosts);

    // 获取排序标签
    const getSortLabel = (sortValue) => {
      switch (sortValue) {
        case 'createdAt_desc':
          return '最新发布';
        case 'likes_desc':
          return '最多点赞';
        case 'comments_desc':
          return '最多评论';
        default:
          return '最新发布';
      }
    };

    // 获取帖子列表
    const fetchPosts = async (reset = true) => {
      if (reset) {
        loading.value = true;
        currentPage.value = 1;
      } else {
        loadingMore.value = true;
      }

      try {
        const [sortBy, order] = currentSort.value.split('_');

        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          sortBy,
          order
        };

        if (currentCategory.value) {
          params.category = currentCategory.value;
        }

        const result = await communityStore.fetchPosts(params);

        if (reset) {
          posts.value = result.posts;
        } else {
          posts.value = [...posts.value, ...result.posts];
        }
      } catch (err) {
        console.error('获取帖子失败:', err);
        ElMessage.error('获取帖子失败，请稍后再试');
      } finally {
        loading.value = false;
        loadingMore.value = false;
      }
    };

    // 加载更多帖子
    const loadMorePosts = () => {
      currentPage.value += 1;
      fetchPosts(false);
    };

    // 处理分类变更
    const handleCategoryChange = () => {
      fetchPosts();
    };

    // 处理排序变更
    const handleSortChange = (command) => {
      currentSort.value = command;
      fetchPosts();
    };

    // 前往创建帖子页面
    const goToCreatePost = () => {
      router.push({ name: 'CreatePost' });
    };

    // 登录后发帖
    const loginToPost = () => {
      router.push({ name: 'Login', query: { redirect: '/community/create' } });
    };

    // 生命周期钩子
    onMounted(() => {
      fetchPosts();
      
      // 从本地存储中获取视图模式设置
      const savedViewMode = localStorage.getItem('communityViewMode');
      if (savedViewMode) {
        viewMode.value = savedViewMode;
      }
    });

    // 监听视图模式变化，保存到本地存储
    watch(viewMode, (newVal) => {
      localStorage.setItem('communityViewMode', newVal);
    });

    return {
      posts,
      loading,
      loadingMore,
      categories,
      currentCategory,
      currentSort,
      viewMode,
      isAuthenticated,
      hasMorePosts,
      getSortLabel,
      loadMorePosts,
      handleCategoryChange,
      handleSortChange,
      goToCreatePost,
      loginToPost
    };
  }
});
</script>

<style scoped>
.community-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.community-header {
  text-align: center;
  margin-bottom: 20px;
  padding: 24px;
  border-radius: 8px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  color: var(--color-text-primary);
  position: relative;
  display: inline-block;
}

.page-title::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 3px;
  background: linear-gradient(90deg, var(--color-primary), var(--color-primary-light));
  border-radius: 3px;
}

.page-description {
  font-size: 16px;
  color: var(--color-text-secondary);
  margin-bottom: 24px;
}

.action-bar {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.filter-section {
  padding: 16px;
  border-radius: 8px;
}

.filter-groups {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.category-filters {
  flex: 1;
}

.sort-and-view-options {
  display: flex;
  gap: 12px;
  align-items: center;
}

.view-switcher {
  display: flex;
  align-items: center;
}

.sort-options {
  display: flex;
  justify-content: flex-end;
}

.loading-state {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.empty-state {
  padding: 40px 0;
  text-align: center;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 网格视图样式 */
.post-grid {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16px;
}

.post-grid > div {
  width: calc(50% - 8px);
  margin-bottom: 8px;
}

.post-card {
  padding: 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.post-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
}

.post-header {
  margin-bottom: 15px;
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 5px;
}

.post-category {
  padding: 2px 8px;
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: 4px;
  font-size: 12px;
}

.post-time {
  color: var(--color-text-light);
  font-size: 12px;
}

.post-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.post-author {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 15px;
}

.author-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  overflow: hidden;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-name {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.post-preview {
  display: flex;
  gap: 15px;
  margin-bottom: 15px;
}

.post-content {
  flex: 1;
  overflow: hidden;
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.post-image {
  width: 100px;
  height: 100px;
  border-radius: 6px;
  overflow: hidden;
  position: relative;
}

.post-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-count {
  position: absolute;
  bottom: 0;
  right: 0;
  background-color: rgba(0, 0, 0, 0.5);
  color: white;
  padding: 2px 6px;
  font-size: 12px;
  border-top-left-radius: 6px;
}

.post-stats {
  display: flex;
  gap: 15px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--color-text-light);
  font-size: 14px;
}

.load-more {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  margin-bottom: 20px;
  width: 100%;
}

/* 深色模式下视图切换按钮样式 */
:deep(html.dark) .el-button-group .el-button:not(.el-button--primary) {
  background-color: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.85);
}

:deep(html.dark) .el-button-group .el-button:not(.el-button--primary):hover {
  background-color: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.95);
}

@media (max-width: 992px) {
  .post-grid > div {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .page-title {
    font-size: 28px;
  }

  .page-description {
    font-size: 15px;
  }

  .filter-groups {
    flex-direction: column;
    gap: 12px;
  }

  .sort-and-view-options {
    justify-content: space-between;
    width: 100%;
  }

  .post-preview {
    flex-direction: column;
  }

  .post-image {
    width: 100%;
    height: 180px;
  }
}

@media (max-width: 480px) {
  .page-title {
    font-size: 24px;
  }

  .page-description {
    font-size: 14px;
  }

  .filter-section {
    padding: 12px;
  }
}
</style>