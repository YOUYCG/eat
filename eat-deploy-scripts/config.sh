#!/bin/bash

# =============================================
# 服务器配置
# =============================================
# 服务器信息
SERVER_IP="115.175.42.188"
SERVER_PORT="22"
SERVER_USER="root"
SERVER_PASSWORD="011117@you"  # 如果使用SSH密钥认证，可以留空

# 宝塔面板信息
BT_PANEL_PATH="/www/server/panel"  # 宝塔面板安装路径

# =============================================
# 项目配置
# =============================================
# 本地项目路径
LOCAL_FRONTEND_PATH="/d/eat/eat-project/eat-frontend"
LOCAL_BACKEND_PATH="/d/eat/eat-project/eat-backend"

# 服务器项目路径
SERVER_FRONTEND_PATH="/www/wwwroot/eat-frontend"
SERVER_BACKEND_PATH="/www/wwwroot/eat-backend"

# 域名配置
DOMAIN_NAME="cdsh.youycg.site"  # 如果没有域名，可以使用服务器IP
USE_SSL="false"  # 是否使用SSL，true或false

# =============================================
# 数据库配置
# =============================================
# MongoDB Atlas连接信息
MONGODB_URI="mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app"
INIT_DATABASE="true"  # 是否初始化数据库，true或false

# =============================================
# 后端配置
# =============================================
# 后端服务端口
BACKEND_PORT="5001"

# JWT配置
JWT_SECRET="eat_app_jwt_secret_key_2025_05_08_secure_random_string"
JWT_EXPIRE="30d"

# 上传文件配置
UPLOAD_PATH="uploads"
MAX_FILE_SIZE="5242880"  # 5MB

# =============================================
# 前端配置
# =============================================
# 前端构建配置
BUILD_FRONTEND="true"  # 是否在服务器上构建前端，true或false

# =============================================
# 其他配置
# =============================================
# 日志配置
LOG_PATH="/var/log/eat-deploy"
LOG_LEVEL="info"  # debug, info, warn, error

# 超时配置
TIMEOUT="600"  # 命令执行超时时间（秒）

# 重试配置
MAX_RETRIES="3"  # 最大重试次数
RETRY_DELAY="5"  # 重试间隔（秒）
