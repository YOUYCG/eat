// 敏感词过滤工具

// 获取敏感词列表
const getSensitiveWords = async () => {
  const Setting = require('../models/Setting');
  const settings = await Setting.getSetting();
  return settings.sensitiveWords || [];
};

// 检查文本是否包含敏感词
const containsSensitiveWords = async (text) => {
  if (!text) return false;
  
  const sensitiveWords = await getSensitiveWords();
  if (sensitiveWords.length === 0) return false;
  
  // 转换为小写进行不区分大小写的匹配
  const lowerText = text.toLowerCase();
  
  // 检查是否包含任何敏感词
  return sensitiveWords.some(word => lowerText.includes(word.toLowerCase()));
};

// 过滤文本中的敏感词
const filterSensitiveWords = async (text) => {
  if (!text) return text;
  
  const sensitiveWords = await getSensitiveWords();
  if (sensitiveWords.length === 0) return text;
  
  let filteredText = text;
  
  // 替换所有敏感词为 ****
  sensitiveWords.forEach(word => {
    const regex = new RegExp(word, 'gi');
    filteredText = filteredText.replace(regex, '*'.repeat(word.length));
  });
  
  return filteredText;
};

module.exports = {
  getSensitiveWords,
  containsSensitiveWords,
  filterSensitiveWords
};
