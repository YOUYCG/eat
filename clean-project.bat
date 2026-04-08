@echo off
echo ===================================
echo 清理"吃啥好呢"项目
echo ===================================

echo 此脚本将删除以下内容：
echo - node_modules 目录
echo - dist 目录
echo - 日志文件
echo - 临时文件
echo - 测试文件
echo.
echo 警告：此操作不可逆！
echo.
set /p confirm=是否继续？(Y/N): 

if /i "%confirm%" NEQ "Y" (
  echo 操作已取消
  exit /b 0
)

echo 清理前端项目...
if exist eat-project\eat-frontend\node_modules (
  echo 删除前端 node_modules...
  rmdir /s /q eat-project\eat-frontend\node_modules
)

if exist eat-project\eat-frontend\dist (
  echo 删除前端 dist...
  rmdir /s /q eat-project\eat-frontend\dist
)

echo 清理后端项目...
if exist eat-project\eat-backend\node_modules (
  echo 删除后端 node_modules...
  rmdir /s /q eat-project\eat-backend\node_modules
)

echo 删除日志文件...
del /s /q *.log

echo 删除测试文件...
del /q test-*.js
del /q *-test.js

echo 删除临时文件...
del /s /q *.tmp
del /s /q *.bak

echo ===================================
echo 项目清理完成！
echo 如需重新安装依赖，请运行 install.bat
echo ===================================

pause
