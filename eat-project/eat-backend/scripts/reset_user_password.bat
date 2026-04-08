@echo off
echo 用户密码重置工具
echo ===============================

if "%~2"=="" (
  echo 用法:
  echo  - 重置单个用户密码: reset_user_password.bat email@example.com 新密码
  echo  - 重置所有用户密码: reset_user_password.bat --all 新密码
  echo.
  echo 例如:
  echo   reset_user_password.bat admin@example.com 123456
  echo   reset_user_password.bat --all newpassword123
  goto end
)

node reset_user_password.js %1 %2

:end
pause 