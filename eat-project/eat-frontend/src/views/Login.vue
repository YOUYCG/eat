<template>
  <div class="login-page">
    <div class="auth-container">
      <h1>登录</h1>
      <p class="subtitle">欢迎回来，请登录您的账号</p>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="rules"
        label-position="top"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="loginForm.email"
            placeholder="请输入邮箱"
            type="email"
          >
            <template #prefix>
              <el-icon><message /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="loginForm.password"
            placeholder="请输入密码"
            type="password"
            show-password
            @keyup.enter="handleLogin"
          >
            <template #prefix>
              <el-icon><lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <div class="form-actions">
          <el-button
            type="primary"
            native-type="submit"
            :loading="loading"
            class="submit-btn"
          >
            登录
          </el-button>
        </div>

        <div class="forgot-password">
          <router-link to="/reset-password">忘记密码？</router-link>
        </div>

        <div class="clear-auth-data">
          <el-button type="text" @click="clearAuthData">清除认证数据</el-button>
        </div>

        <div class="troubleshoot-buttons" style="margin-top: 16px; text-align: center;">
          <el-button type="text" size="small" @click="unlockAccount">解锁账号</el-button>
          <el-button type="text" size="small" @click="resetUserStatus">重置账号状态</el-button>
        </div>
      </el-form>

      <div class="auth-footer">
        <p>
          还没有账号？
          <router-link to="/register">立即注册</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '../stores/user';
import { ElMessage } from 'element-plus';
import { Message as MessageIcon, Lock as LockIcon } from '@element-plus/icons-vue';
import { validateEmail } from '../utils/validators';

export default defineComponent({
  name: 'LoginPage',
  components: {
    message: MessageIcon,
    lock: LockIcon
  },
  setup() {
    const router = useRouter();
    const route = useRoute();
    const userStore = useUserStore();
    const loginFormRef = ref(null);

    const loading = ref(false);

    const loginForm = reactive({
      email: '',
      password: ''
    });

    // 自定义密码验证
    const validateLoginPassword = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('请输入密码'));
      }

      if (value.length < 6) {
        return callback(new Error('密码长度至少为6个字符'));
      }

      callback();
    };

    const rules = {
      email: [
        { required: true, message: '请输入邮箱', trigger: 'blur' },
        { validator: validateEmail, trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { validator: validateLoginPassword, trigger: 'blur' }
      ]
    };

    const handleLogin = async () => {
      if (!loginFormRef.value) return;

      await loginFormRef.value.validate(async (valid) => {
        if (!valid) return;

        loading.value = true;

        try {
          await userStore.login(loginForm);
          ElMessage.success('登录成功');

          // 如果有重定向，则跳转到重定向页面
          const redirectPath = route.query.redirect || '/';
          router.push(redirectPath);
        } catch (error) {
          console.error('登录过程中出错:', error);

          // 根据错误类型提供更友好的错误消息
          if (error.authExpired || error.authError) {
            // 认证相关错误
            ElMessage.error(error.message || '登录已过期，请重新登录');
          } else if (error.isTimeout) {
            // 超时错误
            ElMessage.error('登录请求超时，请检查网络连接');
          } else if (error.isNetworkError) {
            // 网络错误
            ElMessage.error('网络连接错误，请检查网络连接');
          } else if (error.response) {
            // 服务器返回的错误
            const status = error.response.status;
            console.log('登录错误详情:', error.response.data);
            if (status === 401) {
              ElMessage.error('邮箱或密码不正确');
            } else if (status === 403) {
              // 显示更详细的错误信息
              const errorMsg = error.response.data?.message || '账号已被禁用，请联系管理员';
              ElMessage.error(errorMsg);
              console.error('账号状态错误:', errorMsg);
            } else if (status === 429) {
              ElMessage.error('登录尝试次数过多，请稍后再试');
            } else {
              ElMessage.error(error.response.data?.message || '登录失败，请稍后再试');
            }
          } else {
            // 其他错误
            ElMessage.error('登录失败，请检查您的凭据');
            console.error('未分类登录错误:', error);
          }
        } finally {
          loading.value = false;
        }
      });
    };

    // 清除认证数据，用于解决登录问题
    const clearAuthData = () => {
      try {
        // 使用用户存储的方法清除认证数据
        userStore.clearAuthData();

        // 手动清除所有可能的认证相关数据
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        localStorage.removeItem('tokenExpireTime');
        localStorage.removeItem('user');
        sessionStorage.clear();

        // 清除所有cookie
        document.cookie.split(';').forEach(cookie => {
          const eqPos = cookie.indexOf('=');
          const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
          document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
        });

        ElMessage.success('认证数据已彻底清除，请重新登录');

        // 重置表单
        loginForm.email = '';
        loginForm.password = '';

        // 可选：刷新页面以确保所有状态都被重置
        // window.location.reload();
      } catch (error) {
        console.error('清除认证数据失败:', error);
        ElMessage.error('清除认证数据失败: ' + error.message);
      }
    };

    // 解锁被禁用的账号（仅用于紧急情况）
    const resetUserStatus = async () => {
      try {
        if (!loginForm.email) {
          ElMessage.warning('请先输入您的邮箱');
          return;
        }

        loading.value = true;

        // 使用特殊的API路径来重置用户状态
        const response = await fetch('/api/users/reset-status', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email: loginForm.email })
        });

        const data = await response.json();

        if (response.ok) {
          ElMessage.success(data.message || '账号状态已重置，请尝试登录');
        } else {
          ElMessage.error(data.message || '重置账号状态失败');
        }
      } catch (error) {
        console.error('重置账号状态失败:', error);
        ElMessage.error('重置账号状态失败，请联系管理员');
      } finally {
        loading.value = false;
      }
    };

    // 解锁被锁定的账号
    const unlockAccount = async () => {
      try {
        if (!loginForm.email) {
          ElMessage.warning('请先输入您的邮箱');
          return;
        }

        loading.value = true;

        // 使用API路径来解锁账号
        const response = await fetch('/api/users/unlock-account', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email: loginForm.email })
        });

        const data = await response.json();

        if (response.ok) {
          ElMessage.success(data.message || '账号已解锁，请尝试登录');
        } else {
          ElMessage.error(data.message || '解锁账号失败');
        }
      } catch (error) {
        console.error('解锁账号失败:', error);
        ElMessage.error('解锁账号失败，请联系管理员');
      } finally {
        loading.value = false;
      }
    };

    return {
      loginFormRef,
      loginForm,
      rules,
      loading,
      handleLogin,
      clearAuthData,
      resetUserStatus,
      unlockAccount
    };
  }
});
</script>

<style scoped>
.login-page {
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

.forgot-password {
  text-align: center;
  margin-top: 16px;
  font-size: 14px;
}

.forgot-password a {
  color: #ff6b6b;
  text-decoration: none;
  transition: all 0.3s ease;
}

.forgot-password a:hover {
  text-decoration: underline;
  opacity: 0.8;
}

.clear-auth-data {
  text-align: center;
  margin-top: 8px;
  font-size: 12px;
}

.clear-auth-data .el-button {
  color: #999;
  padding: 0;
  font-size: 12px;
}

.clear-auth-data .el-button:hover {
  color: #ff6b6b;
  text-decoration: underline;
}
</style>