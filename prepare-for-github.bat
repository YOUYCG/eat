@echo off
echo ===================================
echo 准备"吃啥好呢"项目用于GitHub发布
echo ===================================

echo 此脚本将删除以下内容：
echo - 测试文件
echo - 临时文件
echo - 备份文件
echo - 敏感信息
echo.
echo 警告：此操作不可逆！
echo.
set /p confirm=是否继续？(Y/N): 

if /i "%confirm%" NEQ "Y" (
  echo 操作已取消
  exit /b 0
)

echo 删除根目录下的测试文件...
del /q test-*.js
del /q *-test.js

echo 删除后端临时文件...
del /q eat-project\eat-backend\check*.js
del /q eat-project\eat-backend\*fix*.js
del /q eat-project\eat-backend\direct-update.js
del /q eat-project\eat-backend\list-users.js
del /q eat-project\eat-backend\path-test.js
del /q eat-project\eat-backend\reset-all-passwords.js
del /q eat-project\eat-backend\restart.js
del /q eat-project\eat-backend\temp-*.js
del /q eat-project\eat-backend\test-*.js
del /q eat-project\eat-backend\unlock-account.js
del /q eat-project\eat-backend\update-password.js
del /q eat-project\eat-backend\urgent-fix.js

echo 删除前端临时文件...
del /q eat-project\check-*.html

echo 删除备份文件...
del /q eat-project\eat-backend\*.bak
rmdir /s /q eat-project\eat-backend\backup

echo 创建环境变量模板...
echo # 服务器配置 > eat-project\eat-backend\.env.example
echo PORT=5000 >> eat-project\eat-backend\.env.example
echo NODE_ENV=development >> eat-project\eat-backend\.env.example
echo. >> eat-project\eat-backend\.env.example
echo # 数据库配置 >> eat-project\eat-backend\.env.example
echo MONGODB_URI=mongodb+srv://^<username^>:^<password^>@^<cluster^>.mongodb.net/^<database^> >> eat-project\eat-backend\.env.example
echo. >> eat-project\eat-backend\.env.example
echo # JWT配置 >> eat-project\eat-backend\.env.example
echo JWT_SECRET=your_jwt_secret_key_here >> eat-project\eat-backend\.env.example
echo JWT_EXPIRE=30d >> eat-project\eat-backend\.env.example
echo. >> eat-project\eat-backend\.env.example
echo # 上传文件配置 >> eat-project\eat-backend\.env.example
echo UPLOAD_PATH=uploads >> eat-project\eat-backend\.env.example
echo MAX_FILE_SIZE=5242880 # 5MB >> eat-project\eat-backend\.env.example
echo. >> eat-project\eat-backend\.env.example
echo # 跨域配置 >> eat-project\eat-backend\.env.example
echo CORS_ORIGIN=http://localhost:8080 >> eat-project\eat-backend\.env.example

echo VITE_API_URL=http://localhost:5000/api > eat-project\eat-frontend\.env.example

echo ===================================
echo 项目准备完成！
echo 现在可以将项目提交到GitHub
echo ===================================

pause
