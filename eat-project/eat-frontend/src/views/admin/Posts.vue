<template>
  <div class="admin-posts">
    <h1 class="page-title">帖子管理</h1>

    <!-- 搜索和过滤 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索帖子标题或内容"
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

      <el-select v-model="categoryFilter" placeholder="帖子分类" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option
          v-for="category in categories"
          :key="category"
          :label="category"
          :value="category"
        />
      </el-select>
    </div>

    <!-- 帖子列表 -->
    <el-card shadow="hover" class="post-list-card">
      <div class="batch-actions" v-if="selectedPosts.length > 0">
        <el-alert
          type="info"
          :closable="false"
          show-icon
        >
          <template #title>
            已选择 {{ selectedPosts.length }} 个帖子
          </template>
          <template #default>
            <div class="batch-buttons">
              <el-button
                type="danger"
                size="small"
                @click="handleBatchDelete"
              >
                批量删除
              </el-button>
            </div>
          </template>
        </el-alert>
      </div>

      <el-table
        :data="posts"
        style="width: 100%"
        v-loading="loading"
        border
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column prop="title" label="标题" min-width="200" />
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
        <el-table-column prop="category" label="分类" width="120">
          <template #default="scope">
            <el-tag>{{ scope.row.category || '未分类' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="统计" width="180">
          <template #default="scope">
            <div class="post-stats">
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
        <el-table-column label="操作" fixed="right" width="200">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleViewPost(scope.row)"
            >
              查看
            </el-button>
            <el-button
              type="warning"
              size="small"
              @click="handleEditPost(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleDeletePost(scope.row)"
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

    <!-- 帖子详情对话框 -->
    <el-dialog
      v-model="postDetailDialogVisible"
      title="帖子详情"
      width="800px"
      class="post-detail-dialog"
    >
      <div v-if="selectedPost" class="post-detail">
        <h2 class="post-title">{{ selectedPost.title }}</h2>

        <div class="post-meta">
          <div class="author-info">
            <div class="author-avatar" v-if="selectedPost.author?.avatar">
              <img :src="getAvatarUrl(selectedPost.author.avatar)" alt="作者头像" />
            </div>
            <div class="author-avatar" v-else>
              {{ selectedPost.author?.username?.charAt(0).toUpperCase() || '?' }}
            </div>
            <span class="author-name">{{ selectedPost.author?.username || '未知用户' }}</span>
          </div>

          <div class="post-time">
            发布于 {{ formatDate(selectedPost.createdAt) }}
          </div>

          <div class="post-category">
            分类: <el-tag>{{ selectedPost.category || '未分类' }}</el-tag>
          </div>
        </div>

        <div class="post-content">
          {{ selectedPost.content }}
        </div>

        <div class="post-images" v-if="selectedPost.images && selectedPost.images.length > 0">
          <h3>图片附件</h3>
          <div class="image-list">
            <div
              v-for="(image, index) in selectedPost.images"
              :key="index"
              class="image-item"
            >
              <img :src="getImageUrl(image)" alt="帖子图片" @click="previewImage(image)" />
            </div>
          </div>
        </div>

        <div class="post-video" v-if="selectedPost.videos && selectedPost.videos.length > 0">
          <h3>视频附件</h3>
          <video
            controls
            :src="getVideoUrl(selectedPost.videos[0])"
            class="video-player"
            preload="metadata"
            @error="(e) => handleVideoError(e, selectedPost.videos[0])"
            crossorigin="anonymous"
          ></video>
          <div v-if="videoError" class="video-error-message">
            <p>视频加载失败，请检查视频文件或网络连接</p>
            <p>视频路径: {{ selectedPost.videos[0] }}</p>
            <p>处理后URL: {{ getVideoUrl(selectedPost.videos[0]) }}</p>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 帖子编辑对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑帖子"
      width="800px"
      class="post-edit-dialog"
      :close-on-click-modal="false"
      :destroy-on-close="true"
      @closed="handleDialogClosed"
    >
      <div v-if="formLoading" class="form-loading-container">
        <el-skeleton :rows="6" animated />
      </div>
      <div v-else class="post-edit-form">
        <el-form
          :model="editForm"
          :rules="editRules"
          ref="editFormRef"
          label-width="100px"
        >
          <el-form-item label="标题" prop="title">
            <el-input v-model="editForm.title" placeholder="请输入帖子标题" />
          </el-form-item>

          <el-form-item label="分类" prop="category">
            <el-select v-model="editForm.category" placeholder="选择帖子分类">
              <el-option
                v-for="category in categories"
                :key="category"
                :label="category"
                :value="category"
              />
              <el-option label="未分类" value="" />
            </el-select>
          </el-form-item>

          <el-form-item label="内容" prop="content">
            <el-input
              v-model="editForm.content"
              type="textarea"
              :rows="10"
              placeholder="请输入帖子内容"
            />
          </el-form-item>

          <!-- 图片上传 -->
          <el-form-item label="图片（最多5张）">
            <el-upload
              ref="uploadRef"
              action="#"
              list-type="picture-card"
              :auto-upload="false"
              :limit="5"
              :on-change="handleImageChange"
              :on-remove="handleImageRemove"
              :before-upload="validateImage"
              :file-list="imageList"
              accept="image/jpeg,image/png,image/jpg,image/gif"
              drag
            >
              <el-icon class="el-icon--upload"><Plus /></el-icon>
              <div class="el-upload__text">
                拖拽图片到此处，或<em>点击上传</em>
              </div>
              <template #tip>
                <div class="upload-tip">
                  支持JPG、PNG、GIF，单张图片不超过50MB
                </div>
              </template>
            </el-upload>
          </el-form-item>

          <!-- 视频上传 -->
          <el-form-item label="视频（最多1个）">
            <el-upload
              ref="videoUploadRef"
              action="#"
              :auto-upload="false"
              :limit="1"
              :on-change="handleVideoChange"
              :on-remove="handleVideoRemove"
              :before-upload="validateVideo"
              :file-list="videoList"
              accept="video/mp4,video/webm"
              class="video-uploader"
            >
              <el-button type="primary">
                <el-icon><VideoCamera /></el-icon>
                选择视频
              </el-button>
              <template #tip>
                <div class="upload-tip">
                  支持MP4、WebM格式，视频不超过100MB
                </div>
              </template>
            </el-upload>

            <!-- 视频预览 -->
            <div v-if="videoPreview" class="video-preview">
              <video
                controls
                :src="videoPreview"
                class="preview-video"
              ></video>
              <div class="video-preview-info">
                <span>{{ videoName }}</span>
                <el-button
                  type="danger"
                  size="small"
                  @click="removeVideoPreview"
                  class="remove-video-btn"
                >
                  <el-icon><Delete /></el-icon>
                  移除视频
                </el-button>
              </div>
            </div>
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitEdit" :loading="submitting">
            保存修改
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
import { defineComponent, ref, reactive, onMounted, onBeforeUnmount } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, View, Star, ChatLineRound, Plus, VideoCamera, Delete } from '@element-plus/icons-vue';
import api from '../../utils/axios';
import { getImageUrl } from '../../utils/imageUtils';
import { API_URL } from '../../config';

export default defineComponent({
  name: 'AdminPosts',
  components: {
    Search,
    View,
    Star,
    ChatLineRound,
    Plus,
    VideoCamera,
    Delete
  },
  setup() {
    // 状态
    const loading = ref(false);
    const posts = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const searchQuery = ref('');
    const categoryFilter = ref('');
    const categories = ref([]);
    const postDetailDialogVisible = ref(false);
    const selectedPost = ref(null);
    const previewVisible = ref(false);
    const previewImageUrl = ref('');
    const selectedPosts = ref([]);
    const videoError = ref(false);
    const editDialogVisible = ref(false);
    const editFormRef = ref(null);
    const submitting = ref(false);
    const uploadRef = ref(null);
    const videoUploadRef = ref(null);
    const imageList = ref([]);
    const videoList = ref([]);
    const videoPreview = ref('');
    const videoName = ref('');
    const formLoading = ref(false);

    // 编辑表单数据 - 使用reactive对象而非ref
    const editForm = reactive({
      title: '',
      content: '',
      category: ''
    });

    // 编辑表单验证规则
    const editRules = {
      title: [
        { required: true, message: '请输入帖子标题', trigger: 'blur' },
        { min: 2, max: 100, message: '标题长度应为2-100个字符', trigger: 'blur' }
      ],
      content: [
        { required: true, message: '请输入帖子内容', trigger: 'blur' },
        { min: 5, message: '内容长度不能少于5个字符', trigger: 'blur' }
      ]
    };

    // 获取帖子列表
    const fetchPosts = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          search: searchQuery.value,
          category: categoryFilter.value
        };

        const response = await api.get('/admin/posts', { params });

        posts.value = response.data.posts;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取帖子列表失败:', error);
        ElMessage.error('获取帖子列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 获取分类列表
    const fetchCategories = async () => {
      try {
        // 更改为从管理员API获取分类
        const response = await api.get('/admin/posts/categories');

        // 如果API返回错误，使用默认分类
        if (!response.data.categories || !Array.isArray(response.data.categories)) {
          categories.value = [
            '分享心得',
            '求助问答',
            '作品展示',
            '食材百科',
            '厨具推荐'
          ];
        } else {
          categories.value = response.data.categories;
        }
      } catch (error) {
        console.error('获取分类列表失败:', error);
        // 使用默认分类
        categories.value = [
          '分享心得',
          '求助问答',
          '作品展示',
          '食材百科',
          '厨具推荐'
        ];
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchPosts();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchPosts();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchPosts();
    };

    // 查看帖子
    const handleViewPost = (post) => {
      selectedPost.value = post;
      videoError.value = false; // 重置视频错误状态
      postDetailDialogVisible.value = true;

      // 调试输出视频信息
      if (post.videos && post.videos.length > 0) {
        console.log('帖子视频数量:', post.videos.length);
        post.videos.forEach((video, index) => {
          console.log(`视频 ${index + 1}:`, video);
          console.log(`视频 ${index + 1} URL:`, getVideoUrl(video));
        });
      }
    };

    // 编辑帖子
    const handleEditPost = (post) => {
      // 检查post是否存在
      if (!post || !post._id) {
        ElMessage.error('无效的帖子数据');
        return;
      }

      try {
        // 设置表单加载状态
        formLoading.value = true;
        console.log('开始初始化编辑表单，帖子ID:', post._id);

        // 选择帖子 - 在修改表单数据前保存引用
        selectedPost.value = post;

        // 清空之前的上传列表
        imageList.value = [];
        videoList.value = [];
        videoPreview.value = '';
        videoName.value = '';

        // 初始化表单数据
        editForm.title = post.title || '';
        editForm.content = post.content || '';
        editForm.category = post.category || '';

        console.log('初始化表单数据:', {
          title: editForm.title,
          content: editForm.content ? editForm.content.substring(0, 20) + '...' : '',
          category: editForm.category
        });

        // 处理已有图片
        if (post.images && post.images.length > 0) {
          console.log(`处理${post.images.length}张已有图片`);
          imageList.value = post.images.map((image, index) => {
            const url = getImageUrlHandler(image);
            return {
              name: `已有图片${index + 1}`,
              url: url,
              status: 'success',
              existingImage: true,
              path: image
            };
          });
        }

        // 处理已有视频
        if (post.videos && post.videos.length > 0) {
          console.log(`处理${post.videos.length}个已有视频`);
          videoList.value = post.videos.map((video, index) => {
            const url = getVideoUrl(video);
            return {
              name: `已有视频${index + 1}`,
              url: url,
              status: 'success',
              existingVideo: true,
              path: video
            };
          });

          // 如果有视频，创建预览
          if (post.videos.length > 0) {
            videoPreview.value = getVideoUrl(post.videos[0]);
            videoName.value = `已有视频1`;
          }
        }

        // 打开对话框，此时数据已初始化完成
        editDialogVisible.value = true;

        // 在下一个事件循环中重置表单校验结果，并取消加载状态
        setTimeout(() => {
          if (editFormRef.value) {
            editFormRef.value.clearValidate();
            console.log('表单验证已重置');
          }
          // 取消加载状态
          formLoading.value = false;
          console.log('编辑表单初始化完成');
        }, 300);
      } catch (error) {
        console.error('初始化编辑表单失败:', error);
        ElMessage.error('初始化编辑表单失败，请重试');
        formLoading.value = false;
        editDialogVisible.value = false;
      }
    };

    // 删除帖子
    const handleDeletePost = async (post) => {
      try {
        await ElMessageBox.confirm(
          `确定要删除帖子 "${post.title}" 吗？删除后将无法恢复，相关评论也会被删除。`,
          '删除帖子',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        await api.delete(`/admin/posts/${post._id}`);

        // 从列表中移除
        posts.value = posts.value.filter(p => p._id !== post._id);
        total.value -= 1;

        ElMessage.success('帖子已删除');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除帖子失败:', error);
          ElMessage.error('删除帖子失败，请稍后再试');
        }
      }
    };

    // 预览图片
    const previewImage = (image) => {
      previewImageUrl.value = getImageUrl(image);
      previewVisible.value = true;
    };

    // 处理视频加载错误
    const handleVideoError = (event, videoPath) => {
      console.error('视频加载失败:', event);
      console.error('视频路径:', videoPath);
      console.error('视频URL:', getVideoUrl(videoPath));
      videoError.value = true;

      // 尝试记录更多错误信息
      const videoElement = event.target;
      if (videoElement) {
        console.error('视频元素错误代码:', videoElement.error ? videoElement.error.code : '未知');
        console.error('视频元素错误消息:', videoElement.error ? videoElement.error.message : '未知');
      }

      ElMessage.error('视频加载失败，请检查视频文件或网络连接');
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

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (image) => {
      return getImageUrl(image, false); // 不需要调试日志
    };

    // 获取视频URL
    const getVideoUrl = (videoPath) => {
      if (!videoPath) {
        console.log('视频路径为空');
        return '';
      }

      try {
        console.log('原始视频路径:', videoPath);

        // 如果是完整URL，直接返回
        if (videoPath.startsWith('http')) {
          console.log('视频已经是完整URL，直接返回:', videoPath);
          return videoPath;
        }

        // 使用配置文件中的后端服务器地址
        const backendServer = API_URL.replace('/api', '');
        console.log('后端服务器地址:', backendServer);

        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = videoPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);

        // 构建标准格式的URL
        const fullUrl = `${backendServer}/uploads/videos/${fileName}`;
        console.log('最终处理后的视频URL:', fullUrl);

        return fullUrl;
      } catch (err) {
        console.error('处理视频URL时出错:', err, '原始路径:', videoPath);
        return '';
      }
    };

    // 处理选择变化
    const handleSelectionChange = (selection) => {
      selectedPosts.value = selection;
    };

    // 处理批量删除
    const handleBatchDelete = async () => {
      try {
        await ElMessageBox.confirm(
          `确定要删除选中的 ${selectedPosts.value.length} 个帖子吗？删除后将无法恢复，相关评论也会被删除。`,
          '批量删除帖子',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const postIds = selectedPosts.value.map(post => post._id);
        const response = await api.post('/admin/posts/batch-delete', { postIds });

        // 刷新帖子列表
        fetchPosts();

        // 清空选择
        selectedPosts.value = [];

        ElMessage.success(response.data.message || '批量删除成功');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量删除帖子失败:', error);
          ElMessage.error('批量删除帖子失败，请稍后再试');
        }
      }
    };

    // 提交编辑
    const submitEdit = async () => {
      // 检查选中的帖子
      if (!selectedPost.value || !selectedPost.value._id) {
        ElMessage.error('没有选中的帖子或帖子ID无效');
        return;
      }

      // 检查表单引用
      if (!editFormRef.value) {
        ElMessage.error('表单引用无效');
        return;
      }

      try {
        // 表单验证
        const valid = await editFormRef.value.validate()
          .then(() => true)
          .catch(() => false);

        if (!valid) {
          ElMessage.error('请完善表单信息');
          return;
        }

        // 设置提交状态
        submitting.value = true;

        // 准备帖子数据
        const postData = new FormData();
        postData.append('title', editForm.title || '');
        postData.append('content', editForm.content || '');
        postData.append('category', editForm.category || '');

        // 处理图片
        try {
          // 添加新上传的图片
          const newImages = imageList.value.filter(file => !file.existingImage && file.raw);
          if (newImages.length > 0) {
            // 再次验证文件大小和类型
            for (const file of newImages) {
              const isValid = validateImage(file.raw);
              if (!isValid) {
                submitting.value = false;
                return; // 验证失败，提前返回
              }
              postData.append('images', file.raw);
            }
          }

          // 添加已有图片的路径
          const existingImages = imageList.value.filter(file => file.existingImage).map(file => file.path);
          if (existingImages.length > 0) {
            postData.append('existingImages', JSON.stringify(existingImages));
          }
        } catch (fileError) {
          console.error('处理图片文件时出错:', fileError);
          ElMessage.error('处理图片文件时出错，请检查文件格式');
          submitting.value = false;
          return;
        }

        // 处理视频
        try {
          // 添加新上传的视频
          const newVideos = videoList.value.filter(file => !file.existingVideo && file.raw);
          if (newVideos.length > 0) {
            // 再次验证文件大小和类型
            for (const file of newVideos) {
              const isValid = validateVideo(file.raw);
              if (!isValid) {
                submitting.value = false;
                return; // 验证失败，提前返回
              }
              postData.append('videos', file.raw);
            }
          }

          // 添加已有视频的路径
          const existingVideos = videoList.value.filter(file => file.existingVideo).map(file => file.path);
          if (existingVideos.length > 0) {
            postData.append('existingVideos', JSON.stringify(existingVideos));
          }
        } catch (fileError) {
          console.error('处理视频文件时出错:', fileError);
          ElMessage.error('处理视频文件时出错，请检查文件格式');
          submitting.value = false;
          return;
        }

        try {
          // 发送请求
          await api.put(`/admin/posts/${selectedPost.value._id}`, postData);

          // 更新本地数据
          const index = posts.value.findIndex(p => p._id === selectedPost.value._id);
          if (index !== -1) {
            posts.value[index] = {
              ...posts.value[index],
              title: editForm.title,
              content: editForm.content,
              category: editForm.category
            };
          }

          ElMessage.success('帖子修改成功');
          editDialogVisible.value = false;

          // 清空选中的帖子和表单数据
          selectedPost.value = null;
          editForm.title = '';
          editForm.content = '';
          editForm.category = '';

          // 刷新帖子列表获取最新数据
          fetchPosts();
        } catch (apiError) {
          console.error('修改帖子失败:', apiError);
          if (apiError?.response?.data?.message) {
            ElMessage.error(apiError.response.data.message);
          } else {
            ElMessage.error('修改帖子失败，请稍后再试');
          }
        }
      } catch (error) {
        console.error('提交表单时出错:', error);
        ElMessage.error('提交表单时出错，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 处理图片变更
    const handleImageChange = (file, fileList) => {
      // 保留已有图片和新上传的图片
      imageList.value = fileList;
    };

    // 处理图片移除
    const handleImageRemove = (file, fileList) => {
      imageList.value = fileList;
    };

    // 验证图片
    const validateImage = (file) => {
      const isImage = file.type === 'image/jpeg' ||
                     file.type === 'image/png' ||
                     file.type === 'image/jpg' ||
                     file.type === 'image/gif';

      const isLt50M = file.size / 1024 / 1024 < 50;

      if (!isImage) {
        ElMessage.error('只能上传JPG、PNG、GIF格式的图片！');
        return false;
      }

      if (!isLt50M) {
        ElMessage.error('图片大小不能超过50MB！');
        return false;
      }

      return true;
    };

    // 处理视频变更
    const handleVideoChange = (file, fileList) => {
      videoList.value = fileList;

      if (file.raw) {
        // 创建视频预览
        videoPreview.value = URL.createObjectURL(file.raw);
        videoName.value = file.name;
      }
    };

    // 处理视频移除
    const handleVideoRemove = (file, fileList) => {
      videoList.value = fileList;
      removeVideoPreview();
    };

    // 移除视频预览
    const removeVideoPreview = () => {
      // 清理视频预览URL资源
      if (videoPreview.value && videoPreview.value.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(videoPreview.value);
          console.log('视频预览资源已释放');
        } catch (error) {
          console.error('释放视频预览资源失败:', error);
        }
      }

      // 重置相关状态
      videoPreview.value = '';
      videoName.value = '';

      // 清空视频上传列表
      if (videoUploadRef.value) {
        videoUploadRef.value.clearFiles();
      }
      videoList.value = [];
    };

    // 验证视频
    const validateVideo = (file) => {
      const isVideo = file.type === 'video/mp4' || file.type === 'video/webm';
      const isLt100M = file.size / 1024 / 1024 < 100;

      if (!isVideo) {
        ElMessage.error('只能上传MP4、WebM格式的视频！');
        return false;
      }

      if (!isLt100M) {
        ElMessage.error('视频大小不能超过100MB！');
        return false;
      }

      return true;
    };

    // 处理对话框关闭
    const handleDialogClosed = () => {
      // 清空表单数据
      editForm.title = '';
      editForm.content = '';
      editForm.category = '';

      // 清理图片资源
      imageList.value.forEach(file => {
        // 如果有blob URL，需要释放
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });
      imageList.value = [];

      // 清理视频资源
      videoList.value.forEach(file => {
        // 如果有blob URL，需要释放
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });
      videoList.value = [];

      // 清理视频预览
      if (videoPreview.value && videoPreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreview.value);
      }
      videoPreview.value = '';
      videoName.value = '';

      // 重置加载状态
      formLoading.value = false;
      submitting.value = false;

      // 清空选中的帖子
      selectedPost.value = null;

      console.log('编辑对话框已完全清理');
    };

    // 组件卸载前的清理工作
    onBeforeUnmount(() => {
      // 清理所有blob URL资源
      if (videoPreview.value && videoPreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreview.value);
      }

      // 清理图片列表中的blob URL
      imageList.value.forEach(file => {
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });

      // 清理视频列表中的blob URL
      videoList.value.forEach(file => {
        if (file.url && file.url.startsWith('blob:')) {
          URL.revokeObjectURL(file.url);
        }
      });

      console.log('组件销毁前资源已清理');
    });

    onMounted(() => {
      fetchPosts();
      fetchCategories();
    });

    return {
      loading,
      posts,
      total,
      currentPage,
      pageSize,
      searchQuery,
      categoryFilter,
      categories,
      postDetailDialogVisible,
      selectedPost,
      previewVisible,
      previewImageUrl,
      videoError,
      handleVideoError,
      selectedPosts,
      editDialogVisible,
      editForm,
      editRules,
      submitting,
      editFormRef,
      uploadRef,
      videoUploadRef,
      imageList,
      videoList,
      videoPreview,
      videoName,
      formLoading,
      handleSearch,
      handleSizeChange,
      handleCurrentChange,
      handleViewPost,
      handleEditPost,
      handleDeletePost,
      previewImage,
      formatDate,
      getAvatarUrl,
      getImageUrl: getImageUrlHandler,
      getVideoUrl,
      handleSelectionChange,
      handleBatchDelete,
      submitEdit,
      handleImageChange,
      handleImageRemove,
      validateImage,
      handleVideoChange,
      handleVideoRemove,
      validateVideo,
      removeVideoPreview,
      handleDialogClosed
    };
  }
});
</script>

<style scoped>
.admin-posts {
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

.post-list-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.video-player {
  width: 100%;
  max-width: 640px;
  height: auto;
  border-radius: 8px;
  margin-bottom: 10px;
}

.video-error-message {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 10px;
  border-radius: 4px;
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.5;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--el-color-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: bold;
  overflow: hidden;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-name {
  max-width: 80px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.post-stats {
  display: flex;
  gap: 10px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.post-title {
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 22px;
  font-weight: 500;
}

.post-meta {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 20px;
  flex-wrap: wrap;
}

.post-time, .post-category {
  color: var(--color-text-secondary);
  font-size: 14px;
}

.post-content {
  margin-bottom: 20px;
  line-height: 1.6;
  white-space: pre-wrap;
  padding: 15px;
  background-color: var(--el-fill-color-light);
  border-radius: 4px;
}

.post-images {
  margin-bottom: 20px;
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.image-item {
  width: 150px;
  height: 150px;
  overflow: hidden;
  border-radius: 4px;
  cursor: pointer;
  position: relative;
}

.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.image-item:hover img {
  transform: scale(1.05);
}

.post-video {
  margin-bottom: 20px;
}

.video-player {
  width: 100%;
  max-width: 640px;
  border-radius: 4px;
}

.batch-actions {
  margin-bottom: 15px;
}

.batch-buttons {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

/* 编辑表单样式 */
.post-edit-dialog :deep(.el-textarea__inner) {
  font-family: inherit;
  line-height: 1.6;
}

/* 图片和视频上传样式 */
.upload-tip {
  font-size: 0.85rem;
  color: var(--color-text-light);
  margin-top: 5px;
}

.video-uploader {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.video-preview {
  margin-top: 15px;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  background-color: #f5f7fa;
}

.preview-video {
  width: 100%;
  max-height: 400px;
  object-fit: contain;
  background-color: #000;
}

.video-preview-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background-color: #f5f7fa;
  border-top: 1px solid #ebeef5;
}

.remove-video-btn {
  margin-left: 10px;
}

.loading-edit-form {
  padding: 20px;
  min-height: 300px;
}

/* 表单加载状态容器 */
.form-loading-container {
  padding: 30px 20px;
  min-height: 400px;
}

/* 视频上传增强样式 */
.video-uploader :deep(.el-upload-list) {
  width: 100%;
}

.video-uploader :deep(.el-upload-list__item) {
  width: 100%;
  margin-top: 8px;
  padding: 10px;
  border-radius: 4px;
  background-color: #f5f7fa;
}

.video-preview-info span {
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 增强表单验证可视化效果 */
.post-edit-dialog :deep(.el-form-item.is-error) {
  margin-bottom: 22px;
}

.post-edit-dialog :deep(.el-form-item__error) {
  font-weight: 500;
}
</style>