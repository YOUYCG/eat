<template>
  <div class="reset-password-page">
    <div class="auth-container">
      <!-- 请求重置密码表单 -->
      <div v-if="!token">
        <h1>重置密码</h1>
        <p class="subtitle">请输入您的邮箱，我们将发送密码重置链接</p>
        
        <el-form
          ref="requestFormRef"
          :model="requestForm"
          :rules="requestRules"
          label-position="top"
          @submit.prevent="handleResetRequest"
        >
          <el-form-item label="邮箱" prop="email">
            <el-input 
              v-model="requestForm.email" 
              placeholder="请输入您的注册邮箱"
              type="email"
            />
          </el-form-item>
          
          <div class="form-actions">
            <el-button 
              type="primary" 
              native-type="submit" 
              :loading="loading"
              class="submit-btn"
            >
              发送重置链接
            </el-button>
          </div>
        </el-form>
      </div>
      
      <!-- 重置密码表单 -->
      <div v-else>
        <h1>设置新密码</h1>
        <p class="subtitle">请输入您的新密码</p>
        
        <el-form
          ref="resetFormRef"
          :model="resetForm"
          :rules="resetRules"
          label-position="top"
          @submit.prevent="handlePasswordReset"
        >
          <el-form-item label="新密码" prop="password">
            <el-input 
              v-model="resetForm.password" 
              placeholder="请输入新密码"
              type="password"
              show-password
            />
          </el-form-item>
          
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input 
              v-model="resetForm.confirmPassword" 
              placeholder="请再次输入新密码"
              type="password"
              show-password
            />
          </el-form-item>
          
          <div class="form-actions">
            <el-button 
              type="primary" 
              native-type="submit" 
              :loading="loading"
              class="submit-btn"
            >
              重置密码
            </el-button>
          </div>
        </el-form>
      </div>
      
      <div class="auth-footer">
        <p>
          记起密码了？
          <router-link to="/login">返回登录</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '../stores/user';
import { ElMessage } from 'element-plus';

export default defineComponent({
  name: 'ResetPasswordPage',
  setup() {
    const router = useRouter();
    const route = useRoute();
    const userStore = useUserStore();
    
    const requestFormRef = ref(null);
    const resetFormRef = ref(null);
    
    const loading = ref(false);
    
    // 从路由参数中获取重置令牌
    const token = computed(() => {
      console.log('路由参数:', route.params);
      return route.params.token;
    });
    
    // 请求重置密码表单
    const requestForm = reactive({
      email: ''
    });
    
    // 重置密码表单
    const resetForm = reactive({
      password: '',
      confirmPassword: ''
    });
    
    // 请求重置密码表单验证规则
    const requestRules = {
      email: [
        { required: true, message: '请输入邮箱', trigger: 'blur' },
        { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
      ]
    };
    
    // 重置密码表单验证规则
    const validatePass = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请输入密码'));
      } else {
        if (resetForm.confirmPassword !== '') {
          if (resetFormRef.value) {
            resetFormRef.value.validateField('confirmPassword');
          }
        }
        callback();
      }
    };
    
    const validatePass2 = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请再次输入密码'));
      } else if (value !== resetForm.password) {
        callback(new Error('两次输入密码不一致'));
      } else {
        callback();
      }
    };
    
    const resetRules = {
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, message: '密码长度至少为6个字符', trigger: 'blur' },
        { validator: validatePass, trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请再次输入密码', trigger: 'blur' },
        { validator: validatePass2, trigger: 'blur' }
      ]
    };
    
    // 请求重置密码
    const handleResetRequest = async () => {
      if (!requestFormRef.value) return;
      
      await requestFormRef.value.validate(async (valid) => {
        if (!valid) return;
        
        loading.value = true;
        
        try {
          console.log('发送重置密码请求，邮箱:', requestForm.email);
          const response = await userStore.forgotPassword(requestForm.email);
          console.log('重置密码请求响应:', response);
          
          ElMessage.success('重置链接已发送到您的邮箱，请查收');
          
          // 在开发环境中，可以直接使用返回的令牌进行测试
          if (response.resetToken) {
            console.log('重置令牌:', response.resetToken);
            // 使用完整的前端URL
            const resetUrl = `${window.location.origin}/reset-password/${response.resetToken}`;
            console.log('重置URL:', resetUrl);
            router.push(`/reset-password/${response.resetToken}`);
          } else {
            router.push('/login');
          }
        } catch (error) {
          console.error('重置密码请求失败:', error);
          let errorMessage = '发送重置链接失败，请稍后再试';
          
          if (error.response) {
            console.error('错误响应:', error.response);
            errorMessage = error.response.data?.message || errorMessage;
          }
          
          ElMessage.error(errorMessage);
        } finally {
          loading.value = false;
        }
      });
    };
    
    // 重置密码
    const handlePasswordReset = async () => {
      if (!resetFormRef.value) return;
      
      await resetFormRef.value.validate(async (valid) => {
        if (!valid) return;
        
        loading.value = true;
        
        try {
          console.log('提交密码重置，令牌:', token.value);
          
          if (!token.value) {
            throw new Error('重置令牌不存在，请重新请求密码重置');
          }
          
          const response = await userStore.resetPassword(token.value, resetForm.password);
          console.log('密码重置响应:', response);
          
          ElMessage.success('密码已成功重置，请使用新密码登录');
          router.push('/login');
        } catch (error) {
          console.error('密码重置失败:', error);
          let errorMessage = '重置密码失败，请稍后再试';
          
          if (error.response) {
            console.error('错误响应:', error.response);
            errorMessage = error.response.data?.message || errorMessage;
          } else if (error.message) {
            errorMessage = error.message;
          }
          
          ElMessage.error(errorMessage);
        } finally {
          loading.value = false;
        }
      });
    };
    
    return {
      requestFormRef,
      resetFormRef,
      requestForm,
      resetForm,
      requestRules,
      resetRules,
      loading,
      token,
      handleResetRequest,
      handlePasswordReset
    };
  }
});
</script>

<style scoped>
.reset-password-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 70vh;
  padding: 20px;
}

.auth-container {
  background-color: var(--color-background-soft);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 30px;
  width: 100%;
  max-width: 400px;
}

h1 {
  font-size: 24px;
  color: #333;
  margin-bottom: 8px;
  text-align: center;
}

.subtitle {
  color: #666;
  margin-bottom: 24px;
  text-align: center;
}

.form-actions {
  margin-top: 24px;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  font-size: 16px;
}

.auth-footer {
  margin-top: 24px;
  text-align: center;
  color: #666;
}

.auth-footer a {
  color: #ff6b6b;
  text-decoration: none;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>