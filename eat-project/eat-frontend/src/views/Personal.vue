<template>
  <div class="personal-page">
    <div v-if="!isAuthenticated && !loading" class="not-logged-in">
      <el-empty description="请先登录以访问个人中心">
        <router-link to="/login">
          <el-button type="primary" size="large" round>
            <el-icon><User /></el-icon> 去登录
          </el-button>
        </router-link>
      </el-empty>
    </div>

    <div v-else-if="loading" class="loading-container">
      <div class="loading-animation">
        <div class="loading-spinner"></div>
        <p class="loading-text">加载个人中心...</p>
      </div>
      <el-skeleton style="width: 100%" animated>
        <template #template>
          <div class="skeleton-card">
            <div class="skeleton-header">
              <el-skeleton-item variant="image" style="width: 100px; height: 100px; border-radius: 50%;" />
              <div class="skeleton-user-info">
                <el-skeleton-item variant="h1" style="width: 50%;" />
                <el-skeleton-item variant="text" style="margin-top: 10px; width: 30%;" />
              </div>
            </div>
            <div class="skeleton-stats">
              <div class="skeleton-stat-item">
                <el-skeleton-item variant="text" style="width: 40px; height: 30px;" />
                <el-skeleton-item variant="text" style="width: 60px; height: 20px; margin-top: 5px;" />
              </div>
              <div class="skeleton-stat-item">
                <el-skeleton-item variant="text" style="width: 40px; height: 30px;" />
                <el-skeleton-item variant="text" style="width: 60px; height: 20px; margin-top: 5px;" />
              </div>
              <div class="skeleton-stat-item">
                <el-skeleton-item variant="text" style="width: 40px; height: 30px;" />
                <el-skeleton-item variant="text" style="width: 60px; height: 20px; margin-top: 5px;" />
              </div>
            </div>
          </div>
          <div class="skeleton-tabs">
            <el-skeleton-item variant="text" style="width: 100%; height: 40px;" />
          </div>
          <div class="skeleton-content">
            <el-skeleton-item variant="p" style="width: 100%;" />
            <el-skeleton-item variant="p" style="width: 100%;" />
            <el-skeleton-item variant="p" style="width: 60%;" />
          </div>
        </template>
      </el-skeleton>
    </div>

    <div v-else class="personal-content">
      <!-- 用户信息卡片 -->
      <div class="user-profile-card" :key="preferencesKey">
        <div class="profile-header">
          <div class="avatar-wrapper">
            <div class="user-avatar" v-if="userStore.user && userStore.user.avatar">
              <img :src="getAvatarUrl(userStore.user.avatar)" alt="用户头像" class="avatar-image" />
            </div>
            <div class="user-avatar" v-else>
              {{ profileForm.username && profileForm.username.length > 0 ? profileForm.username.charAt(0).toUpperCase() : '?' }}
            </div>
            <div class="avatar-edit" @click="openUploadDialog">
              <el-icon><Camera /></el-icon>
            </div>
          </div>
          <div class="user-info">
            <h2 class="username">{{ profileForm.username }}</h2>
            <p class="email">{{ profileForm.email }}</p>
          </div>
        </div>
        <div class="profile-stats">
          <div class="stat-item">
            <span class="stat-value">{{ favorites?.length || 0 }}</span>
            <span class="stat-label">收藏</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ dietaryPreferencesCount }}</span>
            <span class="stat-label">饮食偏好</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ tastePreferencesCount }}</span>
            <span class="stat-label">口味偏好</span>
          </div>
        </div>
      </div>

      <!-- 简化的标签页导航 -->
      <div class="tabs-container">
        <div class="custom-tab-header">
          <div
            class="custom-tab-item"
            :class="{ active: activeTab === 'profile' }"
            @click="activeTab = 'profile'"
          >
            <el-icon><User /></el-icon>
            <span>个人资料</span>
          </div>
          <div
            class="custom-tab-item"
            :class="{ active: activeTab === 'preferences' }"
            @click="activeTab = 'preferences'"
          >
            <el-icon><Setting /></el-icon>
            <span>偏好设置</span>
          </div>
          <div
            class="custom-tab-item"
            :class="{ active: activeTab === 'favorites' }"
            @click="activeTab = 'favorites'"
          >
            <el-icon><Star /></el-icon>
            <span>我的收藏</span>
          </div>
        </div>

        <div class="custom-tab-content">
          <!-- 个人资料标签页 -->
          <div v-if="activeTab === 'profile'" class="tab-content profile-section">
            <div class="section-card">
              <div class="card-header">
                <h3>个人资料</h3>
                <p class="subtitle">更新您的个人信息</p>
              </div>

              <!-- 改进的个人资料表单 -->
              <el-form
                ref="profileFormRef"
                :model="profileForm"
                label-position="top"
                :rules="profileRules"
                class="custom-form"
              >
                <el-form-item label="用户名" prop="username">
                  <el-input
                    v-model="profileForm.username"
                    prefix-icon="User"
                    placeholder="请输入用户名"
                  >
                    <template #prefix>
                      <el-icon><User /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>

                <el-form-item label="邮箱" prop="email">
                  <el-input
                    v-model="profileForm.email"
                    disabled
                  >
                    <template #prefix>
                      <el-icon><Message /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>

                <el-form-item label="新密码" prop="password">
                  <el-input
                    v-model="profileForm.password"
                    type="password"
                    show-password
                    placeholder="留空表示不修改"
                  >
                    <template #prefix>
                      <el-icon><Lock /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>

                <el-form-item>
                  <el-button
                    type="primary"
                    @click="updateProfile"
                    :loading="loading"
                    round
                    class="submit-btn"
                  >
                    <el-icon v-if="!loading"><Check /></el-icon>
                    <span>保存修改</span>
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </div>

          <!-- 偏好设置标签页 -->
          <div v-if="activeTab === 'preferences'" class="tab-content preferences-section" :key="preferencesKey">
            <div class="section-card">
              <div class="card-header">
                <h3>偏好设置</h3>
                <p class="subtitle">自定义您的美食推荐偏好</p>
              </div>

              <el-form
                ref="preferencesForm"
                :model="preferencesForm"
                label-position="top"
                class="custom-form"
              >
                <!-- 改进的饮食偏好部分 -->
                <div class="preference-group">
                  <div class="group-header">
                    <span class="preference-icon">🥗</span>
                    <h4>饮食偏好</h4>
                  </div>
                  <div class="tag-cloud">
                    <el-tag
                      v-for="item in dietaryOptions"
                      :key="item.value"
                      :type="isDietarySelected(item.value) ? 'primary' : 'info'"
                      effect="plain"
                      class="preference-tag"
                      @click.stop="toggleDietaryPreference(item.value)"
                      style="cursor: pointer;"
                    >
                      <span class="tag-icon">{{ item.icon }}</span>
                      {{ item.label }}
                    </el-tag>
                  </div>
                </div>

                <!-- 改进的口味偏好部分 -->
                <div class="preference-group">
                  <div class="group-header">
                    <span class="preference-icon">👅</span>
                    <h4>口味偏好</h4>
                  </div>
                  <div class="tag-cloud">
                    <el-tag
                      v-for="item in tasteOptions"
                      :key="item.value"
                      :type="isTasteSelected(item.value) ? 'primary' : 'info'"
                      effect="plain"
                      class="preference-tag"
                      @click.stop="toggleTastePreference(item.value)"
                      style="cursor: pointer;"
                    >
                      <span class="tag-icon">{{ item.icon }}</span>
                      {{ item.label }}
                    </el-tag>
                  </div>
                </div>

                <h3>烹饪难度</h3>
                <el-form-item>
                  <el-radio-group v-model="cookingDifficulty">
                    <el-radio label="轻松上手">轻松上手</el-radio>
                    <el-radio label="小试牛刀">小试牛刀</el-radio>
                    <el-radio label="得心应手">得心应手</el-radio>
                    <el-radio label="大展身手">大展身手</el-radio>
                    <el-radio label="大厨之道">大厨之道</el-radio>
                  </el-radio-group>
                </el-form-item>

                <h3>烹饪时间 ({{ displayCookingTime }} 分钟)</h3>
                <el-form-item>
                  <el-slider
                    v-model="cookingTime"
                    :min="5"
                    :max="120"
                    :step="5"
                    show-stops
                  />
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" @click="updatePreferences" :loading="loading">
                    保存偏好
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </div>

          <!-- 我的收藏标签页 -->
          <div v-if="activeTab === 'favorites'" class="tab-content favorites-section">
            <div class="section-card">
              <div class="card-header">
                <h3>我的收藏</h3>
                <p class="subtitle">您收藏的美食和帖子</p>
              </div>

              <!-- 收藏类型切换 -->
              <div class="favorites-tabs">
                <div
                  class="favorite-tab-item"
                  :class="{ active: activeFavoriteTab === 'recipes' }"
                  @click="activeFavoriteTab = 'recipes'"
                >
                  <el-icon><Bowl /></el-icon>
                  <span>食谱收藏</span>
                </div>
                <div
                  class="favorite-tab-item"
                  :class="{ active: activeFavoriteTab === 'posts' }"
                  @click="activeFavoriteTab = 'posts'"
                >
                  <el-icon><ChatDotSquare /></el-icon>
                  <span>帖子收藏</span>
                </div>
              </div>

              <!-- 食谱收藏列表 -->
              <div v-if="activeFavoriteTab === 'recipes'" class="favorites-content">
                <div class="loading-state" v-if="loadingRecipes">
                  <el-skeleton :rows="3" animated />
                </div>

                <div v-else-if="favorites && favorites.length > 0" class="recipes-grid">
                  <div
                    v-for="recipe in favorites"
                    :key="recipe._id"
                    class="recipe-card"
                    @click="viewRecipeDetails(recipe._id)"
                  >
                    <div class="recipe-image-wrapper">
                      <img
                        v-lazy="getImageUrl(recipe.image)"
                        :alt="recipe.name"
                        class="recipe-image"
                        @error="(e) => handleRecipeImageError(e, recipe)"
                      />
                      <div class="recipe-overlay">
                        <div class="recipe-difficulty">{{ recipe.difficulty }}</div>
                        <div class="recipe-time">
                          <el-icon><Timer /></el-icon>
                          <span>{{ recipe.cookingTime }}分钟</span>
                        </div>
                      </div>
                      <div class="recipe-remove" @click.stop="removeFromFavorites(recipe._id)">
                        <el-icon><Delete /></el-icon>
                      </div>
                    </div>
                    <div class="recipe-info">
                      <h4 class="recipe-name">{{ recipe.name }}</h4>
                      <div class="recipe-meta">
                        <div class="recipe-rating">
                          <el-rate v-model="recipe.averageRating" disabled text-color="#ff9900" size="small" />
                          <span class="rating-value">{{ recipe.averageRating.toFixed(1) }}</span>
                        </div>
                        <div class="recipe-categories">
                          <span v-for="category in recipe.categories.slice(0, 2)" :key="category" class="recipe-category">
                            {{ category }}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else class="empty-state">
                  <el-empty description="暂无收藏的食谱">
                    <router-link to="/recommend">
                      <el-button type="primary" round>
                        <el-icon><Bowl /></el-icon>
                        去浏览食谱
                      </el-button>
                    </router-link>
                  </el-empty>
                </div>
              </div>

              <!-- 帖子收藏列表 -->
              <div v-if="activeFavoriteTab === 'posts'" class="favorites-content">
                <div class="loading-state" v-if="loadingPosts">
                  <el-skeleton :rows="3" animated />
                </div>

                <div v-else-if="postFavorites && postFavorites.length > 0" class="posts-list">
                  <div class="post-list">
                    <post-card
                      v-for="post in postFavorites"
                      :key="post._id"
                      :post="post"
                      :show-remove-button="true"
                      :on-remove="removePostFromFavorites"
                    />
                  </div>

                  <!-- 移除收藏按钮 -->
                  <div class="remove-favorites-section">
                    <el-button
                      v-if="postFavorites.length > 0"
                      type="danger"
                      plain
                      size="small"
                      @click="showRemoveFavoritesDialog = true"
                    >
                      <el-icon><Delete /></el-icon>
                      管理收藏
                    </el-button>
                  </div>
                </div>

                <div v-else class="empty-state">
                  <el-empty description="暂无收藏的帖子">
                    <router-link to="/community">
                      <el-button type="primary" round>
                        <el-icon><ChatDotSquare /></el-icon>
                        去浏览社区
                      </el-button>
                    </router-link>
                  </el-empty>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 头像上传对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      title="上传头像"
      width="400px"
      center
      destroy-on-close
    >
      <el-upload
        class="avatar-uploader"
        action="#"
        :auto-upload="false"
        :show-file-list="false"
        :on-change="handleAvatarChange"
        accept="image/jpeg,image/png,image/gif"
      >
        <img v-if="avatarPreview" :src="avatarPreview" class="avatar-preview" />
        <div v-else class="avatar-uploader-placeholder">
          <el-icon class="avatar-uploader-icon"><Camera /></el-icon>
          <div>点击选择图片</div>
        </div>
      </el-upload>

      <div class="upload-tips">
        <p>支持 JPG、PNG、GIF 格式，文件大小不超过 2MB</p>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="uploadAvatar" :loading="uploading">
            上传
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 收藏管理对话框 -->
    <el-dialog
      v-model="showRemoveFavoritesDialog"
      title="管理收藏帖子"
      width="500px"
      center
      destroy-on-close
    >
      <div class="favorites-manage-dialog">
        <p class="dialog-tip">选择要移除的收藏帖子</p>

        <div class="favorites-list" v-if="postFavorites && postFavorites.length > 0">
          <el-checkbox-group v-model="selectedPostsToRemove">
            <div v-for="post in postFavorites" :key="post._id" class="favorite-item">
              <el-checkbox :label="post._id">
                <div class="favorite-item-content">
                  <div class="favorite-item-image">
                    <img :src="getPostImage(post)" :alt="post.title" />
                  </div>
                  <div class="favorite-item-info">
                    <div class="favorite-item-title">{{ post.title }}</div>
                    <div class="favorite-item-author">{{ post.author?.username || '匿名用户' }}</div>
                  </div>
                </div>
              </el-checkbox>
            </div>
          </el-checkbox-group>
        </div>

        <div class="empty-state" v-else>
          <el-empty description="暂无收藏的帖子" />
        </div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showRemoveFavoritesDialog = false">取消</el-button>
          <el-button type="danger" @click="removeSelectedPosts" :disabled="selectedPostsToRemove.length === 0">
            移除选中 ({{ selectedPostsToRemove.length }})
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, onMounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import axios from 'axios';
import { API_URL } from '../config';
import { getImageUrl, getDefaultImageUrl } from '../utils/imageUtils';
// 直接从 element-plus 导入所有需要的组件
import {
  ElMessage,
  ElForm,
  ElFormItem,
  ElInput,
  ElButton,
  ElTag,
  ElRadio,
  ElRadioGroup,
  ElSlider,
  ElSkeleton,
  ElEmpty,
  ElRate,
  ElUpload,
  ElDialog
} from 'element-plus';
// 导入图标
import { Delete, User, Camera, Setting, Star, Message, Lock, Check, Bowl, Timer } from '@element-plus/icons-vue';
// 导入PostCard组件
import PostCard from '../components/community/PostCard.vue';

export default defineComponent({
  name: 'PersonalPage',
  components: {
    // 图标组件
    Delete,
    User,
    Camera,
    Setting,
    Star,
    Message,
    Lock,
    Check,
    Bowl,
    Timer,
    // Element Plus 组件
    ElForm,
    ElFormItem,
    ElInput,
    ElButton,
    ElTag,
    ElRadio,
    ElRadioGroup,
    ElSlider,
    ElSkeleton,
    ElEmpty,
    ElRate,
    ElUpload,
    ElDialog,
    // 自定义组件
    PostCard
  },
  setup() {
    const router = useRouter();
    const userStore = useUserStore();

    const loading = ref(false);
    const loadingRecipes = ref(false);
    const loadingPosts = ref(false);
    const activeTab = ref('profile');
    const activeFavoriteTab = ref('recipes');
    const favorites = ref([]);
    const postFavorites = ref([]);
    const preferencesKey = ref(0); // 用于强制重新渲染偏好设置部分
    const profileFormRef = ref(null);

    // 头像上传相关
    const uploadDialogVisible = ref(false);
    const avatarFile = ref(null);
    const avatarPreview = ref('');
    const uploading = ref(false);

    // 收藏管理对话框
    const showRemoveFavoritesDialog = ref(false);
    const selectedPostsToRemove = ref([]);

    const isAuthenticated = computed(() => userStore.isAuthenticated);

    // 计算属性：显示烹饪时间
    const displayCookingTime = computed(() => {
      return preferencesForm?.cookingTime ?? 30;
    });

    // 计算属性：饮食偏好数量
    const dietaryPreferencesCount = computed(() => {
      return preferencesForm?.dietaryPreferences?.length || 0;
    });

    // 计算属性：口味偏好数量
    const tastePreferencesCount = computed(() => {
      return preferencesForm?.tastePreferences?.length || 0;
    });

    // 计算属性：烹饪难度
    const cookingDifficulty = computed({
      get: () => preferencesForm?.cookingDifficulty || '轻松上手',
      set: (value) => {
        if (preferencesForm) {
          preferencesForm.cookingDifficulty = value;
          console.log('cookingDifficulty set to:', value);
        }
      }
    });

    // 计算属性：烹饪时间
    const cookingTime = computed({
      get: () => preferencesForm?.cookingTime || 30,
      set: (value) => {
        if (preferencesForm) {
          preferencesForm.cookingTime = value;
          console.log('cookingTime set to:', value);
        }
      }
    });

    // 检查饮食偏好是否被选中
    const isDietarySelected = (value) => {
      if (!preferencesForm) {
        console.warn('preferencesForm is null or undefined in isDietarySelected');
        return false;
      }
      return Array.isArray(preferencesForm.dietaryPreferences) && preferencesForm.dietaryPreferences.includes(value);
    };

    // 检查口味偏好是否被选中
    const isTasteSelected = (value) => {
      if (!preferencesForm) {
        console.warn('preferencesForm is null or undefined in isTasteSelected');
        return false;
      }
      return Array.isArray(preferencesForm.tastePreferences) && preferencesForm.tastePreferences.includes(value);
    };

    const profileForm = reactive({
      username: '',
      email: '',
      password: ''
    });

    const preferencesForm = reactive({
      dietaryPreferences: [],
      tastePreferences: [],
      cookingDifficulty: '轻松上手',
      cookingTime: 30
    });

    // 饮食偏好选项
    const dietaryOptions = [
      { value: '素菜', label: '素菜', icon: '🥬' },
      { value: '荤菜', label: '荤菜', icon: '🍖' },
      { value: '水产', label: '水产', icon: '🐟' },
      { value: '早餐', label: '早餐', icon: '🍳' },
      { value: '主食', label: '主食', icon: '🍚' },
      { value: '汤与粥', label: '汤与粥', icon: '🍲' },
      { value: '饮料', label: '饮料', icon: '🥤' },
      { value: '甜品', label: '甜品', icon: '🍰' },
      { value: '酱料', label: '酱料', icon: '🧂' }
    ];

    // 口味偏好选项
    const tasteOptions = [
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
    ];

    const profileRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
      ],
      password: [
        { min: 6, message: '密码长度至少为6个字符', trigger: 'blur' }
      ]
    };

    onMounted(async () => {
      loading.value = true;
      let initRetries = 0;
      const maxInitRetries = 2;

      // 检查URL查询参数，设置初始标签页
      const checkUrlParams = () => {
        const { tab } = router.currentRoute.value.query;
        console.log('URL查询参数:', router.currentRoute.value.query);

        if (tab && ['profile', 'preferences', 'favorites'].includes(tab)) {
          console.log('从URL参数设置活动标签页:', tab);
          activeTab.value = tab;
        } else {
          console.log('使用默认标签页:', activeTab.value);
        }
      };

      const initializePersonalPage = async () => {
        try {
          console.log('初始化个人中心页面，尝试次数:', initRetries + 1);

          // 首先尝试恢复用户会话
          if (userStore.token && !userStore.user) {
            console.log('检测到token但没有用户数据，尝试恢复会话');
            await userStore.checkAndRestoreSession();
          }

          // 检查认证状态
          if (userStore.isAuthenticated && userStore.user) {
            console.log('用户已认证，加载个人数据');

            try {
              // 加载用户信息
              await loadUserData();

              // 加载收藏 - 不再抛出错误，而是返回成功/失败标志
              const favoritesLoaded = await loadFavorites();
              if (!favoritesLoaded) {
                console.warn('加载收藏失败，但继续加载其他数据');
              }

              // 加载收藏的帖子 - 不再抛出错误，而是返回成功/失败标志
              const postFavoritesLoaded = await loadPostFavorites();
              if (!postFavoritesLoaded) {
                console.warn('加载收藏帖子失败，但继续加载其他数据');
              }

              // 检查URL参数并设置活动标签页
              checkUrlParams();

              console.log('个人中心数据加载完成');
              return true; // 初始化成功
            } catch (dataError) {
              console.error('加载个人数据失败:', dataError);

              // 如果是认证错误，清除登录状态并重定向
              if (dataError.response?.status === 401) {
                ElMessage.warning('登录已过期，请重新登录');
                userStore.logout();
                router.push('/login');
                return false;
              }

              // 其他错误，如果还有重试机会，则重试
              if (initRetries < maxInitRetries) {
                initRetries++;
                ElMessage.info('正在重新加载数据...');
                await new Promise(resolve => setTimeout(resolve, 1000));
                return await initializePersonalPage();
              } else {
                throw dataError; // 重试次数用完，抛出错误
              }
            }
          } else if (userStore.token) {
            // 有token但获取用户信息失败，可能是token过期
            console.log('有token但用户未认证，可能是token过期');
            ElMessage.warning('登录已过期，请重新登录');
            userStore.logout();
            router.push('/login');
            return false;
          } else {
            // 没有token，重定向到登录页
            console.log('没有token，重定向到登录页');
            router.push('/login');
            return false;
          }
        } catch (error) {
          console.error('初始化个人中心失败:', error);

          // 如果还有重试机会，则重试
          if (initRetries < maxInitRetries) {
            initRetries++;
            console.log(`初始化失败，进行第${initRetries}次重试`);
            ElMessage.info('正在重新加载数据...');
            await new Promise(resolve => setTimeout(resolve, 1000));
            return await initializePersonalPage();
          } else {
            // 重试次数用完，显示错误信息
            ElMessage.error('初始化个人中心失败，请刷新页面重试');
            return false;
          }
        }
      };

      try {
        await initializePersonalPage();
      } catch (error) {
        console.error('所有初始化尝试都失败:', error);
        ElMessage.error('初始化个人中心失败，请刷新页面重试');
      } finally {
        loading.value = false;
      }
    });

    const loadUserData = async () => {
      try {
        console.log('Loading user data...');
        const user = userStore.user;
        console.log('User data:', user);

        if (user) {
          profileForm.username = user.username || '';
          profileForm.email = user.email || '';

          console.log('User preferences:', user.preferences);

          // 确保preferences对象存在
          const preferences = user.preferences || {};
          console.log('Preferences after null check:', preferences);

          // 初始化偏好设置，确保即使用户没有设置偏好也有默认值
          console.log('Before initialization, preferencesForm:', JSON.stringify(preferencesForm));

          // 使用空数组作为默认值，并确保返回的是数组类型
          if (Array.isArray(preferences.dietaryPreferences)) {
            preferencesForm.dietaryPreferences = [...preferences.dietaryPreferences];
            console.log('Dietary preferences initialized from user data:', preferencesForm.dietaryPreferences);
          } else {
            preferencesForm.dietaryPreferences = [];
            console.log('Dietary preferences initialized to empty array');
          }

          if (Array.isArray(preferences.tastePreferences)) {
            preferencesForm.tastePreferences = [...preferences.tastePreferences];
            console.log('Taste preferences initialized from user data:', preferencesForm.tastePreferences);
          } else {
            preferencesForm.tastePreferences = [];
            console.log('Taste preferences initialized to empty array');
          }

          preferencesForm.cookingDifficulty = preferences.cookingDifficulty || '轻松上手';
          console.log('Cooking difficulty initialized to:', preferencesForm.cookingDifficulty);

          preferencesForm.cookingTime = preferences.cookingTime || 30;
          console.log('Cooking time initialized to:', preferencesForm.cookingTime);

          console.log('Initialized preferences:', JSON.stringify(preferencesForm));
        } else {
          console.log('User data is null or undefined, initializing preferencesForm with default values');

          // 即使用户数据不存在，也确保 preferencesForm 有默认值
          preferencesForm.dietaryPreferences = [];
          preferencesForm.tastePreferences = [];
          preferencesForm.cookingDifficulty = '轻松上手';
          preferencesForm.cookingTime = 30;

          console.log('Initialized preferences with defaults:', JSON.stringify(preferencesForm));

          throw new Error('无法获取用户数据');
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
        ElMessage.error('加载用户数据失败');

        console.log('Error occurred, ensuring preferencesForm has default values');

        // 确保即使在错误情况下，preferencesForm 也有默认值
        preferencesForm.dietaryPreferences = [];
        preferencesForm.tastePreferences = [];
        preferencesForm.cookingDifficulty = '轻松上手';
        preferencesForm.cookingTime = 30;

        console.log('After error, preferencesForm:', JSON.stringify(preferencesForm));

        throw error; // 重新抛出错误以便上层处理
      }
    };

    const loadFavorites = async () => {
      loadingRecipes.value = true;
      try {
        console.log('开始加载收藏的食谱');
        const result = await userStore.getFavorites();
        console.log('获取收藏食谱成功，数量:', result?.length || 0);
        favorites.value = result || [];

        // 如果收藏为空，记录日志但不显示错误
        if (!result || result.length === 0) {
          console.log('没有收藏的食谱');
        }
      } catch (error) {
        console.error('加载收藏食谱失败:', error);

        // 详细记录错误信息
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        // 显示友好的错误消息
        ElMessage.error('加载收藏失败，请稍后再试');
        favorites.value = []; // 确保在失败时至少有一个空数组

        // 不抛出错误，避免中断整个页面加载
        // 而是返回一个标志，表示加载失败
        return false;
      } finally {
        loadingRecipes.value = false;
      }

      return true;
    };

    // 加载收藏的帖子
    const loadPostFavorites = async () => {
      loadingPosts.value = true;
      try {
        console.log('开始加载收藏的帖子');
        const result = await userStore.getPostFavorites();
        console.log('获取收藏帖子成功，数量:', result?.length || 0);
        postFavorites.value = result || [];

        // 如果收藏为空，记录日志但不显示错误
        if (!result || result.length === 0) {
          console.log('没有收藏的帖子');
        }
      } catch (error) {
        console.error('加载收藏帖子失败:', error);

        // 详细记录错误信息
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        // 显示友好的错误消息
        ElMessage.error('加载收藏帖子失败，请稍后再试');
        postFavorites.value = []; // 确保在失败时至少有一个空数组

        // 不抛出错误，避免中断整个页面加载
        return false;
      } finally {
        loadingPosts.value = false;
      }

      return true;
    };

    // 切换饮食偏好
    const toggleDietaryPreference = (value) => {
      console.log('toggleDietaryPreference called with value:', value);

      try {
        // 确保 preferencesForm 存在
        if (!preferencesForm) {
          console.error('preferencesForm is null or undefined');
          ElMessage.warning('偏好设置数据无效，请刷新页面重试');
          return;
        }

        console.log('Current dietaryPreferences:', preferencesForm.dietaryPreferences);

        // 确保数组已初始化
        if (!Array.isArray(preferencesForm.dietaryPreferences)) {
          console.log('dietaryPreferences is not an array, initializing...');
          preferencesForm.dietaryPreferences = [];
        }

        const index = preferencesForm.dietaryPreferences.indexOf(value);
        if (index === -1) {
          console.log('Adding preference:', value);
          preferencesForm.dietaryPreferences.push(value);
        } else {
          console.log('Removing preference:', value);
          preferencesForm.dietaryPreferences.splice(index, 1);
        }

        console.log('Updated dietaryPreferences:', preferencesForm.dietaryPreferences);
      } catch (error) {
        console.error('Error in toggleDietaryPreference:', error);
        ElMessage.error('操作失败，请刷新页面重试');
      }
    };

    // 切换口味偏好
    const toggleTastePreference = (value) => {
      console.log('toggleTastePreference called with value:', value);

      try {
        // 确保 preferencesForm 存在
        if (!preferencesForm) {
          console.error('preferencesForm is null or undefined');
          ElMessage.warning('偏好设置数据无效，请刷新页面重试');
          return;
        }

        console.log('Current tastePreferences:', preferencesForm.tastePreferences);

        // 确保数组已初始化
        if (!Array.isArray(preferencesForm.tastePreferences)) {
          console.log('tastePreferences is not an array, initializing...');
          preferencesForm.tastePreferences = [];
        }

        const index = preferencesForm.tastePreferences.indexOf(value);
        if (index === -1) {
          console.log('Adding preference:', value);
          preferencesForm.tastePreferences.push(value);
        } else {
          console.log('Removing preference:', value);
          preferencesForm.tastePreferences.splice(index, 1);
        }

        console.log('Updated tastePreferences:', preferencesForm.tastePreferences);
      } catch (error) {
        console.error('Error in toggleTastePreference:', error);
        ElMessage.error('操作失败，请刷新页面重试');
      }
    };

    const updateProfile = async () => {
      // 表单验证
      if (!profileFormRef.value) return;

      const valid = await profileFormRef.value.validate().catch(() => false);
      if (!valid) {
        ElMessage.warning('请检查表单填写是否正确');
        return;
      }

      loading.value = true;

      try {
        // 准备更新数据
        const updateData = {
          username: profileForm.username
        };

        // 只有当密码字段有值时才更新密码
        if (profileForm.password) {
          updateData.password = profileForm.password;
        }

        // 调用API更新用户资料
        const response = await axios.put(
          `${API_URL}/users/profile`,
          updateData,
          { headers: { Authorization: `Bearer ${userStore.token}` } }
        );

        // 更新本地存储的用户信息
        userStore.user = response.data;

        // 如果返回了新token，更新token
        if (response.data.token) {
          userStore.token = response.data.token;
          localStorage.setItem('token', response.data.token);
        }

        ElMessage.success('个人资料已更新');
        profileForm.password = ''; // 清空密码字段
      } catch (error) {
        console.error('Failed to update profile:', error);
        const errorMsg = error.response?.data?.message || '更新个人资料失败';
        ElMessage.error(errorMsg);
      } finally {
        loading.value = false;
      }
    };

    const updatePreferences = async () => {
      console.log('updatePreferences called');

      try {
        // 确保 preferencesForm 存在
        if (!preferencesForm) {
          console.error('preferencesForm is null or undefined');
          ElMessage.error('偏好设置数据无效，请刷新页面重试');
          return;
        }

        console.log('Current preferencesForm state:', JSON.stringify(preferencesForm));
        console.log('Current cookingDifficulty computed value:', cookingDifficulty.value);
        console.log('Current cookingTime computed value:', cookingTime.value);

        // 创建一个新对象，避免直接传递 preferencesForm
        const preferences = {
          dietaryPreferences: Array.isArray(preferencesForm.dietaryPreferences) ? [...preferencesForm.dietaryPreferences] : [],
          tastePreferences: Array.isArray(preferencesForm.tastePreferences) ? [...preferencesForm.tastePreferences] : [],
          cookingDifficulty: preferencesForm.cookingDifficulty || '轻松上手',
          cookingTime: typeof preferencesForm.cookingTime === 'number' ? preferencesForm.cookingTime : 30
        };

        // 验证数据有效性
        if (!preferences.cookingDifficulty) {
          console.warn('cookingDifficulty is empty, using default value');
          preferences.cookingDifficulty = '轻松上手';
        }

        if (!preferences.cookingTime || isNaN(preferences.cookingTime)) {
          console.warn('cookingTime is invalid, using default value');
          preferences.cookingTime = 30;
        }

        console.log('Preferences to update:', JSON.stringify(preferences));

        loading.value = true;

        // 调用 API 更新偏好设置
        console.log('Calling userStore.updatePreferences...');
        const response = await userStore.updatePreferences(preferences);
        console.log('userStore.updatePreferences completed successfully', response);

        // 直接更新 preferencesForm，确保视图更新
        console.log('Directly updating preferencesForm...');
        preferencesForm.dietaryPreferences = [...preferences.dietaryPreferences];
        preferencesForm.tastePreferences = [...preferences.tastePreferences];
        preferencesForm.cookingDifficulty = preferences.cookingDifficulty;
        preferencesForm.cookingTime = preferences.cookingTime;

        // 增加 preferencesKey 的值，强制重新渲染
        preferencesKey.value += 1;
        console.log('Incremented preferencesKey to:', preferencesKey.value);

        // 使用 nextTick 确保 DOM 更新
        await nextTick();
        console.log('nextTick completed, DOM should be updated');

        // 显示成功消息
        ElMessage({
          message: '偏好设置已更新',
          type: 'success',
          duration: 2000
        });

        // 重新加载用户数据，确保显示最新的设置
        console.log('Reloading user data...');
        await loadUserData();
        console.log('User data reloaded successfully');

        // 再次使用 nextTick 确保 DOM 更新
        await nextTick();
        console.log('Second nextTick completed, DOM should be updated again');

        // 打印最终的 preferencesForm 状态
        console.log('Final preferencesForm state:', JSON.stringify(preferencesForm));
      } catch (error) {
        console.error('Failed to update preferences:', error);
        console.error('Error details:', error.response?.data || error.message || error);

        // 显示错误消息
        ElMessage({
          message: '更新偏好设置失败: ' + (error.response?.data?.message || error.message || '未知错误'),
          type: 'error',
          duration: 3000
        });
      } finally {
        loading.value = false;
      }
    };

    const removeFromFavorites = async (recipeId) => {
      try {
        await userStore.removeFromFavorites(recipeId);
        await loadFavorites();
        ElMessage.success('已从收藏中移除');
      } catch (error) {
        console.error('Failed to remove from favorites:', error);
        ElMessage.error('移除收藏失败');
      }
    };

    const viewRecipeDetails = (recipeId) => {
      router.push(`/recipe/${recipeId}`);
    };

    // 查看帖子详情
    const viewPostDetails = (postId) => {
      router.push(`/post/${postId}`);
    };

    // 从收藏中移除帖子
    const removePostFromFavorites = async (postId) => {
      try {
        await userStore.removePostFromFavorites(postId);
        await loadPostFavorites();
        ElMessage.success('已从收藏中移除帖子');
      } catch (error) {
        console.error('Failed to remove post from favorites:', error);
        ElMessage.error('移除帖子收藏失败');
      }
    };

    // 批量移除选中的帖子
    const removeSelectedPosts = async () => {
      if (selectedPostsToRemove.value.length === 0) {
        ElMessage.warning('请先选择要移除的帖子');
        return;
      }

      try {
        const total = selectedPostsToRemove.value.length;
        let success = 0;

        for (const postId of selectedPostsToRemove.value) {
          try {
            await userStore.removePostFromFavorites(postId);
            success++;
          } catch (error) {
            console.error(`移除帖子 ${postId} 失败:`, error);
          }
        }

        // 重新加载收藏列表
        await loadPostFavorites();

        // 清空选择
        selectedPostsToRemove.value = [];

        // 关闭对话框
        showRemoveFavoritesDialog.value = false;

        // 显示结果
        if (success === total) {
          ElMessage.success(`成功移除 ${success} 个帖子`);
        } else {
          ElMessage.warning(`已移除 ${success}/${total} 个帖子，部分操作失败`);
        }
      } catch (error) {
        console.error('批量移除帖子失败:', error);
        ElMessage.error('批量移除操作失败');
      }
    };

    // 获取帖子内容预览
    const getContentPreview = (content) => {
      if (!content) return '';

      // 移除HTML标签
      const plainText = content.replace(/<[^>]+>/g, '');

      // 截取前100个字符作为预览
      return plainText.length > 100
        ? plainText.slice(0, 100) + '...'
        : plainText;
    };

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (imagePath) => {
      return getImageUrl(imagePath, true); // 开启调试日志
    };

    // 使用从imageUtils导入的getDefaultImageUrl函数

    // 导入imageUtils中的getImageUrl函数足够使用
    // 不需要本地实现getImageUrls

    // 获取帖子图片，优先使用displayImage
    const getPostImage = (post) => {
      if (!post) {
        console.log('获取帖子图片失败：帖子对象为空');
        return getDefaultImageUrl('/images/default-post.jpg');
      }

      console.log('获取帖子图片, 帖子ID:', post._id);

      try {
        // 处理特殊情况：视频帖子优先使用封面图
        if (post.type === 'video' || post.contentType === 'video' || post.video) {
          console.log('检测到视频帖子，优先使用视频封面');

          // 尝试使用视频专用封面
          if (post.video && post.video.coverImage) {
            console.log('使用video.coverImage', post.video.coverImage);
            return getImageUrl(post.video.coverImage, true);
          }

          if (post.video && post.video.thumbnail) {
            console.log('使用video.thumbnail', post.video.thumbnail);
            return getImageUrl(post.video.thumbnail, true);
          }

          if (post.coverImage) {
            console.log('使用coverImage', post.coverImage);
            return getImageUrl(post.coverImage, true);
          }

          // 如果都没有，返回默认视频封面
          return '/images/default-video-cover.jpg';
        }

        // 常规处理流程
        // 使用store处理后的displayImage属性
        if (post.displayImage) {
          console.log('使用displayImage', post.displayImage);
          return post.displayImage;
        }

        // 如果没有displayImage，尝试其他可能的图片字段
        if (post.coverImage) {
          console.log('使用coverImage', post.coverImage);
          return getImageUrl(post.coverImage, true);
        }

        if (post.mainImage) {
          console.log('使用mainImage', post.mainImage);
          return getImageUrl(post.mainImage, true);
        }

        // 图片帖子使用第一张图片
        if (post.images && post.images.length > 0) {
          const firstImage = post.images[0];
          const imageUrl = typeof firstImage === 'string' ? firstImage :
                          firstImage.url || firstImage.src || firstImage.path;

          if (imageUrl) {
            console.log('使用第一张图片', imageUrl);
            return getImageUrl(imageUrl, true);
          }
        }

        if (post.image) {
          console.log('使用image字段', post.image);
          return getImageUrl(post.image, true);
        }

        if (post.thumbnail) {
          console.log('使用thumbnail字段', post.thumbnail);
          return getImageUrl(post.thumbnail, true);
        }
      } catch (error) {
        console.error('获取帖子图片时出错:', error);
      }

      // 根据帖子类型返回不同默认图片
      if (post.type === 'video' || post.contentType === 'video' || post.video) {
        console.log('使用默认视频封面');
        return getDefaultImageUrl('/images/default-video-cover.jpg');
      }

      // 默认图片
      console.log('使用默认图片');
      return getDefaultImageUrl('/images/default-post.jpg');
    };

    // 处理食谱图片加载错误
    const handleRecipeImageError = (e, recipe) => {
      console.error('食谱图片加载失败:', e.target?.src, '食谱:', recipe?._id);

      if (!e.target) return;

      try {
        // 记录原始错误的URL
        const originalSrc = e.target.src;
        console.log('原始食谱图片URL:', originalSrc);

        // 尝试多个可能的图片源，并避免重复尝试同一个URL
        if (recipe) {
          // 视频食谱特殊处理
          if (recipe.type === 'video' || recipe.contentType === 'video' || recipe.video) {
            if (recipe.video && recipe.video.coverImage && originalSrc !== getImageUrl(recipe.video.coverImage, true)) {
              console.log('尝试使用视频封面:', recipe.video.coverImage);
              e.target.src = getImageUrl(recipe.video.coverImage, true);
              return;
            }

            if (recipe.coverImage && originalSrc !== getImageUrl(recipe.coverImage, true)) {
              console.log('尝试使用封面图:', recipe.coverImage);
              e.target.src = getImageUrl(recipe.coverImage, true);
              return;
            }

            // 使用默认视频食谱图片
            console.log('使用默认视频食谱图片');
            e.target.src = getDefaultImageUrl('/images/default-video-recipe.jpg');
            return;
          }

          // 常规食谱处理
          // 尝试使用备用图片源
          if (recipe.image && originalSrc !== getImageUrl(recipe.image, true)) {
            console.log('尝试使用原始image字段:', recipe.image);
            e.target.src = getImageUrl(recipe.image, true);
            return;
          }

          if (recipe.thumbnail && originalSrc !== getImageUrl(recipe.thumbnail, true)) {
            console.log('尝试使用thumbnail字段:', recipe.thumbnail);
            e.target.src = getImageUrl(recipe.thumbnail, true);
            return;
          }

          // 尝试使用图片数组中的其他图片
          if (recipe.images && Array.isArray(recipe.images) && recipe.images.length > 0) {
            for (const img of recipe.images) {
              const imgUrl = typeof img === 'string' ? img : (img.url || img.src || img.path);
              if (imgUrl && originalSrc !== getImageUrl(imgUrl, true)) {
                console.log('尝试使用images数组中的图片:', imgUrl);
                e.target.src = getImageUrl(imgUrl, true);
                return;
              }
            }
          }
        }

        // 最后使用默认图片
        console.log('尝试使用默认食谱图片');
        e.target.src = getDefaultImageUrl('/images/default-recipe.jpg');
      } catch (error) {
        console.error('处理食谱图片错误时出现问题:', error);
        e.target.src = getDefaultImageUrl('/images/default-recipe.jpg');
      }
    };

    // 处理帖子图片加载错误
    const handlePostImageError = (e, post) => {
      console.error('帖子图片加载失败:', e.target?.src, '帖子:', post?._id);

      if (!e.target) return;

      try {
        // 记录原始错误的URL
        const originalSrc = e.target.src;
        console.log('原始帖子图片URL:', originalSrc);

        // 尝试多个可能的图片源
        if (post) {
          // 视频帖子特殊处理
          if (post.type === 'video' || post.contentType === 'video' || post.video) {
            // 尝试各种可能的视频封面字段
            if (post.video && post.video.coverImage && originalSrc !== getImageUrl(post.video.coverImage, true)) {
              console.log('尝试使用视频专用封面:', post.video.coverImage);
              e.target.src = getImageUrl(post.video.coverImage, true);
              return;
            }

            if (post.video && post.video.thumbnail && originalSrc !== getImageUrl(post.video.thumbnail, true)) {
              console.log('尝试使用视频缩略图:', post.video.thumbnail);
              e.target.src = getImageUrl(post.video.thumbnail, true);
              return;
            }

            if (post.coverImage && originalSrc !== getImageUrl(post.coverImage, true)) {
              console.log('尝试使用封面图:', post.coverImage);
              e.target.src = getImageUrl(post.coverImage, true);
              return;
            }

            // 所有尝试失败，使用默认视频封面
            console.log('使用默认视频封面');
            // 使用完整的服务器地址
            const backendServer = API_URL.replace('/api', '');
            e.target.src = `${backendServer}/images/default-video-cover.jpg`;
            return;
          }

          // 常规帖子处理
          // 按优先级尝试其他可能的图片源
          const tryField = (field, fieldName) => {
            if (post[field] && originalSrc !== getImageUrl(post[field], true)) {
              console.log(`尝试使用${fieldName}:`, post[field]);
              e.target.src = getImageUrl(post[field], true);
              return true;
            }
            return false;
          };

          // 按优先级尝试各个字段
          if (tryField('coverImage', '封面图')) return;
          if (tryField('mainImage', '主图')) return;
          if (tryField('image', '图片')) return;
          if (tryField('thumbnail', '缩略图')) return;

          // 尝试图片数组
          if (post.images && Array.isArray(post.images) && post.images.length > 0) {
            for (const img of post.images) {
              const imgUrl = typeof img === 'string' ? img : (img.url || img.src || img.path);
              if (imgUrl && originalSrc !== getImageUrl(imgUrl, true)) {
                console.log('尝试使用images数组中的图片:', imgUrl);
                e.target.src = getImageUrl(imgUrl, true);
                return;
              }
            }
          }
        }

        // 所有尝试失败，根据帖子类型使用不同的默认图片
        if (post && (post.type === 'video' || post.contentType === 'video' || post.video)) {
          console.log('帖子是视频类型，使用默认视频封面');
          e.target.src = getDefaultImageUrl('/images/default-video-cover.jpg');
        } else {
          // 普通帖子使用默认图片
          console.log('使用默认帖子图片');
          e.target.src = getDefaultImageUrl('/images/default-post.jpg');
        }
      } catch (error) {
        console.error('处理帖子图片错误时出现问题:', error);
        e.target.src = getDefaultImageUrl('/images/default-post.jpg');
      }
    };

    // 打开上传对话框
    const openUploadDialog = () => {
      uploadDialogVisible.value = true;
      avatarPreview.value = '';
      avatarFile.value = null;
    };

    // 处理头像选择变化
    const handleAvatarChange = (file) => {
      if (!file) return;

      // 检查文件类型
      const isImage = file.raw.type.startsWith('image/');
      // 检查文件大小（小于2MB）
      const isLt2M = file.raw.size / 1024 / 1024 < 2;

      if (!isImage) {
        ElMessage.error('只能上传图片文件！');
        return;
      }

      if (!isLt2M) {
        ElMessage.error('图片大小不能超过2MB！');
        return;
      }

      // 保存文件对象
      avatarFile.value = file.raw;

      // 创建预览
      avatarPreview.value = URL.createObjectURL(file.raw);
    };

    // 上传头像
    const uploadAvatar = async () => {
      if (!avatarFile.value) {
        ElMessage.warning('请先选择图片');
        return;
      }

      uploading.value = true;

      try {
        await userStore.uploadAvatar(avatarFile.value);
        ElMessage.success('头像上传成功');
        uploadDialogVisible.value = false;
      } catch (error) {
        console.error('Failed to upload avatar:', error);
        ElMessage.error('头像上传失败');
      } finally {
        uploading.value = false;
      }
    };

    // 获取头像URL
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) return '';

      // 如果是完整URL，直接返回
      if (avatarPath.startsWith('http')) {
        return avatarPath;
      }

      // 使用配置文件中的后端服务器地址
      const backendServer = API_URL.replace('/api', '');

      // 提取文件名
      const fileName = avatarPath.split(/[/\\]/).pop();

      // 打印调试信息
      console.log('Avatar path:', avatarPath);
      console.log('Backend server:', backendServer);
      console.log('Full avatar URL:', `${backendServer}/uploads/avatars/${fileName}`);

      // 返回完整的头像URL
      return `${backendServer}/uploads/avatars/${fileName}`;
    };

    return {
      loading,
      loadingRecipes,
      loadingPosts,
      activeTab,
      activeFavoriteTab,
      favorites,
      postFavorites,
      isAuthenticated,
      profileForm,
      profileFormRef,
      preferencesForm,
      preferencesKey, // 添加 preferencesKey
      dietaryOptions,
      tasteOptions,
      profileRules,
      toggleDietaryPreference,
      toggleTastePreference,
      updateProfile,
      updatePreferences,
      removeFromFavorites,
      removePostFromFavorites,
      removeSelectedPosts,
      viewRecipeDetails,
      viewPostDetails,
      getContentPreview,
      getImageUrl: getImageUrlHandler,
      // 获取默认图片完整URL路径
      getDefaultImageUrl,
      // 新增的图片处理方法
      getPostImage,
      handleRecipeImageError,
      handlePostImageError,
      // 收藏管理相关
      showRemoveFavoritesDialog,
      selectedPostsToRemove,
      // 通用图片错误处理
      handleImageError: (e) => {
        console.error('图片加载失败:', e.target?.src);
        if (e.target) {
          e.target.src = getDefaultImageUrl('/images/default-image.jpg');
        }
      },
      // 计算属性
      displayCookingTime,
      dietaryPreferencesCount,
      tastePreferencesCount,
      cookingDifficulty,
      cookingTime,
      isDietarySelected,
      isTasteSelected,
      // 头像上传相关
      uploadDialogVisible,
      avatarPreview,
      uploading,
      openUploadDialog,
      handleAvatarChange,
      uploadAvatar,
      getAvatarUrl,
      userStore
    };
  }
});
</script>

<style lang="scss" scoped>
@import '../styles/variables.scss';
@import '../styles/mixins.scss';

.personal-page {
  padding: $spacing-lg 0;
  max-width: 1000px;
  margin: 0 auto;

  @include respond-to(md) {
    padding: $spacing-md $spacing-sm;
  }
}

.page-title {
  font-size: $font-size-xxl;
  color: $text-primary;
  margin-bottom: $spacing-lg;
  text-align: center;
}

.not-logged-in {
  background-color: $background-white;
  border-radius: $radius-lg;
  box-shadow: $shadow-md;
  padding: $spacing-xxl 0;
  text-align: center;
  animation: fadeIn 0.5s ease;
}

.personal-content {
  display: flex;
  flex-direction: column;
  gap: $spacing-xl;
  animation: fadeIn 0.5s ease;
  background-color: transparent;
  box-shadow: none;
  padding: 0;
}

// 用户信息卡片
.user-profile-card {
  background: linear-gradient(135deg, var(--color-background-soft) 0%, var(--color-background-soft) 100%) !important;
  border-radius: $radius-lg;
  box-shadow: $shadow-md;
  padding: $spacing-lg;
  transition: all $transition-normal;

  &:hover {
    transform: translateY(-5px);
    box-shadow: $shadow-lg;
  }
}

.profile-header {
  display: flex;
  align-items: center;
  gap: $spacing-lg;
  margin-bottom: $spacing-lg;

  @include respond-to(sm) {
    flex-direction: column;
    text-align: center;
  }
}

.avatar-wrapper {
  position: relative;
}

.user-avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: $primary-gradient;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: bold;
  box-shadow: $shadow-primary;
  overflow: hidden;

  .avatar-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.avatar-edit {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: var(--color-background-soft);
  color: $primary-color;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: $shadow-sm;
  cursor: pointer;
  transition: all $transition-fast;

  &:hover {
    transform: scale(1.1);
    background-color: $primary-color;
    color: white;
  }
}

.user-info {
  flex: 1;
}

.username {
  font-size: $font-size-xxl;
  color: $text-primary;
  margin: 0 0 $spacing-xs;
}

.email {
  font-size: $font-size-md;
  color: $text-secondary;
  margin: 0;
}

.profile-stats {
  display: flex;
  justify-content: space-around;
  border-top: 1px solid $border-color;
  padding-top: $spacing-md;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-xs;
}

.stat-value {
  font-size: $font-size-xl;
  font-weight: bold;
  color: $primary-color;
}

.stat-label {
  font-size: $font-size-sm;
  color: $text-secondary;
}

// 标签页样式
.tabs-container {
  background-color: var(--color-background-soft) !important;
  border-radius: $radius-lg;
  box-shadow: $shadow-md;
  overflow: hidden;
  padding: $spacing-md;
}

// 自定义标签页样式
.custom-tab-header {
  display: flex;
  border-bottom: 1px solid $border-color;
  margin-bottom: $spacing-md;
}

.custom-tab-item {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-sm $spacing-md;
  font-size: $font-size-md;
  color: $text-secondary;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all $transition-fast;

  &:hover {
    color: $primary-color;
  }

  &.active {
    color: $primary-color;
    border-bottom-color: $primary-color;
    font-weight: 500;
  }

  .el-icon {
    font-size: $font-size-lg;
  }
}

.custom-tab-content {
  padding: $spacing-md 0;
}

.tab-content {
  padding: $spacing-md 0;
}

// 卡片样式
.section-card {
  background-color: var(--color-background-soft) !important;
  border-radius: $radius-lg;
  padding: $spacing-lg;

  @include respond-to(sm) {
    padding: $spacing-md;
  }
}

.card-header {
  margin-bottom: $spacing-lg;

  h3 {
    font-size: $font-size-xl;
    color: $text-primary;
    margin: 0 0 $spacing-xs;
  }

  .subtitle {
    font-size: $font-size-sm;
    color: $text-secondary;
    margin: 0;
  }
}

// 表单样式
.custom-form {
  max-width: 600px;
  margin: 0 auto;

  .el-form-item {
    margin-bottom: $spacing-lg;
  }

  .el-input {
    --el-input-hover-border-color: #{$primary-color};
    --el-input-focus-border-color: #{$primary-color};
  }

  .submit-btn {
    width: 100%;
    margin-top: $spacing-md;
    height: 44px;
    font-size: $font-size-md;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $spacing-xs;

    .el-icon {
      font-size: $font-size-md;
    }
  }
}

// 偏好设置样式
.preference-group {
  margin-bottom: $spacing-xl;
}

.group-header {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-bottom: $spacing-md;

  h4 {
    font-size: $font-size-lg;
    color: $text-primary;
    margin: 0;
  }
}

.preference-icon {
  font-size: 24px;
}

.tag-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-sm;
}

.preference-tag {
  cursor: pointer;
  padding: $spacing-xs $spacing-sm;
  font-size: $font-size-sm;
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  transition: all $transition-fast;
  position: relative;
  overflow: hidden;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  &:active {
    transform: translateY(0);
  }

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(255, 255, 255, 0.2);
    opacity: 0;
    transition: opacity 0.3s;
  }

  &:active::after {
    opacity: 1;
  }

  .tag-icon {
    font-size: 16px;
  }
}

// 原有样式保持不变
h2 {
  font-size: 20px;
  color: #333;
  margin-bottom: 20px;
}

h3 {
  font-size: 16px;
  color: #555;
  margin: 16px 0 8px;
}

.favorites-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.favorite-item {
  display: flex;
  background-color: var(--color-background-soft) !important;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.3s, box-shadow 0.3s;
}

.favorite-item:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.favorite-image {
  width: 120px;
  height: 120px;
  flex-shrink: 0;
}

.favorite-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.favorite-info {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
}

.favorite-info h3 {
  font-size: 18px;
  margin: 0 0 8px;
}

.favorite-info p {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.favorite-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: auto;
}

.difficulty {
  background-color: #f0f0f0;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.cooking-time {
  font-size: 12px;
  color: #888;
}

.post-no-image {
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-background-soft) !important;
}

.post-no-image .el-icon {
  font-size: 40px;
  color: #ccc;
}

.category {
  background-color: #e6f7ff;
  color: #1890ff;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.author {
  font-size: 12px;
  color: #888;
}

.post-stats {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #888;
}

.favorite-actions {
  display: flex;
  align-items: center;
  padding: 0 16px;
}

.loading-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  animation: fadeIn 0.5s ease;
}

.loading-animation {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 20px 0;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 107, 107, 0.2);
  border-left-color: #ff6b6b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  margin-top: 15px;
  color: var(--color-text-secondary);
  font-size: 16px;
  font-weight: 500;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.skeleton-card {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
}

.skeleton-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
}

.skeleton-user-info {
  flex: 1;
}

.skeleton-stats {
  display: flex;
  justify-content: space-around;
  border-top: 1px solid var(--color-border);
  padding-top: 15px;
}

.skeleton-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.skeleton-tabs {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  padding: 15px;
  margin-bottom: 20px;
}

.skeleton-content {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  padding: 20px;
}

.empty-state {
  padding: 40px 0;
  text-align: center;
}

@media (max-width: 768px) {
  .favorite-item {
    flex-direction: column;
  }

  .favorite-image {
    width: 100%;
    height: 160px;
  }

  .favorite-actions {
    padding: 8px 16px 16px;
    justify-content: flex-end;
  }
}

// 动画
// 头像上传相关样式
.avatar-uploader {
  display: flex;
  justify-content: center;
  margin-bottom: $spacing-md;

  .avatar-preview {
    width: 200px;
    height: 200px;
    object-fit: cover;
    border-radius: $radius-md;
    box-shadow: $shadow-sm;
  }

  .avatar-uploader-placeholder {
    width: 200px;
    height: 200px;
    border: 1px dashed $border-color;
    border-radius: $radius-md;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    transition: all $transition-fast;
    background-color: var(--color-background-soft) !important;

    &:hover {
      border-color: $primary-color;
      background-color: rgba($primary-color, 0.05);
    }

    .avatar-uploader-icon {
      font-size: 32px;
      color: $text-secondary;
      margin-bottom: $spacing-sm;
    }
  }
}

.upload-tips {
  text-align: center;
  color: $text-secondary;
  font-size: $font-size-sm;
  margin-bottom: $spacing-md;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
}

/* 收藏管理对话框样式 */
.favorites-manage-dialog {
  max-height: 60vh;
  overflow-y: auto;
}

.dialog-tip {
  margin-bottom: $spacing-md;
  color: $text-secondary;
  font-size: $font-size-sm;
}

.favorites-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.favorite-item {
  padding: $spacing-xs;
  border-radius: $radius-sm;
  transition: background-color $transition-fast;

  &:hover {
    background-color: var(--color-background-mute);
  }
}

.favorite-item-content {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.favorite-item-image {
  width: 60px;
  height: 60px;
  border-radius: $radius-sm;
  overflow: hidden;
  flex-shrink: 0;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.favorite-item-info {
  flex-grow: 1;
  overflow: hidden;
}

.favorite-item-title {
  font-weight: 500;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.favorite-item-author {
  font-size: $font-size-sm;
  color: $text-secondary;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

// 收藏类型标签页
.favorites-tabs {
  display: flex;
  border-bottom: 1px solid $border-color;
  margin-bottom: $spacing-lg;
}

.favorite-tab-item {
  position: relative;
  padding: $spacing-sm $spacing-md;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  color: $text-secondary;
  transition: all $transition-fast;

  &:hover {
    color: $primary-color;
  }

  &.active {
    color: $primary-color;
    font-weight: bold;

    &::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      width: 100%;
      height: 2px;
      background-color: $primary-color;
    }
  }
}

// 食谱列表样式
.recipes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: $spacing-md;

  @include respond-to(sm) {
    grid-template-columns: repeat(2, 1fr);
  }

  @include respond-to(xs) {
    grid-template-columns: 1fr;
  }
}

.recipe-card {
  background-color: var(--color-background-soft);
  border-radius: $radius-md;
  overflow: hidden;
  box-shadow: $shadow-sm;
  transition: all $transition-normal;
  cursor: pointer;

  &:hover {
    transform: translateY(-5px);
    box-shadow: $shadow-md;

    .recipe-image {
      transform: scale(1.05);
    }
  }
}

.recipe-image-wrapper {
  position: relative;
  height: 160px;
  overflow: hidden;
}

.recipe-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform $transition-normal;
}

.recipe-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  padding: $spacing-sm;
  background: linear-gradient(to top, rgba(0,0,0,0.7), transparent);
  display: flex;
  justify-content: space-between;
  color: white;
}

.recipe-difficulty {
  background-color: rgba(255, 107, 107, 0.9);
  padding: 2px 8px;
  border-radius: $radius-sm;
  font-size: $font-size-xs;
}

.recipe-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: $font-size-xs;
}

.recipe-remove {
  position: absolute;
  top: $spacing-xs;
  right: $spacing-xs;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.9);
  color: $error-color;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity $transition-fast;
  z-index: 2;

  .recipe-card:hover & {
    opacity: 1;
  }

  &:hover {
    background-color: $error-color;
    color: white;
  }
}

.recipe-info {
  padding: $spacing-sm;
}

.recipe-name {
  margin: 0 0 $spacing-xs;
  font-size: $font-size-md;
  line-height: 1.3;
  max-height: 2.6em;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.recipe-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.recipe-rating {
  display: flex;
  align-items: center;
  gap: 4px;
}

.rating-value {
  font-size: $font-size-xs;
  color: $warning-color;
}

.recipe-categories {
  display: flex;
  gap: 4px;
}

.recipe-category {
  font-size: $font-size-xs;
  color: $text-secondary;
  background-color: var(--color-background-mute);
  padding: 2px 6px;
  border-radius: $radius-sm;
  white-space: nowrap;
}

// 帖子列表样式
.posts-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

.remove-favorites-section {
  display: flex;
  justify-content: center;
  margin-top: $spacing-md;
}

.post-card {
  display: flex;
  background-color: var(--color-background-soft);
  border-radius: $radius-md;
  overflow: hidden;
  box-shadow: $shadow-sm;
  transition: all $transition-normal;
  cursor: pointer;

  @include respond-to(sm) {
    flex-direction: column;
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: $shadow-md;
  }
}

.post-image-wrapper {
  position: relative;
  width: 180px;
  height: 120px;
  flex-shrink: 0;

  @include respond-to(sm) {
    width: 100%;
    height: 160px;
  }
}

.post-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.post-remove {
  position: absolute;
  top: $spacing-xs;
  right: $spacing-xs;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.9);
  color: $error-color;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity $transition-fast;
  z-index: 2;

  .post-card:hover & {
    opacity: 1;
  }

  &:hover {
    background-color: $error-color;
    color: white;
  }
}

.video-indicator {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;

  .el-icon {
    font-size: 20px;
  }
}

.post-content {
  flex: 1;
  padding: $spacing-md;
  display: flex;
  flex-direction: column;
}

.post-title {
  margin: 0 0 $spacing-xs;
  font-size: $font-size-md;
  line-height: 1.3;
}

.post-excerpt {
  color: $text-secondary;
  font-size: $font-size-sm;
  margin: 0 0 $spacing-sm;
  flex: 1;

  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.post-author {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
}

.author-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}

.author-initial {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: $primary-color;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: $font-size-xs;
}

.author-name {
  font-size: $font-size-xs;
  color: $text-secondary;
}

.post-stats {
  display: flex;
  gap: $spacing-sm;
  font-size: $font-size-xs;
  color: $text-secondary;
}

.post-likes, .post-comments {
  display: flex;
  align-items: center;
  gap: 4px;
}

// 公共样式
.loading-state, .empty-state {
  padding: $spacing-md;
}

.empty-state {
  text-align: center;
}
</style>