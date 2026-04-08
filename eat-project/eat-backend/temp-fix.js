// 使用原生http模块创建一个简单的临时服务器，不使用express
// 这样可以避免path-to-regexp问题
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

console.log('启动临时修复服务器...');

// 创建一个简单的HTTP服务器
const server = http.createServer((req, res) => {
  const url = req.url;
  
  console.log(`收到请求: ${url}`);
  
  // 设置CORS头 - 修改为动态源而不是通配符
  const origin = req.headers.origin || 'http://localhost:8080';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }
  
  // 转发到本地服务
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    message: '临时服务器运行中',
    url: url,
    timestamp: new Date().toISOString(),
    instructions: '请修复依赖问题后重启服务器'
  }));
});

// 启动服务器
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`临时服务器运行在 http://localhost:${PORT}`);
  console.log('这是一个临时解决方案，请修复依赖问题后重启正常服务');
});

// 打印帮助信息
console.log('\n修复步骤:');
console.log('1. 按Ctrl+C停止此临时服务');
console.log('2. 运行以下命令:');
console.log('   npm uninstall router path-to-regexp express');
console.log('   npm cache clean --force');
console.log('   npm install express@4.18.2');
console.log('3. 重启正常服务\n'); 