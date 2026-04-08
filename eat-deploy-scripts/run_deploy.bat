@echo off
echo =============================================
echo 在Git Bash中执行吃啥好呢项目部署脚本
echo =============================================
echo.

:: 检查Git Bash是否安装
where bash >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] Git Bash未安装，请先安装Git for Windows
    echo 下载地址: https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)

:: 获取当前脚本所在目录的绝对路径
set SCRIPT_DIR=%~dp0
set SCRIPT_DIR=%SCRIPT_DIR:~0,-1%

:: 将Windows路径转换为Git Bash路径格式
set BASH_PATH=%SCRIPT_DIR:\=/%
set BASH_PATH=%BASH_PATH::=%
set BASH_PATH=/%BASH_PATH%

echo [信息] 将在Git Bash中执行部署脚本
echo [信息] 脚本路径: %SCRIPT_DIR%
echo [信息] Git Bash路径: %BASH_PATH%
echo.

:: 在Git Bash中执行脚本
echo [信息] 启动Git Bash...
start "" "C:\Program Files\Git\bin\bash.exe" --login -i -c "cd '%BASH_PATH%' && chmod +x deploy_complete.sh && ./deploy_complete.sh; echo '按任意键退出...'; read -n 1"

echo [信息] Git Bash已启动，请在Git Bash窗口中查看部署进度
echo.

exit /b 0
