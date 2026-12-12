@echo off
:: =============================================
:: 服务器配置
:: =============================================
:: 服务器信息
set SERVER_IP=115.175.42.188
set SERVER_PORT=22
set SERVER_USER=root
rem Set SERVER_PASSWORD in the deployment environment.

:: 宝塔面板信息
set BT_PANEL_PATH=/www/server/panel

:: =============================================
:: 项目配置
:: =============================================
:: 本地项目路径
set LOCAL_FRONTEND_PATH=d:/eat/eat-project/eat-frontend
set LOCAL_BACKEND_PATH=d:/eat/eat-project/eat-backend

:: 服务器项目路径
set SERVER_FRONTEND_PATH=/www/wwwroot/eat-frontend
set SERVER_BACKEND_PATH=/www/wwwroot/eat-backend

:: 域名配置
set DOMAIN_NAME=cdsh.youycg.site
set USE_SSL=false

:: =============================================
:: 数据库配置
:: =============================================
:: MongoDB Atlas连接信息
rem Set MONGODB_URI in the deployment environment.
set INIT_DATABASE=true

:: =============================================
:: 后端配置
:: =============================================
:: 后端服务端口
set BACKEND_PORT=5001

:: JWT配置
rem Set JWT_SECRET in the deployment environment.
set JWT_EXPIRE=30d

:: 上传文件配置
set UPLOAD_PATH=uploads
set MAX_FILE_SIZE=5242880

:: =============================================
:: 前端配置
:: =============================================
:: 前端构建配置
set BUILD_FRONTEND=true

:: =============================================
:: 其他配置
:: =============================================
:: 日志配置
set LOG_PATH=/var/log/eat-deploy
set LOG_LEVEL=info

:: 超时配置
set TIMEOUT=600

:: 重试配置
set MAX_RETRIES=3
set RETRY_DELAY=5
