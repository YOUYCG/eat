/**
 * 登录功能测试脚本
 * 
 * 此脚本模拟前端登录请求，测试后端登录功能是否正常工作
 */

const axios = require('axios');
const colors = require('colors/safe');

// API基础URL
const baseURL = 'http://localhost:3000/api';

// 测试用户信息
const testUser = {
  email: '666@qq.com',
  password: '123456'
};

// 等待函数
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 测试登录
async function testLogin() {
  console.log(colors.yellow('\n===== 开始测试登录功能 =====\n'));
  
  // 测试所有可能的登录路径
  const loginPaths = [
    '/login',
    '/api/login',
    '/users/login',
    '/api/users/login'
  ];
  
  for (const path of loginPaths) {
    console.log(colors.cyan(`\n正在测试登录路径: ${path}`));
    
    try {
      const fullUrl = path.startsWith('/api') ? 
                      `http://localhost:3000${path.slice(4)}` : 
                      `http://localhost:3000${path}`;
                      
      console.log(`发送请求到: ${fullUrl}`);
      
      const response = await axios.post(fullUrl, testUser, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
      
      if (response.status >= 200 && response.status < 300) {
        console.log(colors.green(`✓ 登录成功 (状态码: ${response.status})`));
        
        if (response.data && response.data.token) {
          console.log(colors.green('✓ 收到有效的JWT令牌'));
          console.log(`用户信息: ${response.data.username} (${response.data.email})`);
          console.log(`用户角色: ${response.data.role}`);
        } else {
          console.log(colors.red('✗ 未收到JWT令牌'));
        }
      } else {
        console.log(colors.red(`✗ 请求失败 (状态码: ${response.status})`));
      }
    } catch (error) {
      console.log(colors.red(`✗ 登录失败: ${path}`));
      
      if (error.response) {
        console.log(`状态码: ${error.response.status}`);
        console.log(`错误信息: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        console.log('未收到响应，可能服务器未运行');
      } else {
        console.log(`请求配置错误: ${error.message}`);
      }
    }
    
    // 等待一秒，避免请求过快
    await wait(1000);
  }
  
  console.log(colors.yellow('\n===== 登录测试完成 =====\n'));
}

// 测试账号解锁
async function testUnlockAccount() {
  console.log(colors.yellow('\n===== 测试账号解锁功能 =====\n'));
  
  try {
    const response = await axios.post(`${baseURL}/unlock-account`, {
      email: testUser.email
    });
    
    console.log(colors.green(`✓ 解锁请求成功 (状态码: ${response.status})`));
    console.log(`响应: ${JSON.stringify(response.data)}`);
  } catch (error) {
    console.log(colors.red('✗ 解锁请求失败'));
    
    if (error.response) {
      console.log(`状态码: ${error.response.status}`);
      console.log(`错误信息: ${JSON.stringify(error.response.data)}`);
    } else {
      console.log(`错误: ${error.message}`);
    }
  }
}

// 测试重置账号状态
async function testResetStatus() {
  console.log(colors.yellow('\n===== 测试重置账号状态功能 =====\n'));
  
  try {
    const response = await axios.post(`${baseURL}/reset-status`, {
      email: testUser.email
    });
    
    console.log(colors.green(`✓ 重置状态请求成功 (状态码: ${response.status})`));
    console.log(`响应: ${JSON.stringify(response.data)}`);
  } catch (error) {
    console.log(colors.red('✗ 重置状态请求失败'));
    
    if (error.response) {
      console.log(`状态码: ${error.response.status}`);
      console.log(`错误信息: ${JSON.stringify(error.response.data)}`);
    } else {
      console.log(`错误: ${error.message}`);
    }
  }
}

// 运行所有测试
async function runTests() {
  try {
    // 测试登录功能
    await testLogin();
    
    // 等待2秒
    await wait(2000);
    
    // 测试账号解锁功能
    await testUnlockAccount();
    
    // 等待2秒
    await wait(2000);
    
    // 测试重置账号状态功能
    await testResetStatus();
    
    console.log(colors.yellow('\n===== 所有测试完成 =====\n'));
  } catch (error) {
    console.error('测试过程中出错:', error);
  }
}

// 执行测试
runTests(); 