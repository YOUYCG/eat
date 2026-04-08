const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('开始修复路径依赖问题...');

// 1. 移除可能导致问题的依赖
try {
  console.log('移除旧版本依赖...');
  execSync('npm uninstall path-to-regexp router', { stdio: 'inherit' });
  console.log('成功移除依赖');
} catch (error) {
  console.error('移除依赖失败:', error.message);
}

// 2. 安装最新版本的依赖
try {
  console.log('安装兼容版本依赖...');
  execSync('npm install path-to-regexp@9.0.0', { stdio: 'inherit' });
  console.log('成功安装依赖');
} catch (error) {
  console.error('安装依赖失败:', error.message);
}

// 3. 清除模块缓存
try {
  console.log('清理node_modules缓存...');
  const nodeModulesDir = path.join(__dirname, 'node_modules');
  if (fs.existsSync(path.join(nodeModulesDir, '.cache'))) {
    execSync('npm cache clean --force', { stdio: 'inherit' });
  }
  console.log('缓存清理完成');
} catch (error) {
  console.error('清理缓存失败:', error.message);
}

console.log('依赖修复完成!');
console.log('请重新启动应用...'); 