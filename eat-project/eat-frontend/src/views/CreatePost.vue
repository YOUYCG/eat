<template>
  <div class="create-post-container">
    <div class="page-header theme-card">
      <h1 class="page-title">发布新帖子</h1>
      <p class="page-description">分享您的美食心得，与社区成员交流</p>
    </div>

    <div class="post-form theme-card">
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

        <!-- 上传进度显示 -->
        <el-form-item v-if="showProgress">
          <el-progress
            :percentage="uploadProgress"
            :format="percentFormat"
            status="success"
            class="upload-progress"
          />
        </el-form-item>

        <!-- 提交按钮 -->
        <el-form-item>
          <div class="form-actions">
            <el-button @click="cancelCreate">取消</el-button>
            <el-button
              type="primary"
              @click="submitPost"
              :loading="submitting"
            >
              发布帖子
            </el-button>
          </div>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useCommunityStore } from '../stores/community';
import { useUserStore } from '../stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, VideoCamera, Delete } from '@element-plus/icons-vue';
import axios from 'axios';
import { API_URL } from '../config';

export default defineComponent({
  name: 'CreatePost',
  components: {
    Plus,
    VideoCamera,
    Delete
  },
  setup() {
    const router = useRouter();
    const communityStore = useCommunityStore();
    const userStore = useUserStore();

    const postForm = ref(null);
    const uploadRef = ref(null);
    const videoUploadRef = ref(null);
    const submitting = ref(false);
    const imageList = ref([]);
    const videoList = ref([]);
    const videoPreview = ref('');
    const videoName = ref('');
    const uploadProgress = ref(0);
    const showProgress = ref(false);

    // 格式化上传进度百分比
    const percentFormat = (percentage) => {
      return percentage === 100 ? '上传完成' : `${percentage}%`;
    };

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

    // 检查用户是否已登录
    onMounted(() => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再发布帖子');
        router.push({ name: 'Login', query: { redirect: '/community/create' } });
      }
    });

    // 处理图片变更
    const handleImageChange = (file, fileList) => {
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

    // 取消创建
    const cancelCreate = () => {
      ElMessageBox.confirm(
        '确定要取消发布吗？已编辑的内容将不会保存。',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '继续编辑',
          type: 'warning'
        }
      ).then(() => {
        router.push({ name: 'Community' });
      }).catch(() => {
        // 继续编辑，不做处理
      });
    };

    // 提交帖子
    const submitPost = async () => {
      if (!userStore.isAuthenticated) {
        ElMessage.warning('请先登录后再发布帖子');
        router.push({ name: 'Login', query: { redirect: '/community/create' } });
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
          console.log('开始提交帖子...');
          console.log('用户认证状态:', userStore.isAuthenticated);
          console.log('用户Token:', userStore.token ? '已设置' : '未设置');

          // 准备帖子数据
          const postData = {
            title: formData.title,
            content: formData.content,
            category: formData.category
          };

          console.log('帖子数据:', postData);

          // 如果有图片或视频，添加到formData
          if (imageList.value.length > 0 || videoList.value.length > 0) {
            console.log('处理文件上传，图片数量:', imageList.value.length, '视频数量:', videoList.value.length);

            const formDataWithFiles = new FormData();

            // 添加文本字段
            for (const key in postData) {
              formDataWithFiles.append(key, postData[key]);
              console.log(`添加字段 ${key}:`, postData[key]);
            }

            // 添加图片
            if (imageList.value.length > 0) {
              imageList.value.forEach((file, index) => {
                if (file.raw) {
                  console.log(`添加图片 ${index}:`, file.raw.name, file.raw.type, file.raw.size);
                  formDataWithFiles.append('images', file.raw);
                } else {
                  console.error(`图片 ${index} 没有raw属性:`, file);
                }
              });
            }

            // 添加视频
            if (videoList.value.length > 0) {
              let hasValidVideo = false;

              for (let index = 0; index < videoList.value.length; index++) {
                const file = videoList.value[index];
                if (file.raw) {
                  const videoFile = file.raw;
                  console.log(`添加视频 ${index}:`, {
                    name: videoFile.name,
                    type: videoFile.type,
                    size: videoFile.size,
                    sizeInMB: (videoFile.size / 1024 / 1024).toFixed(2) + 'MB',
                    lastModified: new Date(videoFile.lastModified).toISOString()
                  });

                  // 验证视频文件类型
                  if (!videoFile.type.startsWith('video/')) {
                    console.error(`视频文件类型不正确: ${videoFile.type}`);
                    ElMessage.warning(`文件 "${videoFile.name}" 不是有效的视频文件类型`);
                    submitting.value = false;
                    return; // 阻止表单提交
                  }

                  // 验证视频文件大小
                  const maxSize = 100 * 1024 * 1024; // 100MB
                  if (videoFile.size > maxSize) {
                    console.error(`视频文件太大: ${(videoFile.size / 1024 / 1024).toFixed(2)}MB > 100MB`);
                    ElMessage.warning(`视频文件 "${videoFile.name}" 太大，请上传小于100MB的视频文件`);
                    submitting.value = false;
                    return; // 阻止表单提交
                  }

                  formDataWithFiles.append('videos', videoFile);
                  hasValidVideo = true;
                } else {
                  console.error(`视频 ${index} 没有raw属性:`, file);
                }
              }

              // 验证FormData中是否包含视频文件
              console.log('FormData是否包含videos字段:', formDataWithFiles.has('videos'));

              // 如果没有有效的视频文件，但用户选择了视频，显示警告
              if (!hasValidVideo && videoList.value.length > 0) {
                console.error('没有有效的视频文件');
                ElMessage.warning('没有有效的视频文件，请重新选择');
                submitting.value = false;
                return; // 阻止表单提交
              }
            }

            // 检查FormData内容
            console.log('FormData字段:', [...formDataWithFiles.keys()]);

            // 显示上传进度
            showProgress.value = true;
            uploadProgress.value = 0;

            // 创建带有上传进度的axios实例
            const axiosWithProgress = axios.create({
              baseURL: API_URL,
              timeout: 300000,
              headers: {
                'Authorization': `Bearer ${userStore.token}`
              }
            });

            // 删除Content-Type，让浏览器自动设置
            delete axiosWithProgress.defaults.headers.common['Content-Type'];

            console.log('发送带文件的帖子请求...');
            console.log('请求URL:', `${API_URL}/posts`);

            // 添加请求配置日志
            console.log('请求配置:', {
              url: `${API_URL}/posts`,
              method: 'POST',
              headers: axiosWithProgress.defaults.headers,
              timeout: axiosWithProgress.defaults.timeout
            });

            // 使用带进度的axios实例发送请求
            const response = await axiosWithProgress.post('/posts', formDataWithFiles, {
              onUploadProgress: (progressEvent) => {
                const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                uploadProgress.value = percentCompleted;
                console.log(`上传进度: ${percentCompleted}%`);

                // 添加更详细的上传进度日志
                if (percentCompleted % 10 === 0 || percentCompleted === 100) {
                  console.log(`上传进度详情:`, {
                    loaded: progressEvent.loaded,
                    total: progressEvent.total,
                    percentage: percentCompleted
                  });
                }
              }
            });

            console.log('上传完成，响应状态:', response.status);
            console.log('响应头:', response.headers);

            const newPost = response.data;

            // 隐藏进度条
            showProgress.value = false;

            console.log('帖子创建成功:', newPost);
            ElMessage.success('帖子发布成功！');
            router.push({ name: 'PostDetail', params: { id: newPost._id } });
          } else {
            // 创建帖子（不带文件）
            console.log('发送不带文件的帖子请求...');
            const newPost = await communityStore.createPost(postData);

            console.log('帖子创建成功:', newPost);
            ElMessage.success('帖子发布成功！');
            router.push({ name: 'PostDetail', params: { id: newPost._id } });
          }
        } catch (error) {
          console.error('发布帖子失败:', error);

          // 重置上传进度
          showProgress.value = false;

          // 提供更详细的错误信息
          let errorMessage = '发布帖子失败，请稍后再试';

          if (error.response) {
            console.error('错误状态码:', error.response.status);
            console.error('错误数据:', error.response.data);
            console.error('错误头:', error.response.headers);

            // 处理不同的错误状态码
            if (error.response.status === 413) {
              errorMessage = '文件太大，无法上传。请尝试上传小于100MB的视频文件。';
            } else if (error.response.status === 415) {
              errorMessage = '不支持的文件类型。请上传MP4或WebM格式的视频文件。';
            } else if (error.response.status === 401) {
              errorMessage = '未授权，请重新登录。';
              // 可以添加重定向到登录页面的逻辑
              router.push({ name: 'Login', query: { redirect: '/community/create' } });
            } else {
              errorMessage = error.response.data.message || errorMessage;
            }
          } else if (error.request) {
            console.error('未收到响应，请求:', error.request);
            console.error('请求配置:', error.config);

            if (error.code === 'ECONNABORTED') {
              errorMessage = '上传超时，请尝试上传小一点的视频文件或检查网络连接';
            } else {
              errorMessage = '服务器未响应，请检查网络连接';
            }
          } else {
            console.error('请求配置错误:', error.message);
            errorMessage = error.message || errorMessage;
          }

          ElMessage.error(errorMessage);

          // 添加更多调试信息
          console.error('错误详情:', {
            name: error.name,
            message: error.message,
            stack: error.stack,
            code: error.code
          });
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
      imageList,
      videoList,
      videoPreview,
      videoName,
      uploadProgress,
      showProgress,
      percentFormat,
      handleImageChange,
      handleImageRemove,
      validateImage,
      handleVideoChange,
      handleVideoRemove,
      validateVideo,
      removeVideoPreview,
      cancelCreate,
      submitPost
    };
  }
});
</script>

<style scoped>
.create-post-container {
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

.upload-progress {
  margin: 20px 0;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 响应式布局 */
@media (max-width: 768px) {
  .create-post-container {
    padding: 10px;
  }

  .post-form {
    padding: 20px;
  }

  .preview-video {
    max-height: 250px;
  }
}
</style>