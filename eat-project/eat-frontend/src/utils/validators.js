/**
 * 通用表单验证函数库
 */

// 用户名验证
export const validateUsername = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入用户名'));
  }
  
  if (value.length < 3 || value.length > 20) {
    return callback(new Error('用户名长度应在3到20个字符之间'));
  }
  
  // 用户名只能包含字母、数字、下划线和中文
  const regex = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;
  if (!regex.test(value)) {
    return callback(new Error('用户名只能包含字母、数字、下划线和中文'));
  }
  
  callback();
};

// 邮箱验证
export const validateEmail = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入邮箱'));
  }
  
  // 邮箱格式验证
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!regex.test(value)) {
    return callback(new Error('请输入有效的邮箱地址'));
  }
  
  callback();
};

// 密码强度验证
export const validatePassword = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入密码'));
  }
  
  if (value.length < 6) {
    return callback(new Error('密码长度至少为6个字符'));
  }
  
  // 密码强度检查
  let strength = 0;
  
  // 包含小写字母
  if (/[a-z]/.test(value)) strength++;
  
  // 包含大写字母
  if (/[A-Z]/.test(value)) strength++;
  
  // 包含数字
  if (/[0-9]/.test(value)) strength++;
  
  // 包含特殊字符
  if (/[^a-zA-Z0-9]/.test(value)) strength++;
  
  if (strength < 2) {
    return callback(new Error('密码强度太弱，建议包含字母、数字或特殊字符'));
  }
  
  callback();
};

// 确认密码验证
export const validateConfirmPassword = (password) => {
  return (rule, value, callback) => {
    if (!value) {
      return callback(new Error('请再次输入密码'));
    }
    
    if (value !== password) {
      return callback(new Error('两次输入密码不一致'));
    }
    
    callback();
  };
};

// 手机号验证
export const validatePhone = (rule, value, callback) => {
  if (!value) {
    return callback();
  }
  
  // 中国大陆手机号格式
  const regex = /^1[3-9]\d{9}$/;
  if (!regex.test(value)) {
    return callback(new Error('请输入有效的手机号码'));
  }
  
  callback();
};

// URL验证
export const validateUrl = (rule, value, callback) => {
  if (!value) {
    return callback();
  }
  
  try {
    new URL(value);
    callback();
  } catch (error) {
    callback(new Error('请输入有效的URL'));
  }
};

// 实时密码强度评估
export const getPasswordStrength = (password) => {
  if (!password) return 0;
  
  let strength = 0;
  
  // 长度检查
  if (password.length >= 6) strength += 1;
  if (password.length >= 10) strength += 1;
  
  // 包含小写字母
  if (/[a-z]/.test(password)) strength += 1;
  
  // 包含大写字母
  if (/[A-Z]/.test(password)) strength += 1;
  
  // 包含数字
  if (/[0-9]/.test(password)) strength += 1;
  
  // 包含特殊字符
  if (/[^a-zA-Z0-9]/.test(password)) strength += 1;
  
  // 最大强度为5
  return Math.min(strength, 5);
};

// 获取密码强度描述
export const getPasswordStrengthLabel = (strength) => {
  switch (strength) {
    case 0:
      return '未输入';
    case 1:
      return '非常弱';
    case 2:
      return '弱';
    case 3:
      return '中等';
    case 4:
      return '强';
    case 5:
      return '非常强';
    default:
      return '';
  }
};

// 获取密码强度颜色
export const getPasswordStrengthColor = (strength) => {
  switch (strength) {
    case 0:
      return '#e0e0e0';
    case 1:
      return '#f56c6c';
    case 2:
      return '#e6a23c';
    case 3:
      return '#409eff';
    case 4:
      return '#67c23a';
    case 5:
      return '#2ecc71';
    default:
      return '#e0e0e0';
  }
};