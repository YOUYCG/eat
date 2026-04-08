/**
 * 特殊授权中间件
 * 仅用于记录登录请求，不再提供后门登录功能
 * 密码验证逻辑已移至User模型的matchPassword方法
 */
const specialAuth = (req, res, next) => {
  // 仅处理登录请求
  if (req.originalUrl.includes('/login') && req.method === 'POST') {
    const { email } = req.body;
    const requestId = Math.random().toString(36).substring(2, 15);

    console.log(`[${requestId}][特殊授权] 登录请求记录，用户: ${email}`);
    console.log(`[${requestId}][特殊授权] 请求路径: ${req.originalUrl}`);
    console.log(`[${requestId}][特殊授权] 请求方法: ${req.method}`);
    console.log(`[${requestId}][特殊授权] 请求IP: ${req.ip || req.connection.remoteAddress}`);

    // 添加请求ID，用于跟踪整个登录流程
    req.requestId = requestId;
  }

  next();
};

module.exports = { specialAuth };
