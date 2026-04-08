@echo off
echo ===================================
echo 启动"吃啥好呢"项目
echo ===================================

echo 启动后端服务...
start cmd /k "cd eat-project\eat-backend && npm run dev"

echo 等待后端服务启动...
timeout /t 5 /nobreak > nul

echo 启动前端服务...
start cmd /k "cd eat-project\eat-frontend && npm run serve"

echo ===================================
echo 服务已启动！
echo 前端地址：http://localhost:8080
echo 后端地址：http://localhost:5000
echo ===================================
