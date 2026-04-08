@echo off
setlocal enabledelayedexpansion

:: =============================================
:: 吃啥好呢项目自动化部署脚本 - Windows版本
:: =============================================

:: 脚本版本
set VERSION=1.0.0

:: 颜色定义
set RED=Error
set GREEN=Success
set YELLOW=Warning
set BLUE=Info
set PURPLE=====
set CYAN=Title
set NC=

:: 默认配置文件路径
set CONFIG_FILE=config.bat

:: 日志文件
set LOG_FILE=deploy.log

:: 当前时间戳
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "TIMESTAMP=%dt:~0,14%"

:: =============================================
:: 辅助函数
:: =============================================

:: 打印带颜色的消息
:print_message
set level=%~1
set message=%~2
set color=%NC%

if "%level%"=="info" (
    set color=%GREEN%
) else if "%level%"=="warn" (
    set color=%YELLOW%
) else if "%level%"=="error" (
    set color=%RED%
) else if "%level%"=="debug" (
    set color=%BLUE%
)

echo [%date% %time%] [%color%] %message%
echo [%date% %time%] [%level%] %message% >> %LOG_FILE%
goto :eof

:: 打印分隔线
:print_separator
echo =============================================
echo ============================================= >> %LOG_FILE%
goto :eof

:: 打印脚本标题
:print_title
set title=%~1
call :print_separator
echo %title%
echo %title% >> %LOG_FILE%
call :print_separator
goto :eof

:: 检查命令是否存在
:check_command
set cmd=%~1
where %cmd% >nul 2>nul
if %errorlevel% neq 0 (
    call :print_message error "命令 '%cmd%' 未找到，请先安装"
    exit /b 1
)
exit /b 0

:: 显示帮助信息
:show_help
echo 吃啥好呢项目自动化部署脚本 - Windows版本 v%VERSION%
echo.
echo 用法: %0 [选项]
echo.
echo 选项:
echo   /h, /help                显示帮助信息
echo   /c, /config ^<文件^>       指定配置文件路径 (默认: config.bat)
echo   /v, /version             显示版本信息
echo.
echo 说明:
echo   此脚本是deploy.sh的Windows兼容版本，用于在Windows环境中执行部署前的准备工作。
echo   完整部署仍需要在Linux环境中执行。
echo.
echo 示例:
echo   %0 /config my-config.bat
echo.
goto :eof

:: 显示版本信息
:show_version
echo 吃啥好呢项目自动化部署脚本 - Windows版本 v%VERSION%
goto :eof

:: =============================================
:: 主函数
:: =============================================

:main
:: 初始化日志文件
echo 吃啥好呢项目自动化部署脚本 - Windows版本 v%VERSION% > %LOG_FILE%
echo 开始时间: %date% %time% >> %LOG_FILE%
echo ============================================= >> %LOG_FILE%

call :print_title "吃啥好呢项目自动化部署脚本 - Windows版本 v%VERSION%"
call :print_message info "开始部署准备..."

:: 检查配置文件
if not exist "%CONFIG_FILE%" (
    call :print_message error "配置文件 '%CONFIG_FILE%' 不存在"
    call :print_message info "请创建配置文件"
    exit /b 1
)

:: 检查Git Bash是否安装
call :print_message info "检查Git Bash是否安装..."
where bash >nul 2>nul
if %errorlevel% neq 0 (
    call :print_message error "Git Bash未安装，请先安装Git for Windows"
    call :print_message info "下载地址: https://git-scm.com/download/win"
    exit /b 1
)
call :print_message info "Git Bash已安装"

:: 检查SSH是否可用
call :print_message info "检查SSH是否可用..."
where ssh >nul 2>nul
if %errorlevel% neq 0 (
    call :print_message error "SSH命令未找到，请确保Git Bash正确安装"
    exit /b 1
)
call :print_message info "SSH可用"

:: 提示用户使用Git Bash执行原始脚本
call :print_message info "Windows环境检查完成"
call :print_message info "请使用Git Bash执行原始部署脚本:"
echo.
echo   1. 打开Git Bash
echo   2. 导航到脚本目录: cd /d/eat/eat-deploy-scripts
echo   3. 执行脚本: ./deploy.sh
echo.
call :print_message info "或者直接双击 run_in_git_bash.bat 文件"

goto :eof

:: =============================================
:: 解析命令行参数
:: =============================================

:parse_args
if "%~1"=="" goto main

if /i "%~1"=="/h" (
    call :show_help
    exit /b 0
) else if /i "%~1"=="/help" (
    call :show_help
    exit /b 0
) else if /i "%~1"=="/c" (
    set CONFIG_FILE=%~2
    shift
    shift
    goto parse_args
) else if /i "%~1"=="/config" (
    set CONFIG_FILE=%~2
    shift
    shift
    goto parse_args
) else if /i "%~1"=="/v" (
    call :show_version
    exit /b 0
) else if /i "%~1"=="/version" (
    call :show_version
    exit /b 0
) else (
    call :print_message error "未知选项: %~1"
    call :show_help
    exit /b 1
)

:: =============================================
:: 启动脚本
:: =============================================

call :parse_args %*
