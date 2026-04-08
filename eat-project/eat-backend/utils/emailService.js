/**
 * 邮件服务工具
 * 
 * 注意：这是一个模拟版本，仅在控制台打印邮件内容
 * 在实际生产环境中，应该使用真实的邮件发送服务，如nodemailer
 */

/**
 * 发送密码重置邮件（模拟版本）
 * @param {string} email 收件人邮箱
 * @param {string} resetUrl 重置密码链接
 */
const sendPasswordResetEmail = (email, resetUrl) => {
  console.log('\n========== 模拟发送密码重置邮件 ==========');
  console.log(`发送至: ${email}`);
  console.log('邮件主题: 【吃啥好呢】密码重置');
  console.log('邮件内容:');
  console.log(`
尊敬的用户：

您好！您最近请求重置您在"吃啥好呢"网站的密码。请点击下面的链接来重置您的密码：

${resetUrl}

此链接将在30分钟后失效。如果您没有请求重置密码，请忽略此邮件，您的账户将保持安全。

祝您使用愉快！
吃啥好呢团队
  `);
  console.log('==========================================\n');

  // 在实际应用中，这里应该返回一个Promise
  return Promise.resolve();
};

/**
 * 发送管理员重置的密码（模拟版本）
 * @param {string} email 收件人邮箱
 * @param {string} username 用户名
 * @param {string} newPassword 新密码
 */
const sendPasswordResetByAdminEmail = (email, username, newPassword) => {
  console.log('\n========== 模拟发送管理员重置密码邮件 ==========');
  console.log(`发送至: ${email}`);
  console.log('邮件主题: 【吃啥好呢】您的密码已被管理员重置');
  console.log('邮件内容:');
  console.log(`
尊敬的${username}：

您好！管理员已经为您重置了"吃啥好呢"网站的账户密码。

您的新密码是: ${newPassword}

请使用此密码登录系统，并尽快在个人设置中更改为您自己的密码。

如有任何问题，请联系网站管理员。

祝您使用愉快！
吃啥好呢团队
  `);
  console.log('==========================================\n');

  // 在实际应用中，这里应该返回一个Promise
  return Promise.resolve();
};

module.exports = {
  sendPasswordResetEmail,
  sendPasswordResetByAdminEmail
};