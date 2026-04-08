<template>
  <div class="comment-section theme-card">
    <h3 class="comment-section-title">评论区</h3>
    
    <!-- 评论输入框 -->
    <div class="comment-input-container" v-if="isLoggedIn">
      <div class="user-avatar">
        <el-avatar 
          v-if="userStore.user && userStore.user.avatar" 
          :src="getAvatarUrl(userStore.user.avatar)" 
          :size="40"
        >
          {{ userStore.user ? userStore.user.username.charAt(0) : '?' }}
        </el-avatar>
        <el-avatar v-else :size="40">
          {{ userStore.user ? userStore.user.username.charAt(0) : '?' }}
        </el-avatar>
      </div>
      
      <div class="comment-input-wrapper">
        <el-input
          v-model="commentText"
          :rows="2"
          type="textarea"
          placeholder="发表评论..."
          resize="none"
          :maxlength="500"
          show-word-limit
        />
        <div class="comment-actions">
          <el-button type="primary" @click="submitComment" :loading="submitting" :disabled="!commentText.trim()">
            发布
          </el-button>
        </div>
      </div>
    </div>
    
    <div class="login-prompt" v-else>
      <el-button type="primary" plain @click="goToLogin">登录后发表评论</el-button>
    </div>
    
    <!-- 评论列表 -->
    <div class="comment-list">
      <div v-if="comments.length === 0" class="no-comments">
        <p>暂无评论，快来发表第一条评论吧~</p>
      </div>
      
      <div v-else class="comments-container">
        <div 
          v-for="(comment) in comments" 
          :key="comment.id" 
          class="comment-item"
        >
          <div class="comment-avatar">
            <el-avatar 
              v-if="comment.author?.avatar" 
              :src="getAvatarUrl(comment.author.avatar)" 
              :size="40"
            >
              {{ comment.author?.username.charAt(0) || '?' }}
            </el-avatar>
            <el-avatar v-else :size="40">
              {{ comment.author?.username.charAt(0) || '?' }}
            </el-avatar>
          </div>
          
          <div class="comment-content">
            <div class="comment-header">
              <div class="comment-author">{{ comment.author?.username || '未知用户' }}</div>
              <div class="comment-time">{{ formatDate(comment.createdAt) }}</div>
            </div>
            
            <div class="comment-text">{{ comment.content }}</div>
            
            <div class="comment-footer">
              <el-button
                type="text"
                size="small"
                @click="handleReply(comment)"
                class="comment-action-btn"
              >
                回复
              </el-button>
              
              <el-button
                type="text"
                size="small"
                v-if="isCommentAuthor(comment) || userStore.user?.role === 'admin'"
                @click="handleDelete(comment)"
                class="comment-action-btn delete-btn"
              >
                删除
              </el-button>
            </div>
            
            <!-- 回复表单 -->
            <div class="reply-form" v-if="replyingTo === getCommentId(comment)">
              <el-input
                v-model="replyText"
                :rows="2"
                type="textarea"
                :placeholder="`回复 ${comment.author?.username || '未知用户'}...`"
                resize="none"
                :maxlength="500"
                show-word-limit
              />
              <div class="reply-actions">
                <el-button @click="cancelReply">取消</el-button>
                <el-button type="primary" @click="submitReply(comment)" :loading="submitting" :disabled="!replyText.trim()">
                  回复
                </el-button>
              </div>
            </div>
            
            <!-- 子评论 -->
            <div class="child-comments" v-if="comment.children && comment.children.length > 0">
              <div 
                v-for="childComment in comment.children" 
                :key="childComment.id" 
                class="child-comment-item"
              >
                <div class="comment-avatar">
                  <el-avatar 
                    v-if="childComment.author?.avatar" 
                    :src="getAvatarUrl(childComment.author.avatar)" 
                    :size="32"
                  >
                    {{ childComment.author?.username.charAt(0) || '?' }}
                  </el-avatar>
                  <el-avatar v-else :size="32">
                    {{ childComment.author?.username.charAt(0) || '?' }}
                  </el-avatar>
                </div>
                
                <div class="comment-content">
                  <div class="comment-header">
                    <div class="comment-author">{{ childComment.author?.username || '未知用户' }}</div>
                    <div class="comment-time">{{ formatDate(childComment.createdAt) }}</div>
                  </div>
                  
                  <div class="comment-text">
                    <template v-if="childComment.replyToUser">
                      <span class="reply-to">@{{ childComment.replyToUser?.username || '未知用户' }}</span>
                    </template>
                    {{ childComment.content }}
                  </div>
                  
                  <div class="comment-footer">
                    <el-button
                      type="text"
                      size="small"
                      @click="handleReply(comment, childComment)"
                      class="comment-action-btn"
                    >
                      回复
                    </el-button>
                    
                    <el-button
                      type="text"
                      size="small"
                      v-if="isCommentAuthor(childComment) || userStore.user?.role === 'admin'"
                      @click="handleDelete(childComment)"
                      class="comment-action-btn delete-btn"
                    >
                      删除
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../../stores/user';
import { ElMessage, ElMessageBox } from 'element-plus';
import { API_URL } from '../../config';

export default defineComponent({
  name: 'CommentSection',
  props: {
    postId: {
      type: String,
      required: true
    },
    comments: {
      type: Array,
      required: true
    }
  },
  emits: ['comment-added', 'comment-deleted'],
  setup(props, { emit }) {
    const router = useRouter();
    const userStore = useUserStore();
    
    // 辅助函数：获取评论的唯一标识符
    const getCommentId = (comment) => {
      if (!comment) return null;
      return comment._id || comment.id;
    };
    
    // 添加登录状态计算属性
    const isLoggedIn = computed(() => {
      return !!userStore.token && !!userStore.user;
    });
    
    const commentText = ref('');
    const replyText = ref('');
    const replyingTo = ref(null);
    const replyingToChild = ref(null);
    const submitting = ref(false);
    const avatarError = ref(false);
    
    // 提交评论
    const submitComment = async () => {
      if (!commentText.value.trim()) return;
      
      if (!isLoggedIn.value) {
        ElMessage.warning('请先登录');
        router.push('/login');
        return;
      }
      
      submitting.value = true;
      
      try {
        console.log('开始提交评论...');
        console.log('帖子ID:', props.postId);
        console.log('评论内容:', commentText.value.trim());
        console.log('用户Token:', userStore.token);
        
        const response = await fetch(`${API_URL}/posts/${props.postId}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userStore.token}`
          },
          body: JSON.stringify({
            content: commentText.value.trim()
          })
        });
        
        console.log('提交评论请求完成，状态码:', response.status);
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('评论提交失败，服务器响应:', errorData);
          throw new Error(errorData.message || `提交评论失败，状态码: ${response.status}`);
        }
        
        const newComment = await response.json();
        console.log('评论提交成功，服务器返回数据:', newComment);
        
        // 添加作者信息（如果服务器没返回的话）
        if (!newComment.author && userStore.user) {
          newComment.author = {
            id: userStore.user.id || userStore.user._id,
            username: userStore.user.username,
            avatar: userStore.user.avatar
          };
        }
        
        // 触发评论添加事件
        emit('comment-added', newComment);
        
        // 清空输入框
        commentText.value = '';
        
        ElMessage.success('评论发布成功');
      } catch (err) {
        console.error('评论提交失败:', err);
        
        // 详细记录错误原因
        if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
          ElMessage.error('网络错误，请检查您的网络连接');
        } else if (err.name === 'SyntaxError') {
          ElMessage.error('评论发布失败，服务器返回了无效的数据格式');
        } else {
          ElMessage.error(err.message || '评论发布失败，请重试');
        }
      } finally {
        submitting.value = false;
      }
    };
    
    // 处理回复
    const handleReply = (parentComment, childComment = null) => {
      if (!userStore.isLoggedIn) {
        ElMessage.warning('请先登录');
        router.push('/login');
        return;
      }
      
      // 获取评论的唯一标识符
      const parentId = getCommentId(parentComment);
      const childId = childComment ? getCommentId(childComment) : null;
      
      console.log('处理回复，父评论ID:', parentId, '子评论ID:', childId);
      
      // 如果点击的是当前已经在回复的评论，则关闭回复表单
      if (replyingTo.value === parentId && replyingToChild.value === childId) {
        console.log('点击的是当前已经在回复的评论，关闭回复表单');
        cancelReply();
        return;
      }
      
      // 先关闭其他所有回复表单
      cancelReply();
      
      // 设置新的回复目标
      replyingTo.value = parentId;
      replyingToChild.value = childId;
      
      console.log('设置回复目标，父评论ID:', replyingTo.value, '子评论ID:', replyingToChild.value);
      
      // 预填回复内容
      if (childComment) {
        replyText.value = `@${childComment.author?.username || '未知用户'} `;
      } else {
        replyText.value = '';
      }
      
      // 滚动到回复表单
      setTimeout(() => {
        const replyForm = document.querySelector('.reply-form');
        if (replyForm) {
          replyForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    };
    
    // 取消回复
    const cancelReply = () => {
      replyingTo.value = null;
      replyingToChild.value = null;
      replyText.value = '';
    };
    
    // 提交回复
    const submitReply = async (parentComment) => {
      if (!replyText.value.trim()) return;
      
      if (!isLoggedIn.value) {
        ElMessage.warning('请先登录');
        router.push('/login');
        return;
      }
      
      submitting.value = true;
      
      try {
        console.log('开始提交回复...');
        console.log('帖子ID:', props.postId);
        console.log('父评论ID:', parentComment.id || parentComment._id);
        console.log('回复内容:', replyText.value.trim());
        console.log('回复给:', replyingToChild.value);
        console.log('用户Token:', userStore.token);
        
        // 准备请求数据
        const requestData = {
          content: replyText.value.trim(),
          parentId: parentComment.id || parentComment._id
        };
        
        // 如果是回复子评论，添加replyToId
        if (replyingToChild.value) {
          requestData.replyToId = replyingToChild.value;
        }
        
        console.log('请求数据:', requestData);
        
        const response = await fetch(`${API_URL}/posts/${props.postId}/comments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userStore.token}`
          },
          body: JSON.stringify(requestData)
        });
        
        console.log('提交回复请求完成，状态码:', response.status);
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('回复提交失败，服务器响应:', errorData);
          throw new Error(errorData.message || `提交回复失败，状态码: ${response.status}`);
        }
        
        const newReply = await response.json();
        console.log('回复提交成功，服务器返回数据:', newReply);
        
        // 添加作者信息（如果服务器没返回的话）
        if (!newReply.author && userStore.user) {
          newReply.author = {
            id: userStore.user.id || userStore.user._id,
            username: userStore.user.username,
            avatar: userStore.user.avatar
          };
        }
        
        // 确保有父评论ID
        if (!newReply.parentId && parentComment) {
          newReply.parentId = parentComment.id || parentComment._id;
        }
        
        // 确保有回复目标信息
        if (replyingToChild.value && !newReply.replyToId) {
          newReply.replyToId = replyingToChild.value;
        }
        
        // 触发评论添加事件
        emit('comment-added', newReply);
        
        // 清空输入框
        replyText.value = '';
        replyingTo.value = null;
        replyingToChild.value = null;
        
        ElMessage.success('回复发布成功');
      } catch (err) {
        console.error('回复提交失败:', err);
        
        // 详细记录错误原因
        if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
          ElMessage.error('网络错误，请检查您的网络连接');
        } else if (err.name === 'SyntaxError') {
          ElMessage.error('回复发布失败，服务器返回了无效的数据格式');
        } else {
          ElMessage.error(err.message || '回复发布失败，请重试');
        }
      } finally {
        submitting.value = false;
      }
    };
    
    // 删除评论
    const handleDelete = async (comment) => {
      try {
        // 获取评论的唯一标识符
        const commentId = getCommentId(comment);
        
        // 验证评论ID
        if (!commentId) {
          console.error('无效的评论对象:', comment);
          ElMessage.error('无效的评论ID');
          return;
        }
        
        console.log('准备删除评论:', comment);
        console.log('评论ID:', commentId);
        
        // 确保commentId是有效的MongoDB ObjectId
        if (typeof commentId !== 'string' || commentId.length !== 24) {
          console.error('评论ID格式不符合MongoDB ObjectId格式:', commentId);
          ElMessage.error('评论ID格式无效');
          return;
        }
        
        await ElMessageBox.confirm(
          '确定要删除这条评论吗？该操作不可撤销。',
          '删除评论',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );
        
        console.log('开始删除评论，ID:', commentId);
        
        // 使用帖子ID和评论ID的路径格式，这是最可靠的方式
        const postId = props.postId;
        console.log('帖子ID:', postId);
        
        const response = await fetch(`${API_URL}/posts/${postId}/comments/${commentId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userStore.token}`
          }
        });
        
        console.log('删除评论请求完成，状态码:', response.status);
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('删除评论失败，服务器响应:', errorData);
          
          // 如果是404错误，尝试使用另一种路径格式
          if (response.status === 404) {
            console.log('尝试使用备用API路径');
            
            const alternativeResponse = await fetch(`${API_URL}/posts/comments/${commentId}`, {
              method: 'DELETE',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${userStore.token}`
              }
            });
            
            console.log('备用路径请求完成，状态码:', alternativeResponse.status);
            
            if (!alternativeResponse.ok) {
              const altErrorData = await alternativeResponse.json().catch(() => ({}));
              console.error('备用路径删除评论失败，服务器响应:', altErrorData);
              throw new Error(altErrorData.message || `删除评论失败，状态码: ${alternativeResponse.status}`);
            }
            
            const result = await alternativeResponse.json();
            console.log('备用路径删除评论成功，服务器返回:', result);
            
            // 触发评论删除事件
            emit('comment-deleted', commentId);
            
            ElMessage.success('评论已删除');
            return;
          }
          
          throw new Error(errorData.message || `删除评论失败，状态码: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('删除评论成功，服务器返回:', result);
        
        // 触发评论删除事件
        emit('comment-deleted', commentId);
        
        ElMessage.success('评论已删除');
      } catch (err) {
        if (err !== 'cancel') {
          console.error('删除评论失败:', err);
          
          // 详细记录错误原因
          if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
            ElMessage.error('网络错误，请检查您的网络连接');
          } else if (err.name === 'SyntaxError') {
            ElMessage.error('删除评论失败，服务器返回了无效的数据格式');
          } else {
            ElMessage.error(err.message || '删除评论失败，请重试');
          }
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
    const getAvatarUrl = (avatarPath) => {
      if (!avatarPath) {
        console.log('头像路径为空');
        return '';
      }
      
      try {
        console.log('原始头像路径:', avatarPath);
        
        // 如果是完整URL，直接返回
        if (avatarPath.startsWith('http')) {
          console.log('头像已经是完整URL，直接返回:', avatarPath);
          return avatarPath;
        }
        
        // 从API_URL中获取基础URL（去掉api路径）
        const baseUrl = API_URL.replace('/api', '');
        console.log('API基础URL:', baseUrl);
        
        // 提取文件名 - 无论路径格式如何，我们只需要文件名
        const fileName = avatarPath.split(/[/\\]/).pop();
        console.log('提取的文件名:', fileName);
        
        // 构建标准格式的URL
        const fullUrl = `${baseUrl}/uploads/avatars/${fileName}`;
        console.log('最终处理后的头像URL:', fullUrl);
        
        return fullUrl;
      } catch (err) {
        console.error('处理头像URL时出错:', err, '原始路径:', avatarPath);
        // 返回默认头像
        return 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png';
      }
    };
    
    // 判断是否为评论作者
    const isCommentAuthor = (comment) => {
      if (!userStore.isLoggedIn || !userStore.user || !comment || !comment.author) return false;
      
      // 获取用户ID，优先使用_id
      const userId = userStore.user._id || userStore.user.id;
      const authorId = comment.author._id || comment.author.id;
      
      console.log('检查评论作者权限:', {
        userId: userId,
        authorId: authorId,
        isMatch: userId === authorId
      });
      
      return userId === authorId;
    };
    
    // 跳转到登录页
    const goToLogin = () => {
      router.push('/login');
    };
    
    return {
      userStore,
      commentText,
      replyText,
      replyingTo,
      replyingToChild,
      submitting,
      formatDate,
      getAvatarUrl,
      getCommentId,
      submitComment,
      handleReply,
      cancelReply,
      submitReply,
      handleDelete,
      isCommentAuthor,
      goToLogin,
      isLoggedIn,
      avatarError
    };
  }
});
</script>

<style scoped>
.comment-section {
  margin-top: 20px;
}

.comment-section-title {
  font-size: 18px;
  margin-bottom: 20px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.comment-input-container {
  display: flex;
  margin-bottom: 20px;
  gap: 12px;
}

.user-avatar,
.comment-avatar {
  flex-shrink: 0;
  margin-right: 12px;
}

.user-avatar :deep(.el-avatar),
.comment-avatar :deep(.el-avatar) {
  background-color: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-weight: bold;
  font-size: 18px;
}

.el-image {
  width: 100%;
  height: 100%;
  display: block;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-weight: bold;
  font-size: 18px;
}

.comment-input-wrapper {
  flex: 1;
  position: relative;
}

.comment-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

.login-prompt {
  display: flex;
  justify-content: center;
  margin: 20px 0;
}

.comment-list {
  margin-top: 20px;
}

.no-comments {
  text-align: center;
  color: var(--el-text-color-secondary);
  padding: 20px 0;
}

.comment-item {
  display: flex;
  margin-bottom: 16px;
  gap: 12px;
}

.comment-content {
  flex: 1;
}

.comment-header {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
}

.comment-author {
  font-weight: 500;
  color: var(--el-text-color-primary);
  margin-right: 8px;
}

.comment-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.comment-text {
  margin-bottom: 8px;
  line-height: 1.5;
  white-space: pre-line;
  word-break: break-word;
}

.comment-footer {
  display: flex;
  align-items: center;
  gap: 12px;
}

.comment-action-btn {
  padding: 0;
  height: auto;
}

.delete-btn {
  color: var(--el-color-danger);
}

.reply-form {
  margin-top: 10px;
  margin-bottom: 16px;
}

.reply-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
  gap: 8px;
}

.child-comments {
  margin-top: 12px;
  margin-left: 12px;
  padding-left: 12px;
  border-left: 2px solid var(--el-border-color-lighter);
}

.child-comment-item {
  display: flex;
  margin-bottom: 12px;
  gap: 8px;
}

.child-comment-item .comment-avatar {
  width: 32px;
  height: 32px;
}

.child-comment-item .avatar-placeholder {
  font-size: 14px;
}

.reply-to {
  color: var(--el-color-primary);
  margin-right: 4px;
  font-weight: 500;
}

.child-comment-item .comment-avatar :deep(.el-avatar) {
  font-size: 14px;
}
</style>