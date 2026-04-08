<template>
  <div class="register-page">
    <div class="auth-container">
      <h1>注册</h1>
      <p class="subtitle">创建您的账号，开始美食探索之旅</p>

      <el-form
        ref="registerFormRef"
        :model="registerForm"
        :rules="rules"
        label-position="top"
        @submit.prevent="handleRegister"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="registerForm.username"
            placeholder="请输入用户名"
          />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="registerForm.email"
            placeholder="请输入邮箱"
            type="email"
          />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="registerForm.password"
            placeholder="请输入密码"
            type="password"
            show-password
          />
          <div class="password-strength" v-if="registerForm.password">
            <div class="strength-label">密码强度: {{ passwordStrengthLabel }}</div>
            <div class="strength-bar">
              <div
                class="strength-indicator"
                :style="{
                  width: `${(passwordStrength / 5) * 100}%`,
                  backgroundColor: passwordStrengthColor
                }"
              ></div>
            </div>
            <div class="strength-tips">
              提示: 密码应包含字母、数字和特殊字符，长度至少6位
            </div>
          </div>
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            placeholder="请再次输入密码"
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
            注册
          </el-button>
        </div>
      </el-form>

      <div class="auth-footer">
        <p>
          已有账号？
          <router-link to="/login">立即登录</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { ElMessage } from 'element-plus';
import {
  validateUsername,
  validateEmail,
  validatePassword,
  getPasswordStrength,
  getPasswordStrengthLabel,
  getPasswordStrengthColor
} from '../utils/validators';

export default defineComponent({
  name: 'RegisterPage',
  setup() {
    const router = useRouter();
    const userStore = useUserStore();
    const registerFormRef = ref(null);

    const loading = ref(false);

    const registerForm = reactive({
      username: '',
      email: '',
      password: '',
      confirmPassword: ''
    });

    // 密码强度相关
    const passwordStrength = ref(0);
    const passwordStrengthLabel = computed(() => getPasswordStrengthLabel(passwordStrength.value));
    const passwordStrengthColor = computed(() => getPasswordStrengthColor(passwordStrength.value));

    // 监听密码变化，更新密码强度
    watch(() => registerForm.password, (newPassword) => {
      passwordStrength.value = getPasswordStrength(newPassword);

      // 如果确认密码已输入，则验证确认密码
      if (registerForm.confirmPassword) {
        registerFormRef.value?.validateField('confirmPassword');
      }
    });

    // 自定义验证器，在内置验证器基础上添加额外逻辑
    const validatePasswordWithStrength = (rule, value, callback) => {
      validatePassword(rule, value, (error) => {
        if (error) {
          callback(error);
        } else {
          // 密码验证通过后，如果确认密码已输入，则验证确认密码
          if (registerForm.confirmPassword) {
            registerFormRef.value?.validateField('confirmPassword');
          }
          callback();
        }
      });
    };

    const rules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { validator: validateUsername, trigger: 'blur' }
      ],
      email: [
        { required: true, message: '请输入邮箱', trigger: 'blur' },
        { validator: validateEmail, trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { validator: validatePasswordWithStrength, trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请再次输入密码', trigger: 'blur' },
        {
          validator: (rule, value, callback) => {
            console.log('确认密码验证:', {
              value,
              password: registerForm.password,
              isEqual: value === registerForm.password
            });

            if (!value) {
              return callback(new Error('请再次输入密码'));
            }

            if (value !== registerForm.password) {
              return callback(new Error('两次输入密码不一致'));
            }

            callback();
          },
          trigger: 'blur'
        }
      ]
    };

    const handleRegister = async () => {
      if (!registerFormRef.value) return;

      await registerFormRef.value.validate(async (valid) => {
        if (!valid) return;

        loading.value = true;

        try {
          const { username, email, password } = registerForm;
          await userStore.register({ username, email, password });

          ElMessage.success('注册成功');
          router.push('/');
        } catch (error) {
          ElMessage.error(error.response?.data?.message || '注册失败，请稍后再试');
        } finally {
          loading.value = false;
        }
      });
    };

    return {
      registerFormRef,
      registerForm,
      rules,
      loading,
      handleRegister,
      passwordStrength,
      passwordStrengthLabel,
      passwordStrengthColor
    };
  }
});
</script>

<style scoped>
.register-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 70vh;
  padding: 20px;
}

.auth-container {
  background-color: white;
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

/* 密码强度样式 */
.password-strength {
  margin-top: 8px;
}

.strength-label {
  font-size: 14px;
  margin-bottom: 4px;
  color: #606266;
}

.strength-bar {
  height: 6px;
  background-color: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 8px;
}

.strength-indicator {
  height: 100%;
  border-radius: 3px;
  transition: all 0.3s ease;
}

.strength-tips {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>