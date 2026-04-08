/**
 * 后端服务器重启脚本
 * 用于重新启动服务器并应用配置更改
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

// 确定当前操作系统
const isWindows = os.platform() === 'win32';
const command = isWindows ? 'npm.cmd' : 'npm';

console.log('准备重启服务器...');

// 1. 添加额外的帮助信息
const helpMessage = `
=============================================
图片访问修复程序
=============================================

可能的问题原因:
1. 静态文件路径配置错误
2. 文件权限问题
3. 图片URL构建错误

已应用的修复:
1. 新增帖子图片专用访问路径 (/posts-img/filename)
2. 优化direct-file路由
3. 改进前端图片URL生成逻辑
4. 添加额外的调试日志

测试页面:
- 重启后访问 http://localhost:YOUR_PORT/test-image.html
- 可验证不同路径的图片加载情况

如果仍有问题, 请检查:
1. 确认uploads/posts目录中图片文件存在
2. 检查图片文件权限
3. 使用开发者工具查看网络请求
4. 查看服务器日志
=============================================
`;

fs.writeFileSync(path.join(__dirname, 'HELP-图片问题修复.txt'), helpMessage, 'utf8');
console.log('已生成帮助文档');

// 2. 重启服务器
console.log('正在停止现有进程...');

const killProcess = isWindows ? 
  'taskkill /F /IM node.exe' : 
  "pkill -f 'node.*index.js'";

exec(killProcess, (err) => {
  if (err) {
    console.log('没有找到正在运行的服务器进程，或无法终止进程');
  } else {
    console.log('已停止现有进程');
  }
  
  console.log('正在启动服务器...');
  
  // 启动新进程
  const serverProcess = spawn(command, ['start'], {
    cwd: __dirname,
    stdio: 'inherit',
    shell: true
  });
  
  serverProcess.on('error', (error) => {
    console.error('启动服务器时出错:', error);
  });
  
  console.log('服务器已启动，查看控制台输出了解详情');
  console.log('请使用测试页面验证图片访问: http://localhost:[您的端口]/test-image.html');
}); 