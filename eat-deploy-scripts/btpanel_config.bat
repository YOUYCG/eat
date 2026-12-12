@echo off
:: =============================================
:: 吃啥好呢项目 - 宝塔面板部署配置文件
:: =============================================

:: =============================================
:: 服务器配置
:: =============================================
:: 服务器连接信息
set SERVER_IP=115.175.42.188
set SERVER_PORT=22
set SERVER_USER=root
rem Set SERVER_PASSWORD in the deployment environment.

:: =============================================
:: 项目路径配置
:: =============================================
:: 本地项目路径
set LOCAL_FRONTEND_PATH=D:\eat\eat-project\eat-frontend
set LOCAL_BACKEND_PATH=D:\eat\eat-project\eat-backend

:: 是否在部署前构建前端项目
set BUILD_FRONTEND=true

:: 服务器项目目录（宝塔面板网站目录）
set SERVER_FRONTEND_PATH=/www/wwwroot/eat-frontend
set SERVER_BACKEND_PATH=/www/wwwroot/eat-backend

:: =============================================
:: 部署后操作
:: =============================================
:: 是否重启Nginx
set RESTART_NGINX=true

:: 是否重启Node应用
set RESTART_NODE=true

:: PM2应用名称（如果使用PM2）
set PM2_APP_NAME=eat-backend

:: 后端端口
set BACKEND_PORT=5001

:: =============================================
:: 部署后执行的命令（以逗号分隔）
:: =============================================
:: 这些命令将在服务器上按顺序执行
:: 例如: npm install,npm run build,pm2 restart app
set POST_DEPLOY_COMMANDS=npm install,npm run build,pm2 restart %PM2_APP_NAME% 