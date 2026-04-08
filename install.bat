@echo off
echo ===================================
echo 安装"吃啥好呢"项目依赖
echo ===================================

echo 安装后端依赖...
cd eat-project\eat-backend
call npm install
if %ERRORLEVEL% NEQ 0 (
  echo 后端依赖安装失败！
  exit /b %ERRORLEVEL%
)

echo 后端依赖安装成功！

echo 安装前端依赖...
cd ..\eat-frontend
call npm install
if %ERRORLEVEL% NEQ 0 (
  echo 前端依赖安装失败！
  exit /b %ERRORLEVEL%
)

echo 前端依赖安装成功！

echo ===================================
echo 所有依赖安装完成！
echo 请配置环境变量文件：
echo 1. 复制 eat-project\eat-backend\.env.example 为 .env 并进行配置
echo 2. 复制 eat-project\eat-frontend\.env.example 为 .env 并进行配置
echo 3. 运行 start.bat 启动项目
echo ===================================

pause
