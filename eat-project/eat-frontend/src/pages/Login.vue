<template>
  <div class="login-container">
    <div class="login-card">
      <h2 class="login-title">登录</h2>
      <p class="login-subtitle">欢迎回来，请登录您的账号</p>

      <!-- 错误提示 -->
      <div v-if="error" class="error-message">
        {{ error }}
      </div>

      <!-- 登录表单 -->
      <form @submit.prevent="handleLogin" class="login-form">
        <!-- 邮箱输入框 -->
        <div class="form-group">
          <label for="email">邮箱</label>
          <div class="input-wrapper">
            <input
              id="email"
              v-model="email"
              type="email"
              placeholder="请输入邮箱"
              required
              :disabled="loading"
              autocomplete="email"
            />
          </div>
        </div>

        <!-- 密码输入框 -->
        <div class="form-group">
          <label for="password">密码</label>
          <div class="input-wrapper">
            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入密码"
              required
              :disabled="loading"
              autocomplete="current-password"
            />
            <span
              class="password-toggle"
              @click="showPassword = !showPassword"
              :title="showPassword ? '隐藏密码' : '显示密码'"
            >
              <i :class="showPassword ? 'icon-eye-slash' : 'icon-eye'"></i>
            </span>
          </div>
        </div>

        <!-- 登录按钮 -->
        <button
          type="submit"
          class="login-button"
          :disabled="loading || !email || !password"
        >
          <span v-if="loading">登录中...</span>
          <span v-else>登录</span>
        </button>
      </form>

      <!-- 辅助链接 -->
      <div class="helper-links">
        <router-link to="/forgot-password" class="helper-link">忘记密码?</router-link>
        <router-link to="/unlock-account" class="helper-link">解锁账号</router-link>
        <router-link to="/reset-status" class="helper-link">重置账号状态</router-link>
      </div>

      <!-- 注册链接 -->
      <div class="register-link">
        还没有账号? <router-link to="/register">立即注册</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import axios from 'axios';

export default defineComponent({
  name: 'LoginPage',

  setup() {
    // 状态管理
    const email = ref('');
    const password = ref('');
    const showPassword = ref(false);
    const loading = ref(false);
    const error = ref('');

    // 路由和store
    const router = useRouter();
    const userStore = useUserStore();

    // 登录方法
    const handleLogin = async () => {
      if (!email.value || !password.value) {
        error.value = '请输入邮箱和密码';
        return;
      }

      loading.value = true;
      error.value = '';

      try {
        // 在登录前清除可能存在的旧认证数据
        console.log('登录前清除旧认证数据');
        userStore.clearAuthData();

        // 使用标准化的登录路径 - 直接发送到根路径，无需复杂路径
        const credentials = {
          email: email.value,
          password: password.value
        };

        console.log(`正在登录: ${email.value}`);

        // 使用标准化的登录路径
        const loginPath = '/login';

        try {
          // 添加随机参数防止缓存
          const timestamp = new Date().getTime();
          console.log(`登录请求时间戳: ${timestamp}`);

          await userStore.login(credentials);

          console.log('登录成功，准备跳转');

          // 登录成功后跳转到首页
          router.push('/');
        } catch (loginError) {
          console.error('登录失败:', loginError);

          // 使用备用方案 - 直接调用axios尝试登录
          if (loginError && loginError.response && loginError.response.status === 404) {
            console.log('尝试备用登录方案...');
            await backupLogin(credentials);
          } else {
            error.value = loginError.storeErrorMessage || '登录失败，请检查邮箱和密码';
          }
        }
      } catch (e) {
        console.error('登录过程中出错:', e);
        error.value = '登录失败，服务器错误';
      } finally {
        loading.value = false;
      }
    };

    // 备用登录方法
    const backupLogin = async (credentials) => {
      try {
        // 尝试备用登录路径
        const backupPaths = [
          '/api/login',
          '/api/users/login',
          '/users/login'
        ];

        let success = false;
        let errorData = null;

        // 依次尝试每个备用路径
        for (const path of backupPaths) {
          try {
            console.log(`尝试备用登录路径: ${path}`);
            const response = await axios.post(path, credentials);

            if (response.data && response.data.token) {
              console.log('备用登录成功');

              // 手动设置用户信息和令牌
              userStore.token = response.data.token;
              userStore.user = response.data;
              localStorage.setItem('token', response.data.token);
              localStorage.setItem('user', JSON.stringify(response.data));

              success = true;
              router.push('/');
              break;
            }
          } catch (pathError) {
            console.warn(`备用路径 ${path} 失败:`, pathError.message);
            errorData = pathError.response?.data;
            continue;
          }
        }

        if (!success) {
          console.error('所有备用登录方式都失败');
          error.value = errorData?.message || '登录失败，请检查邮箱和密码';
        }
      } catch (e) {
        console.error('备用登录过程中出错:', e);
        error.value = '登录失败，服务器错误';
      }
    };

    return {
      email,
      password,
      showPassword,
      loading,
      error,
      handleLogin
    };
  }
});
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 20px;
  background-color: #f5f5f5;
}

.login-card {
  width: 100%;
  max-width: 400px;
  padding: 30px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.login-title {
  text-align: center;
  margin-bottom: 5px;
  font-size: 24px;
  color: #333;
}

.login-subtitle {
  text-align: center;
  margin-bottom: 20px;
  color: #666;
  font-size: 14px;
}

.login-form {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 15px;
}

label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #555;
}

.input-wrapper {
  position: relative;
}

input {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.3s;
}

input:focus {
  outline: none;
  border-color: #ff6b6b;
}

.password-toggle {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  color: #666;
}

.login-button {
  width: 100%;
  padding: 12px;
  background-color: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.login-button:hover {
  background-color: #ff5252;
}

.login-button:disabled {
  background-color: #ffb3b3;
  cursor: not-allowed;
}

.error-message {
  padding: 10px;
  margin-bottom: 15px;
  background-color: #ffe5e5;
  border-left: 4px solid #ff5252;
  color: #d32f2f;
  font-size: 14px;
}

.helper-links {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
  font-size: 13px;
}

.helper-link {
  color: #666;
  text-decoration: none;
}

.helper-link:hover {
  color: #ff6b6b;
  text-decoration: underline;
}

.register-link {
  text-align: center;
  font-size: 14px;
  color: #666;
}

.register-link a {
  color: #ff6b6b;
  text-decoration: none;
  font-weight: 500;
}

.register-link a:hover {
  text-decoration: underline;
}
</style>