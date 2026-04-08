<template>
  <div class="edit-post-container">
    <div class="page-header theme-card">
      <h1 class="page-title">编辑帖子</h1>
      <p class="page-description">修改您的帖子内容</p>
    </div>

    <div class="post-form theme-card" v-if="!loading">
      <el-form
        ref="postForm"
        :model="formData"
        :rules="formRules"
        label-position="top"
      >
        <!-- 帖子标题 -->
        <el-form-item label="标题" prop="title">
          <el-input
            v-model="formData.title"
            placeholder="请输入帖子标题（2-50个字符）"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <!-- 帖子分类 -->
        <el-form-item label="分类" prop="category">
          <el-select
            v-model="formData.category"
            placeholder="请选择帖子分类"
            style="width: 100%;"
          >
            <el-option
              v-for="category in categories"
              :key="category.value"
              :label="category.label"
              :value="category.value"
            />
          </el-select>
        </el-form-item>

        <!-- 帖子内容 -->
        <el-form-item label="内容" prop="content">
          <el-input
            v-model="formData.content"
            type="textarea"
            placeholder="请输入帖子内容（10-5000个字符）"
            :rows="10"
            maxlength="5000"
            show-word-limit
          />
        </el-form-item>

        <!-- 图片上传 -->
        <el-form-item label="添加图片（可选，最多5张）">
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
          >
            <el-icon><plus /></el-icon>
            <template #tip>
              <div class="upload-tip">
                支持JPG、PNG、GIF，单张图片不超过50MB
              </div>
            </template>
          </el-upload>

          <!-- 隐藏的图片加载检测器 -->
          <div style="display: none;">
            <template v-for="(image, index) in originalPost?.images" :key="index">
              <img
                :src="getImageUrl(image)"
                @load="handleImageLoad($event, index, image)"
                @error="handleImageError($event, index, image)"
                alt="图片加载检测"
              />
            </template>
          </div>
        </el-form-item>

        <!-- 视频上传 -->
        <el-form-item label="添加视频（可选，最多1个）">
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
              <el-icon><video-camera /></el-icon>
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
                <el-icon><delete /></el-icon>
                移除视频
              </el-button>
            </div>
          </div>
        </el-form-item>

        <!-- 提交按钮 -->
        <el-form-item>
          <div class="form-actions">
            <el-button @click="cancelEdit">取消</el-button>
            <el-button
              type="primary"
              @click="submitPost"
              :loading="submitting"
            >
              保存修改
            </el-button>
          </div>
        </el-form-item>
      </el-form>
    </div>

    <!-- 加载状态 -->
    <div class="loading-state" v-else>
      <el-skeleton :rows="10" animated />
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, onMounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCommunityStore } from '../stores/community';
import { useUserStore } from '../stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, VideoCamera, Delete } from '@element-plus/icons-vue';
import { API_URL } from '../config';
import { getImageUrl } from '../utils/imageUtils';

export default defineComponent({
  name: 'EditPost',
  components: {
    Plus,
    VideoCamera,
    Delete
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const communityStore = useCommunityStore();
    const userStore = useUserStore();

    const postId = ref(route.params.id);
    const postForm = ref(null);
    const uploadRef = ref(null);
    const videoUploadRef = ref(null);
    const submitting = ref(false);
    const loading = ref(true);
    const imageList = ref([]);
    const videoList = ref([]);
    const videoPreview = ref('');
    const videoName = ref('');
    const originalPost = ref(null);
    const imageLoading = ref({});
    const imageErrors = ref({});

    // 分类选项
    const categories = [
      { value: '分享心得', label: '分享心得' },
      { value: '求助问答', label: '求助问答' },
      { value: '作品展示', label: '作品展示' },
      { value: '食材百科', label: '食材百科' },
      { value: '厨具推荐', label: '厨具推荐' }
    ];

    // 表单数据
    const formData = reactive({
      title: '',
      category: '',
      content: ''
    });

    // 表单验证规则
    const formRules = {
      title: [
        { required: true, message: '请输入帖子标题', trigger: 'blur' },
        { min: 2, max: 50, message: '标题长度应为2-50个字符', trigger: 'blur' }
      ],
      category: [
        { required: true, message: '请选择帖子分类', trigger: 'change' }
      ],
      content: [
        { required: true, message: '请输入帖子内容', trigger: 'blur' },
        { min: 10, max: 5000, message: '内容长度应为10-5000个字符', trigger: 'blur' }
      ]
    };

    // 获取帖子数据
    const fetchPostData = async () => {
      loading.value = true;

      try {
        const post = await communityStore.fetchPostById(postId.value);
        originalPost.value = post;

        // 填充表单数据
        formData.title = post.title;
        formData.category = post.category;
        formData.content = post.content;

        // 处理已有图片
        if (post.images && post.images.length > 0) {
          console.log('处理已有图片，数量:', post.images.length);

          // 初始化图片加载状态
          post.images.forEach((img, index) => {
            imageLoading.value[index] = true;
            imageErrors.value[index] = false;
          });

          imageList.value = post.images.map((image, index) => {
            const url = getImageUrl(image);
            console.log(`图片 ${index + 1} 处理后的URL:`, url);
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
          // 设置视频列表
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
            const videoUrl = getVideoUrl(post.videos[0]);
            videoName.value = `已有视频1`;

            // 在下一个渲染周期创建视频预览
            nextTick(() => {
              const videoElement = document.createElement('video');
              videoElement.src = videoUrl;
              videoElement.onloadedmetadata = () => {
                videoPreview.value = videoUrl;
                console.log('已有视频预览创建:', videoUrl);
              };
              videoElement.onerror = () => {
                console.error('视频预览加载失败:', videoUrl);
                ElMessage.warning('视频预览加载失败，但您仍可以编辑帖子');
              };
            });
          }
        }

        // 检查是否为作者
        if (!userStore.isAuthenticated || post.author._id !== userStore.user._id) {
          ElMessage.error('您没有权限编辑此帖子');
          router.push({ name: 'PostDetail', params: { id: postId.value } });
        }
      } catch (error) {
        console.error('获取帖子数据失败:', error);
        ElMessage.error('获取帖子数据失败，请稍后再试');
        router.push({ name: 'Community' });
      } finally {
        loading.value = false;
      }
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

        // 从API_URL中获取基础URL
        const baseUrl = API_URL.replace('/api', '');
        console.log('API基础URL:', baseUrl);

        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = videoPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);

        // 构建标准格式的URL
        const fullUrl = `${baseUrl}/uploads/videos/${fileName}`;
        console.log('最终处理后的视频URL:', fullUrl);

        return fullUrl;
      } catch (err) {
        console.error('处理视频URL时出错:', err, '原始路径:', videoPath);
        return '';
      }
    };

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (imagePath) => {
      return getImageUrl(imagePath, true); // 开启调试日志
    };

    // 初始化图片加载状态
    const initImageLoadingState = () => {
      console.log('初始化图片加载状态');
      if (originalPost.value && originalPost.value.images) {
        console.log(`初始化 ${originalPost.value.images.length} 张图片的加载状态`);
        originalPost.value.images.forEach((img, index) => {
          console.log(`设置图片 ${index + 1} 的加载状态为加载中`);
          imageLoading.value[index] = true;
          imageErrors.value[index] = false;
        });
      } else {
        console.log('没有图片需要初始化加载状态');
      }
    };

    // 检查用户是否已登录并获取帖子数据
    onMounted(() => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再编辑帖子');
        router.push({ name: 'Login', query: { redirect: `/post/${postId.value}/edit` } });
        return;
      }

      fetchPostData();
      initImageLoadingState();
    });

    // 处理图片加载成功
    const handleImageLoad = (e, index, image) => {
      console.log(`图片 ${index + 1} 加载成功:`, image);
      console.log(`处理后的图片URL:`, getImageUrlHandler(image));

      // 更新加载状态
      imageLoading.value[index] = false;
      imageErrors.value[index] = false;
    };

    // 处理图片加载错误
    const handleImageError = (e, index, image) => {
      console.error(`图片 ${index + 1} 加载失败:`, e.target?.src);
      console.error(`原始图片路径:`, image);

      // 更新加载状态
      imageLoading.value[index] = false;
      imageErrors.value[index] = true;

      ElMessage.warning(`图片 ${index + 1} 加载失败，但您仍可以编辑帖子`);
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

      console.log('验证图片:', file.name, file.type, file.size, 'Size in MB:', file.size / 1024 / 1024);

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
        console.log('视频预览创建:', videoPreview.value);
      }
    };

    // 处理视频移除
    const handleVideoRemove = (file, fileList) => {
      videoList.value = fileList;
      removeVideoPreview();
    };

    // 移除视频预览
    const removeVideoPreview = () => {
      if (videoPreview.value) {
        URL.revokeObjectURL(videoPreview.value);
        videoPreview.value = '';
        videoName.value = '';
      }
    };

    // 验证视频
    const validateVideo = (file) => {
      const isVideo = file.type === 'video/mp4' || file.type === 'video/webm';
      const isLt100M = file.size / 1024 / 1024 < 100;

      console.log('验证视频:', file.name, file.type, file.size, 'Size in MB:', file.size / 1024 / 1024);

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

    // 取消编辑
    const cancelEdit = () => {
      ElMessageBox.confirm(
        '确定要取消编辑吗？已修改的内容将不会保存。',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '继续编辑',
          type: 'warning'
        }
      ).then(() => {
        router.push({ name: 'PostDetail', params: { id: postId.value } });
      }).catch(() => {
        // 继续编辑，不做处理
      });
    };

    // 提交帖子
    const submitPost = async () => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再编辑帖子');
        router.push({ name: 'Login', query: { redirect: `/post/${postId.value}/edit` } });
        return;
      }

      // 表单验证
      await postForm.value.validate(async (valid) => {
        if (!valid) {
          ElMessage.error('请完善表单信息');
          return;
        }

        submitting.value = true;

        try {
          console.log('开始提交编辑...');

          // 准备帖子数据
          const postData = {
            title: formData.title,
            content: formData.content,
            category: formData.category
          };

          // 处理图片和视频
          const formDataWithFiles = new FormData();

          // 添加文本字段
          for (const key in postData) {
            formDataWithFiles.append(key, postData[key]);
          }

          // 添加新上传的图片
          const newImages = imageList.value.filter(file => !file.existingImage && file.raw);
          newImages.forEach(file => {
            formDataWithFiles.append('images', file.raw);
          });

          // 添加已有图片的路径
          const existingImages = imageList.value.filter(file => file.existingImage).map(file => file.path);
          if (existingImages.length > 0) {
            formDataWithFiles.append('existingImages', JSON.stringify(existingImages));
          }

          // 添加新上传的视频
          const newVideos = videoList.value.filter(file => !file.existingVideo && file.raw);
          newVideos.forEach(file => {
            formDataWithFiles.append('videos', file.raw);
            console.log('添加新视频:', file.name, file.raw.type, file.raw.size);
          });

          // 添加已有视频的路径
          const existingVideos = videoList.value.filter(file => file.existingVideo).map(file => file.path);
          if (existingVideos.length > 0) {
            formDataWithFiles.append('existingVideos', JSON.stringify(existingVideos));
          }

          // 更新帖子
          const updatedPost = await communityStore.updatePost(postId.value, formDataWithFiles);

          ElMessage.success('帖子更新成功！');
          router.push({ name: 'PostDetail', params: { id: updatedPost._id } });
        } catch (error) {
          console.error('更新帖子失败:', error);

          // 提供更详细的错误信息
          let errorMessage = '更新帖子失败，请稍后再试';

          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);

            if (error.response.status === 401) {
              errorMessage = '登录已过期，请重新登录';
              userStore.logout();
              router.push({ name: 'Login', query: { redirect: `/post/${postId.value}/edit` } });
            } else if (error.response.status === 403) {
              errorMessage = '您没有权限编辑此帖子';
              router.push({ name: 'PostDetail', params: { id: postId.value } });
            } else {
              errorMessage = error.response.data.message || errorMessage;
            }
          } else if (error.request) {
            errorMessage = '服务器未响应，请检查网络连接';
          } else {
            errorMessage = error.message || errorMessage;
          }

          ElMessage.error(errorMessage);
        } finally {
          submitting.value = false;
        }
      });
    };

    return {
      postForm,
      uploadRef,
      videoUploadRef,
      formData,
      formRules,
      categories,
      submitting,
      loading,
      imageList,
      videoList,
      videoPreview,
      videoName,
      imageLoading,
      imageErrors,
      originalPost,
      handleImageChange,
      handleImageRemove,
      validateImage,
      handleVideoChange,
      handleVideoRemove,
      validateVideo,
      removeVideoPreview,
      handleImageLoad,
      handleImageError,
      getImageUrl: getImageUrlHandler,
      cancelEdit,
      submitPost,
      getVideoUrl
    };
  }
});
</script>

<style scoped>
.edit-post-container {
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

.post-form {
  padding: 30px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 20px;
}

.upload-tip {
  font-size: 0.85rem;
  color: var(--color-text-light);
  margin-top: 5px;
}

.loading-state {
  padding: 30px;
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

/* 响应式布局 */
@media (max-width: 768px) {
  .edit-post-container {
    padding: 10px;
  }

  .post-form {
    padding: 20px;
  }
}
</style>