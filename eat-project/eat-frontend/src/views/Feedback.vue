<template>
  <div class="feedback-page">
    <h1 class="page-title">产品反馈</h1>
    
    <div class="feedback-container">
      <div class="feedback-form">
        <h2>我们重视您的意见</h2>
        <p class="form-description">
          您的反馈对我们非常重要，它将帮助我们不断改进产品，提供更好的服务。
          请填写以下表单，告诉我们您的想法。
        </p>
        
        <el-form
          ref="feedbackFormRef"
          :model="feedbackForm"
          :rules="rules"
          label-position="top"
          @submit.prevent="submitFeedback"
        >
          <el-form-item label="您的姓名" prop="name">
            <el-input v-model="feedbackForm.name" placeholder="请输入您的姓名" />
          </el-form-item>
          
          <el-form-item label="联系邮箱" prop="email">
            <el-input v-model="feedbackForm.email" placeholder="请输入您的邮箱" />
          </el-form-item>
          
          <el-form-item label="反馈类型" prop="type">
            <el-select v-model="feedbackForm.type" placeholder="请选择反馈类型" style="width: 100%">
              <el-option label="功能建议" value="feature" />
              <el-option label="问题报告" value="bug" />
              <el-option label="内容相关" value="content" />
              <el-option label="用户体验" value="ux" />
              <el-option label="其他" value="other" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="反馈内容" prop="content">
            <el-input
              v-model="feedbackForm.content"
              type="textarea"
              :rows="5"
              placeholder="请详细描述您的反馈内容"
            />
          </el-form-item>
          
          <el-form-item>
            <el-button 
              type="primary" 
              native-type="submit" 
              :loading="loading"
              class="submit-btn"
            >
              提交反馈
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      
      <div class="feedback-info">
        <h2>其他反馈渠道</h2>
        
        <div class="info-card">
          <h3>邮件反馈</h3>
          <p>发送邮件至：<a href="youycg@outlook.com">youycg@outlook.com</a></p>
        </div>
        
        <div class="info-card">
          <h3>社区讨论</h3>
          <p>加入我们的QQ群：823405857</p>
          <p>或微信群：添加 youycg，备注"吃啥好呢"</p>
        </div>
        
        <div class="info-card">
          <h3>GitHub Issues</h3>
          <p>
            <a href="https://github.com/YOUYCG" target="_blank" rel="noopener noreferrer">
              在GitHub上提交Issue
            </a>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';

export default defineComponent({
  name: 'FeedbackPage',
  setup() {
    const feedbackFormRef = ref(null);
    const loading = ref(false);
    
    const feedbackForm = reactive({
      name: '',
      email: '',
      type: '',
      content: ''
    });
    
    const rules = {
      name: [
        { required: true, message: '请输入您的姓名', trigger: 'blur' }
      ],
      email: [
        { required: true, message: '请输入您的邮箱', trigger: 'blur' },
        { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
      ],
      type: [
        { required: true, message: '请选择反馈类型', trigger: 'change' }
      ],
      content: [
        { required: true, message: '请输入反馈内容', trigger: 'blur' },
        { min: 10, message: '反馈内容至少10个字符', trigger: 'blur' }
      ]
    };
    
    const submitFeedback = async () => {
      if (!feedbackFormRef.value) return;
      
      await feedbackFormRef.value.validate(async (valid) => {
        if (!valid) return;
        
        loading.value = true;
        
        try {
          // 这里应该是实际的API调用
          // 模拟API调用
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          ElMessage.success('感谢您的反馈！我们会认真考虑您的建议。');
          
          // 重置表单
          feedbackForm.name = '';
          feedbackForm.email = '';
          feedbackForm.type = '';
          feedbackForm.content = '';
          
          if (feedbackFormRef.value) {
            feedbackFormRef.value.resetFields();
          }
        } catch (error) {
          console.error('Failed to submit feedback:', error);
          ElMessage.error('提交反馈失败，请稍后再试');
        } finally {
          loading.value = false;
        }
      });
    };
    
    return {
      feedbackFormRef,
      feedbackForm,
      rules,
      loading,
      submitFeedback
    };
  }
});
</script>

<style scoped>
.feedback-page {
  padding: 20px;
}

.page-title {
  font-size: 28px;
  color: #333;
  margin-bottom: 24px;
  text-align: center;
}

.feedback-container {
  max-width: 1000px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 30px;
}

.feedback-form,
.feedback-info {
  background-color: var(--color-background-soft);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
}

h2 {
  font-size: 20px;
  color: #333;
  margin: 0 0 16px;
}

.form-description {
  color: #666;
  margin-bottom: 24px;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  font-size: 16px;
}

.info-card {
  margin-bottom: 24px;
}

.info-card h3 {
  font-size: 16px;
  color: #ff6b6b;
  margin: 0 0 8px;
}

.info-card p {
  color: #555;
  margin: 0 0 8px;
}

.info-card a {
  color: #ff6b6b;
  text-decoration: none;
}

.info-card a:hover {
  text-decoration: underline;
}

@media (max-width: 768px) {
  .feedback-container {
    grid-template-columns: 1fr;
  }
}
</style>