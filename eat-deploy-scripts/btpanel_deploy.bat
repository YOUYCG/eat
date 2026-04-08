@echo off
setlocal enabledelayedexpansion

:: =============================================
:: 吃啥好呢项目 - 宝塔面板一键部署脚本
:: =============================================

:: 脚本版本
set VERSION=1.0.0

:: 颜色定义
set COLOR_ERROR=[91m
set COLOR_SUCCESS=[92m
set COLOR_WARNING=[93m
set COLOR_INFO=[94m
set COLOR_RESET=[0m

:: 配置文件
set CONFIG_FILE=%~dp0btpanel_config.bat

:: 日志文件
set LOG_FILE=%~dp0btpanel_deploy.log

:: 当前时间戳
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "TIMESTAMP=%dt:~0,8%-%dt:~8,6%"

:: =============================================
:: 辅助函数
:: =============================================

:: 打印消息
:print_message
set level=%~1
set message=%~2
set color=%COLOR_RESET%

if "%level%"=="error" (
    set color=%COLOR_ERROR%
) else if "%level%"=="success" (
    set color=%COLOR_SUCCESS%
) else if "%level%"=="warning" (
    set color=%COLOR_WARNING%
) else if "%level%"=="info" (
    set color=%COLOR_INFO%
)

echo %color%[%date% %time%] [%level%] %message%%COLOR_RESET%
echo [%date% %time%] [%level%] %message% >> "%LOG_FILE%"
exit /b 0

:: 打印分隔线
:print_separator
echo =============================================
echo ============================================= >> "%LOG_FILE%"
exit /b 0

:: 打印标题
:print_title
call :print_separator
echo %COLOR_INFO%[%date% %time%] %~1%COLOR_RESET%
echo [%date% %time%] %~1 >> "%LOG_FILE%"
call :print_separator
exit /b 0

:: 检查命令是否存在
:check_command
set cmd=%~1
where %cmd% >nul 2>nul
if %errorlevel% neq 0 (
    call :print_message error "命令 '%cmd%' 未找到，请先安装"
    exit /b 1
)
exit /b 0

:: =============================================
:: 初始化
:: =============================================

:init
:: 初始化日志
echo 吃啥好呢项目 - 宝塔面板一键部署脚本 v%VERSION% > "%LOG_FILE%"
echo 开始时间: %date% %time% >> "%LOG_FILE%"
echo. >> "%LOG_FILE%"

call :print_title "吃啥好呢项目 - 宝塔面板一键部署脚本 v%VERSION%"

:: 检查配置文件
if not exist "%CONFIG_FILE%" (
    call :print_message warning "配置文件不存在，将创建默认配置文件..."
    call :create_default_config
    call :print_message info "已创建默认配置文件: %CONFIG_FILE%"
    call :print_message info "请编辑配置文件后重新运行脚本"
    exit /b 1
)

:: 加载配置
call "%CONFIG_FILE%"
call :print_message info "已加载配置文件: %CONFIG_FILE%"

:: 检查必要命令
call :check_command ssh
if %errorlevel% neq 0 (
    call :print_message error "请先安装Git for Windows，下载地址: https://git-scm.com/download/win"
    exit /b 1
)

call :check_command scp
if %errorlevel% neq 0 (
    call :print_message error "请先安装Git for Windows，下载地址: https://git-scm.com/download/win"
    exit /b 1
)

exit /b 0

:: =============================================
:: 创建默认配置文件
:: =============================================

:create_default_config
(
    echo @echo off
    echo :: =============================================
    echo :: 宝塔面板部署配置文件
    echo :: =============================================
    echo.
    echo :: 服务器信息
    echo set SERVER_IP=your_server_ip
    echo set SERVER_PORT=22
    echo set SERVER_USER=root
    echo set SERVER_PASSWORD=your_password
    echo.
    echo :: 项目路径配置
    echo set LOCAL_FRONTEND_PATH=D:\path\to\your\frontend
    echo set LOCAL_BACKEND_PATH=D:\path\to\your\backend
    echo.
    echo :: 服务器项目目录配置
    echo set SERVER_FRONTEND_PATH=/www/wwwroot/frontend
    echo set SERVER_BACKEND_PATH=/www/wwwroot/backend
    echo.
    echo :: 部署后操作
    echo set RESTART_NGINX=true
    echo set RESTART_NODE=true
    echo set PM2_APP_NAME=eat-backend
    echo.
    echo :: 压缩和解压设置
    echo set COMPRESSION_LEVEL=9
    echo set USE_TAR_GZ=true
    echo.
    echo :: 部署后操作命令
    echo set POST_DEPLOY_COMMANDS=npm install --production,pm2 restart %PM2_APP_NAME%
) > "%CONFIG_FILE%"
exit /b 0

:: =============================================
:: 设置SSH免密登录
:: =============================================

:setup_ssh_key
call :print_title "设置SSH密钥认证"

:: 检查SSH密钥是否存在
call :print_message info "检查SSH密钥是否存在..."
if not exist "%USERPROFILE%\.ssh\id_rsa" (
    call :print_message info "SSH密钥不存在，正在生成..."
    mkdir "%USERPROFILE%\.ssh" 2>nul
    ssh-keygen -t rsa -b 4096 -f "%USERPROFILE%\.ssh\id_rsa" -N ""
    if %errorlevel% neq 0 (
        call :print_message error "生成SSH密钥失败"
        exit /b 1
    )
    call :print_message success "SSH密钥生成完成"
) else (
    call :print_message info "SSH密钥已存在"
)

:: 上传公钥到服务器
call :print_message info "上传公钥到服务器 %SERVER_IP%..."

:: 使用sshpass自动输入密码方式（使用临时的expect脚本）
set EXPECT_SCRIPT=%TEMP%\ssh_key_upload.exp
(
    echo #!/usr/bin/expect -f
    echo spawn ssh-copy-id -o StrictHostKeyChecking=no -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP%
    echo expect "password:"
    echo send "%SERVER_PASSWORD%\r"
    echo expect eof
) > "%EXPECT_SCRIPT%"

:: 执行expect脚本
bash -c "chmod +x %EXPECT_SCRIPT% && %EXPECT_SCRIPT%"

:: 如果expect失败，尝试手动方式
if %errorlevel% neq 0 (
    call :print_message warning "自动上传密钥失败，尝试手动方式..."
    call :print_message info "请在提示时输入服务器密码..."
    ssh-copy-id -o StrictHostKeyChecking=no -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP%
    
    if %errorlevel% neq 0 (
        :: 如果ssh-copy-id失败，尝试手动操作
        call :print_message warning "ssh-copy-id失败，尝试手动创建authorized_keys..."
        
        :: 确保.ssh目录存在
        ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "mkdir -p ~/.ssh && chmod 700 ~/.ssh" || (
            call :print_message error "无法创建远程.ssh目录"
            exit /b 1
        )
        
        :: 上传公钥
        type "%USERPROFILE%\.ssh\id_rsa.pub" | ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys" || (
            call :print_message error "无法上传SSH公钥到服务器"
            exit /b 1
        )
    )
)

:: 测试SSH连接
call :print_message info "测试SSH连接..."
ssh -o StrictHostKeyChecking=no -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "echo 'SSH连接测试成功'" > nul
if %errorlevel% neq 0 (
    call :print_message error "SSH连接测试失败"
    exit /b 1
)

call :print_message success "SSH密钥认证设置完成，现在可以免密登录服务器"
exit /b 0

:: =============================================
:: 压缩前端项目
:: =============================================

:compress_frontend
call :print_title "压缩前端项目"

:: 检查前端项目目录
if not exist "%LOCAL_FRONTEND_PATH%" (
    call :print_message error "前端项目目录不存在: %LOCAL_FRONTEND_PATH%"
    exit /b 1
)

call :print_message info "正在压缩前端项目..."

:: 创建临时目录
set TEMP_DIR=%TEMP%\eat-frontend-%TIMESTAMP%
mkdir "%TEMP_DIR%" 2>nul

:: 构建前端项目（如果需要）
if "%BUILD_FRONTEND%"=="true" (
    call :print_message info "正在构建前端项目..."
    pushd "%LOCAL_FRONTEND_PATH%"
    call npm run build || (
        call :print_message error "前端项目构建失败"
        popd
        exit /b 1
    )
    popd
    call :print_message success "前端项目构建完成"
)

:: 确定前端构建输出目录
if exist "%LOCAL_FRONTEND_PATH%\dist" (
    set FRONTEND_DIST_PATH=%LOCAL_FRONTEND_PATH%\dist
) else (
    set FRONTEND_DIST_PATH=%LOCAL_FRONTEND_PATH%
)

:: 压缩前端项目
set FRONTEND_ARCHIVE=%TEMP_DIR%\frontend.tar.gz
call :print_message info "压缩前端项目到: %FRONTEND_ARCHIVE%"

pushd "%FRONTEND_DIST_PATH%"
tar -czf "%FRONTEND_ARCHIVE%" --exclude="node_modules" --exclude=".git" .
if %errorlevel% neq 0 (
    call :print_message error "前端项目压缩失败"
    popd
    exit /b 1
)
popd

call :print_message success "前端项目压缩完成"
exit /b 0

:: =============================================
:: 压缩后端项目
:: =============================================

:compress_backend
call :print_title "压缩后端项目"

:: 检查后端项目目录
if not exist "%LOCAL_BACKEND_PATH%" (
    call :print_message error "后端项目目录不存在: %LOCAL_BACKEND_PATH%"
    exit /b 1
)

call :print_message info "正在压缩后端项目..."

:: 创建临时目录
set TEMP_DIR=%TEMP%\eat-backend-%TIMESTAMP%
mkdir "%TEMP_DIR%" 2>nul

:: 压缩后端项目
set BACKEND_ARCHIVE=%TEMP_DIR%\backend.tar.gz
call :print_message info "压缩后端项目到: %BACKEND_ARCHIVE%"

pushd "%LOCAL_BACKEND_PATH%"
tar -czf "%BACKEND_ARCHIVE%" --exclude="node_modules" --exclude=".git" .
if %errorlevel% neq 0 (
    call :print_message error "后端项目压缩失败"
    popd
    exit /b 1
)
popd

call :print_message success "后端项目压缩完成"
exit /b 0

:: =============================================
:: 上传和解压前端项目
:: =============================================

:deploy_frontend
call :print_title "部署前端项目"

:: 上传前端压缩包
call :print_message info "上传前端项目到服务器..."
scp -P %SERVER_PORT% "%FRONTEND_ARCHIVE%" %SERVER_USER%@%SERVER_IP%:/tmp/frontend.tar.gz
if %errorlevel% neq 0 (
    call :print_message error "前端项目上传失败"
    exit /b 1
)
call :print_message success "前端项目上传完成"

:: 解压前端项目
call :print_message info "解压前端项目到目标目录..."

:: 创建解压脚本
set UNPACK_SCRIPT=%TEMP%\unpack_frontend.sh
(
    echo #!/bin/bash
    echo mkdir -p %SERVER_FRONTEND_PATH%
    echo rm -rf %SERVER_FRONTEND_PATH%/* # 清空目标目录
    echo tar -xzf /tmp/frontend.tar.gz -C %SERVER_FRONTEND_PATH%
    echo if [ $? -eq 0 ]; then
    echo   echo "前端项目解压成功"
    echo   rm -f /tmp/frontend.tar.gz
    echo   exit 0
    echo else
    echo   echo "前端项目解压失败"
    echo   exit 1
    echo fi
) > "%UNPACK_SCRIPT%"

:: 上传并执行解压脚本
scp -P %SERVER_PORT% "%UNPACK_SCRIPT%" %SERVER_USER%@%SERVER_IP%:/tmp/unpack_frontend.sh
if %errorlevel% neq 0 (
    call :print_message error "解压脚本上传失败"
    exit /b 1
)

ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "chmod +x /tmp/unpack_frontend.sh && /tmp/unpack_frontend.sh"
if %errorlevel% neq 0 (
    call :print_message error "前端项目解压失败"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cat /tmp/frontend.tar.gz | tar -tzf - > /dev/null || echo '压缩包可能已损坏'"
    exit /b 1
)

call :print_message success "前端项目部署完成"
exit /b 0

:: =============================================
:: 上传和解压后端项目
:: =============================================

:deploy_backend
call :print_title "部署后端项目"

:: 上传后端压缩包
call :print_message info "上传后端项目到服务器..."
scp -P %SERVER_PORT% "%BACKEND_ARCHIVE%" %SERVER_USER%@%SERVER_IP%:/tmp/backend.tar.gz
if %errorlevel% neq 0 (
    call :print_message error "后端项目上传失败"
    exit /b 1
)
call :print_message success "后端项目上传完成"

:: 解压后端项目
call :print_message info "解压后端项目到目标目录..."

:: 创建解压脚本
set UNPACK_SCRIPT=%TEMP%\unpack_backend.sh
(
    echo #!/bin/bash
    echo mkdir -p %SERVER_BACKEND_PATH%
    echo rm -rf %SERVER_BACKEND_PATH%/* # 清空目标目录
    echo tar -xzf /tmp/backend.tar.gz -C %SERVER_BACKEND_PATH%
    echo if [ $? -eq 0 ]; then
    echo   echo "后端项目解压成功"
    echo   rm -f /tmp/backend.tar.gz
    echo   exit 0
    echo else
    echo   echo "后端项目解压失败"
    echo   exit 1
    echo fi
) > "%UNPACK_SCRIPT%"

:: 上传并执行解压脚本
scp -P %SERVER_PORT% "%UNPACK_SCRIPT%" %SERVER_USER%@%SERVER_IP%:/tmp/unpack_backend.sh
if %errorlevel% neq 0 (
    call :print_message error "解压脚本上传失败"
    exit /b 1
)

ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "chmod +x /tmp/unpack_backend.sh && /tmp/unpack_backend.sh"
if %errorlevel% neq 0 (
    call :print_message error "后端项目解压失败"
    exit /b 1
)

call :print_message success "后端项目部署完成"
exit /b 0

:: =============================================
:: 部署后操作
:: =============================================

:post_deploy
call :print_title "执行部署后操作"

:: 分割POST_DEPLOY_COMMANDS字符串
for /f "tokens=1-10 delims=," %%a in ("%POST_DEPLOY_COMMANDS%") do (
    set "cmd1=%%a"
    set "cmd2=%%b"
    set "cmd3=%%c"
    set "cmd4=%%d"
    set "cmd5=%%e"
    set "cmd6=%%f"
    set "cmd7=%%g"
    set "cmd8=%%h"
    set "cmd9=%%i"
    set "cmd10=%%j"
)

:: 执行后端项目部署后操作
if defined cmd1 (
    call :print_message info "执行命令: !cmd1!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd1!"
)

if defined cmd2 (
    call :print_message info "执行命令: !cmd2!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd2!"
)

if defined cmd3 (
    call :print_message info "执行命令: !cmd3!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd3!"
)

if defined cmd4 (
    call :print_message info "执行命令: !cmd4!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd4!"
)

if defined cmd5 (
    call :print_message info "执行命令: !cmd5!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd5!"
)

if defined cmd6 (
    call :print_message info "执行命令: !cmd6!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd6!"
)

if defined cmd7 (
    call :print_message info "执行命令: !cmd7!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd7!"
)

if defined cmd8 (
    call :print_message info "执行命令: !cmd8!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd8!"
)

if defined cmd9 (
    call :print_message info "执行命令: !cmd9!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd9!"
)

if defined cmd10 (
    call :print_message info "执行命令: !cmd10!"
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "cd %SERVER_BACKEND_PATH% && !cmd10!"
)

:: 重启Nginx
if "%RESTART_NGINX%"=="true" (
    call :print_message info "重启Nginx服务..."
    ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "/www/server/panel/script/restart_nginx.sh"
    if %errorlevel% neq 0 (
        ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "systemctl restart nginx"
        if %errorlevel% neq 0 (
            call :print_message warning "无法通过脚本或systemctl重启Nginx"
            ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "service nginx restart"
            if %errorlevel% neq 0 (
                call :print_message error "无法重启Nginx服务"
            ) else (
                call :print_message success "Nginx服务已重启"
            )
        ) else (
            call :print_message success "Nginx服务已重启"
        )
    ) else (
        call :print_message success "Nginx服务已重启"
    )
)

call :print_message success "部署后操作完成"
exit /b 0

:: =============================================
:: 验证部署
:: =============================================

:verify_deploy
call :print_title "验证部署"

:: 尝试访问前端网站
call :print_message info "验证前端部署..."
ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "curl -s -I http://localhost | grep -E 'HTTP/1.[01] [23][0-9][0-9]'"
if %errorlevel% neq 0 (
    call :print_message warning "无法通过localhost验证前端部署，请手动检查"
) else (
    call :print_message success "前端部署验证成功"
)

:: 尝试访问后端API
call :print_message info "验证后端部署..."
ssh -p %SERVER_PORT% %SERVER_USER%@%SERVER_IP% "curl -s -I http://localhost:%BACKEND_PORT% | grep -E 'HTTP/1.[01] [23][0-9][0-9]'"
if %errorlevel% neq 0 (
    call :print_message warning "无法通过localhost验证后端部署，请手动检查"
) else (
    call :print_message success "后端部署验证成功"
)

call :print_message success "部署验证完成"
exit /b 0

:: =============================================
:: 主函数
:: =============================================

:main
call :init
if %errorlevel% neq 0 exit /b %errorlevel%

echo 是否需要设置SSH免密登录？(y/n)
set /p setup_ssh=
if /i "%setup_ssh%"=="y" (
    call :setup_ssh_key
    if %errorlevel% neq 0 exit /b %errorlevel%
)

call :print_message info "开始部署前端项目..."
call :compress_frontend
if %errorlevel% neq 0 exit /b %errorlevel%

call :deploy_frontend
if %errorlevel% neq 0 exit /b %errorlevel%

call :print_message info "开始部署后端项目..."
call :compress_backend
if %errorlevel% neq 0 exit /b %errorlevel%

call :deploy_backend
if %errorlevel% neq 0 exit /b %errorlevel%

call :post_deploy
if %errorlevel% neq 0 exit /b %errorlevel%

call :verify_deploy
if %errorlevel% neq 0 exit /b %errorlevel%

call :print_title "部署完成"
call :print_message success "吃啥好呢项目已成功部署到宝塔面板服务器！"
exit /b 0

:: =============================================
:: 启动脚本
:: =============================================

call :main
if %errorlevel% neq 0 (
    call :print_message error "部署过程中出现错误，请检查日志: %LOG_FILE%"
    echo.
    echo 按任意键退出...
    pause > nul
    exit /b %errorlevel%
) else (
    echo.
    echo 脚本执行完成，按任意键退出...
    pause > nul
) 