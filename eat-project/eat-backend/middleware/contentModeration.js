const { containsSensitiveWords, filterSensitiveWords } = require('../utils/contentFilter');
const Setting = require('../models/Setting');

// 内容审核中间件
const moderateContent = async (req, res, next) => {
  try {
    // 获取设置
    const settings = await Setting.getSetting();
    
    // 如果内容审核未启用，直接继续
    if (!settings.contentModeration) {
      return next();
    }
    
    // 获取请求体中的文本内容
    const { title, content, description } = req.body;
    
    // 检查标题
    if (title && await containsSensitiveWords(title)) {
      if (settings.autoModeration) {
        // 自动过滤敏感词
        req.body.title = await filterSensitiveWords(title);
      } else {
        // 拒绝请求
        return res.status(400).json({
          message: '标题包含敏感词，请修改后重试'
        });
      }
    }
    
    // 检查内容
    if (content && await containsSensitiveWords(content)) {
      if (settings.autoModeration) {
        // 自动过滤敏感词
        req.body.content = await filterSensitiveWords(content);
      } else {
        // 拒绝请求
        return res.status(400).json({
          message: '内容包含敏感词，请修改后重试'
        });
      }
    }
    
    // 检查描述
    if (description && await containsSensitiveWords(description)) {
      if (settings.autoModeration) {
        // 自动过滤敏感词
        req.body.description = await filterSensitiveWords(description);
      } else {
        // 拒绝请求
        return res.status(400).json({
          message: '描述包含敏感词，请修改后重试'
        });
      }
    }
    
    // 继续处理请求
    next();
  } catch (error) {
    console.error('内容审核失败:', error);
    next(error);
  }
};

module.exports = {
  moderateContent
};
