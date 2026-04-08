@echo off
echo 登录功能测试脚本
echo ===============================
echo.
echo 此脚本将测试登录功能是否正常工作
echo 请确保后端服务器已启动，端口为3000
echo.
echo 按任意键开始测试...
pause > nul

npm install axios colors --no-save
node test_login.js

echo.
echo 测试完成!
pause 