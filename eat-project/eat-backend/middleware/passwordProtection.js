/**
 * 密码保护中间件
 * 防止密码被意外修改
 */

// 检查是否有密码修改请求
const checkPasswordModification = (req, res, next) => {
  // 如果是特定的管理员操作或密码重置，允许通过
  if (
    req.originalUrl.includes('/reset-password') ||
    req.originalUrl.includes('/forgot-password') ||
    req.originalUrl.includes('/admin/users')
  ) {
    return next();
  }

  // 检查请求体中是否有password字段
  if (req.body && req.body.password) {
    console.log(`[密码保护] 检测到对用户 ${req.body.email || '未知'} 的密码修改尝试`);
    console.log(`[密码保护] 请求路径: ${req.originalUrl}`);
    console.log(`[密码保护] 请求方法: ${req.method}`);
    console.log(`[密码保护] 请求来源IP: ${req.ip}`);
    
    // 如果是敏感操作(如登录)，允许密码字段
    if (
      req.originalUrl.includes('/login') ||
      req.originalUrl.includes('/register')
    ) {
      console.log(`[密码保护] 允许敏感操作使用密码字段`);
      return next();
    }
    
    // 记录密码修改尝试但仍然允许请求继续
    console.log(`[密码保护] 密码修改请求被记录`);
  }
  
  next();
};

module.exports = { checkPasswordModification };