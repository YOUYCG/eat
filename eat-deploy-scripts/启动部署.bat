@echo off
echo 正在启动吃啥好呢项目部署脚本...
echo.

:: 运行部署脚本
call "%~dp0btpanel_deploy.bat"

echo.
echo 脚本执行完毕，按任意键退出...
pause > nul 