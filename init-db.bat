@echo off
echo ===================================
echo 初始化"吃啥好呢"项目数据库
echo ===================================

echo 确保后端环境变量已配置...
if not exist eat-project\eat-backend\.env (
  echo 错误：后端环境变量文件不存在！
  echo 请先复制 eat-project\eat-backend\.env.example 为 .env 并进行配置
  exit /b 1
)

echo 初始化数据库...
cd eat-project\eat-backend
call npm run seed

if %ERRORLEVEL% NEQ 0 (
  echo 数据库初始化失败！
  exit /b %ERRORLEVEL%
)

echo ===================================
echo 数据库初始化成功！
echo 现在可以运行 start.bat 启动项目
echo ===================================

pause
