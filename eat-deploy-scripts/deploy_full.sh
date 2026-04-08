#!/bin/bash

# =============================================
# 吃啥好呢项目自动化部署脚本
# =============================================

# 脚本版本
VERSION="1.0.0"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 默认配置文件路径
CONFIG_FILE="./config.sh"

# 日志文件
LOG_FILE="deploy.log"

# 当前时间戳
TIMESTAMP=$(date +"%Y%m%d%H%M%S")

# =============================================
# 辅助函数
# =============================================

# 打印带颜色的消息
print_message() {
    local level=$1
    local message=$2
    local color=$NC
    
    case $level in
        "info")
            color=$GREEN
            ;;
        "warn")
            color=$YELLOW
            ;;
        "error")
            color=$RED
            ;;
        "debug")
            color=$BLUE
            ;;
        *)
            color=$NC
            ;;
    esac
    
    echo -e "${color}[$(date '+%Y-%m-%d %H:%M:%S')] [$level] $message${NC}"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] [$level] $message" >> $LOG_FILE
}

# 打印分隔线
print_separator() {
    echo -e "${PURPLE}==============================================${NC}"
    echo "=============================================" >> $LOG_FILE
}

# 打印脚本标题
print_title() {
    local title=$1
    print_separator
    echo -e "${CYAN}$title${NC}"
    echo "$title" >> $LOG_FILE
    print_separator
}

# 检查命令是否存在
check_command() {
    local cmd=$1
    if ! command -v $cmd &> /dev/null; then
        print_message "error" "命令 '$cmd' 未找到，请先安装"
        return 1
    fi
    return 0
}

# 执行命令并处理错误
execute_command() {
    local cmd=$1
    local error_msg=$2
    local retry=${3:-true}
    local retries=0
    
    print_message "debug" "执行命令: $cmd"
    
    while [ $retries -lt $MAX_RETRIES ]; do
        if eval "$cmd" >> $LOG_FILE 2>&1; then
            return 0
        else
            retries=$((retries + 1))
            if [ $retries -lt $MAX_RETRIES ] && [ "$retry" = "true" ]; then
                print_message "warn" "$error_msg (尝试 $retries/$MAX_RETRIES)"
                print_message "info" "等待 $RETRY_DELAY 秒后重试..."
                sleep $RETRY_DELAY
            else
                print_message "error" "$error_msg (已达到最大重试次数)"
                return 1
            fi
        fi
    done
    
    return 1
}

# 执行远程命令
execute_remote_command() {
    local cmd=$1
    local error_msg=$2
    local retry=${3:-true}
    
    # 构建SSH命令
    local ssh_cmd="ssh -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP \"$cmd\""
    
    execute_command "$ssh_cmd" "$error_msg" "$retry"
}

# 上传文件到服务器
upload_file() {
    local local_path=$1
    local remote_path=$2
    local error_msg=$3
    local retry=${4:-true}
    
    # 构建SCP命令
    local scp_cmd="scp -o StrictHostKeyChecking=no -P $SERVER_PORT -r $local_path $SERVER_USER@$SERVER_IP:$remote_path"
    
    execute_command "$scp_cmd" "$error_msg" "$retry"
}

# 检查配置文件是否存在
check_config_file() {
    if [ ! -f "$CONFIG_FILE" ]; then
        print_message "error" "配置文件 '$CONFIG_FILE' 不存在"
        print_message "info" "请基于 'config.template.sh' 创建配置文件"
        exit 1
    fi
}

# 显示帮助信息
show_help() {
    echo "吃啥好呢项目自动化部署脚本 v$VERSION"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  -h, --help                显示帮助信息"
    echo "  -c, --config <文件>       指定配置文件路径 (默认: ./config.sh)"
    echo "  -s, --step <步骤>         从指定步骤开始执行 (1-8)"
    echo "  -v, --version             显示版本信息"
    echo ""
    echo "步骤:"
    echo "  1. 环境检查"
    echo "  2. 代码上传"
    echo "  3. 前端构建"
    echo "  4. 后端配置"
    echo "  5. 数据库配置"
    echo "  6. PM2配置"
    echo "  7. Nginx配置"
    echo "  8. 验证部署"
    echo ""
    echo "示例:"
    echo "  $0 --config my-config.sh"
    echo "  $0 --step 3"
    echo ""
}

# 显示版本信息
show_version() {
    echo "吃啥好呢项目自动化部署脚本 v$VERSION"
}

# =============================================
# 部署步骤函数
# =============================================

# 步骤1: 环境检查
check_environment() {
    print_title "步骤1: 环境检查"
    
    # 检查本地必要命令
    print_message "info" "检查本地环境..."
    local required_commands=("ssh" "scp" "tar" "gzip")
    for cmd in "${required_commands[@]}"; do
        if ! check_command $cmd; then
            print_message "error" "本地环境检查失败"
            return 1
        fi
    done
    print_message "info" "本地环境检查通过"
    
    # 检查服务器操作系统
    print_message "info" "检查服务器操作系统..."
    if ! execute_remote_command "cat /etc/os-release | grep -i ubuntu" "服务器不是Ubuntu系统"; then
        print_message "warn" "服务器可能不是Ubuntu系统，但将继续执行"
    else
        print_message "info" "服务器是Ubuntu系统"
    fi
    
    # 检查宝塔面板是否安装
    print_message "info" "检查宝塔面板是否安装..."
    if ! execute_remote_command "test -d $BT_PANEL_PATH" "宝塔面板未安装或路径不正确"; then
        print_message "error" "宝塔面板未安装或路径不正确"
        return 1
    fi
    print_message "info" "宝塔面板已安装"
    
    # 检查服务器必要命令
    print_message "info" "检查服务器环境..."
    local server_required_commands=("curl" "wget" "tar" "gzip" "node" "npm")
    for cmd in "${server_required_commands[@]}"; do
        if ! execute_remote_command "command -v $cmd &> /dev/null || echo 'not found'" "服务器缺少命令: $cmd" "false" | grep -q "not found"; then
            print_message "warn" "服务器缺少命令: $cmd，将尝试安装"
            case $cmd in
                "node"|"npm")
                    print_message "info" "将在后续步骤中安装Node.js和npm"
                    ;;
                *)
                    if ! execute_remote_command "apt-get update && apt-get install -y $cmd" "无法安装命令: $cmd"; then
                        print_message "error" "无法安装命令: $cmd"
                        return 1
                    fi
                    print_message "info" "已安装命令: $cmd"
                    ;;
            esac
        else
            print_message "info" "服务器已安装命令: $cmd"
        fi
    done
    
    print_message "info" "环境检查完成"
    return 0
}# 步骤2: 代码上传
upload_code() {
    print_title "步骤2: 代码上传"
    
    # 创建临时目录
    local temp_dir="/tmp/eat-deploy-$TIMESTAMP"
    print_message "info" "创建临时目录: $temp_dir"
    mkdir -p $temp_dir
    
    # 打包前端代码
    print_message "info" "打包前端代码..."
    local frontend_archive="$temp_dir/frontend.tar.gz"
    if ! execute_command "tar -czf $frontend_archive -C $(dirname $LOCAL_FRONTEND_PATH) $(basename $LOCAL_FRONTEND_PATH)" "打包前端代码失败"; then
        print_message "error" "打包前端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "前端代码打包完成: $frontend_archive"
    
    # 打包后端代码
    print_message "info" "打包后端代码..."
    local backend_archive="$temp_dir/backend.tar.gz"
    if ! execute_command "tar -czf $backend_archive -C $(dirname $LOCAL_BACKEND_PATH) $(basename $LOCAL_BACKEND_PATH)" "打包后端代码失败"; then
        print_message "error" "打包后端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "后端代码打包完成: $backend_archive"
    
    # 在服务器上创建项目目录
    print_message "info" "在服务器上创建项目目录..."
    if ! execute_remote_command "mkdir -p $SERVER_FRONTEND_PATH $SERVER_BACKEND_PATH" "创建服务器项目目录失败"; then
        print_message "error" "创建服务器项目目录失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "服务器项目目录创建完成"
    
    # 上传前端代码
    print_message "info" "上传前端代码到服务器..."
    if ! upload_file "$frontend_archive" "/tmp/" "上传前端代码失败"; then
        print_message "error" "上传前端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "前端代码上传完成"
    
    # 上传后端代码
    print_message "info" "上传后端代码到服务器..."
    if ! upload_file "$backend_archive" "/tmp/" "上传后端代码失败"; then
        print_message "error" "上传后端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "后端代码上传完成"
    
    # 解压前端代码
    print_message "info" "解压前端代码..."
    if ! execute_remote_command "rm -rf $SERVER_FRONTEND_PATH/* && tar -xzf /tmp/frontend.tar.gz -C $(dirname $SERVER_FRONTEND_PATH) && mv $(dirname $SERVER_FRONTEND_PATH)/$(basename $LOCAL_FRONTEND_PATH)/* $SERVER_FRONTEND_PATH/ && rm -rf $(dirname $SERVER_FRONTEND_PATH)/$(basename $LOCAL_FRONTEND_PATH)" "解压前端代码失败"; then
        print_message "error" "解压前端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "前端代码解压完成"
    
    # 解压后端代码
    print_message "info" "解压后端代码..."
    if ! execute_remote_command "rm -rf $SERVER_BACKEND_PATH/* && tar -xzf /tmp/backend.tar.gz -C $(dirname $SERVER_BACKEND_PATH) && mv $(dirname $SERVER_BACKEND_PATH)/$(basename $LOCAL_BACKEND_PATH)/* $SERVER_BACKEND_PATH/ && rm -rf $(dirname $SERVER_BACKEND_PATH)/$(basename $LOCAL_BACKEND_PATH)" "解压后端代码失败"; then
        print_message "error" "解压后端代码失败"
        rm -rf $temp_dir
        return 1
    fi
    print_message "info" "后端代码解压完成"
    
    # 清理临时文件
    print_message "info" "清理临时文件..."
    rm -rf $temp_dir
    execute_remote_command "rm -f /tmp/frontend.tar.gz /tmp/backend.tar.gz" "清理服务器临时文件失败" "false"
    print_message "info" "临时文件清理完成"
    
    print_message "info" "代码上传完成"
    return 0
}

# 步骤3: 前端构建
build_frontend() {
    print_title "步骤3: 前端构建"
    
    if [ "$BUILD_FRONTEND" != "true" ]; then
        print_message "info" "跳过前端构建 (BUILD_FRONTEND=$BUILD_FRONTEND)"
        return 0
    fi
    
    # 安装Node.js和npm（如果需要）
    print_message "info" "检查Node.js和npm..."
    if ! execute_remote_command "command -v node &> /dev/null && command -v npm &> /dev/null" "Node.js或npm未安装" "false"; then
        print_message "info" "安装Node.js和npm..."
        if ! execute_remote_command "curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash - && sudo apt-get install -y nodejs" "安装Node.js失败"; then
            print_message "error" "安装Node.js失败"
            return 1
        fi
        print_message "info" "Node.js和npm安装完成"
    else
        print_message "info" "Node.js和npm已安装"
    fi
    
    # 配置npm使用淘宝镜像源
    print_message "info" "配置npm使用淘宝镜像源..."
    if ! execute_remote_command "npm config set registry https://registry.npmmirror.com" "配置npm镜像源失败"; then
        print_message "error" "配置npm镜像源失败"
        return 1
    fi
    print_message "info" "npm镜像源配置完成"
    
    # 修改前端配置
    print_message "info" "修改前端配置..."
    local api_url="http://$DOMAIN_NAME/api"
    if [ "$USE_SSL" = "true" ]; then
        api_url="https://$DOMAIN_NAME/api"
    fi
    
    # 修改config.js文件
    local config_js_content="// 生成环境变量配置
const isDev = process.env.NODE_ENV === 'development';

// API基础URL
export const API_URL = isDev
    ? 'http://localhost:$BACKEND_PORT/api' // 开发环境
    : '$api_url'; // 生产环境

// 图片基础URL
export const IMAGES_URL = isDev
    ? 'http://localhost:$BACKEND_PORT/uploads' // 开发环境
    : '/uploads'; // 生产环境

// 每页数量
export const PAGE_SIZE = 10;

// 默认头像
export const DEFAULT_AVATAR = '/images/default-avatar.png';

// 默认食物图片
export const DEFAULT_FOOD_IMAGE = '/images/default-food.jpg';

// 允许的文件类型
export const ALLOWED_FILE_TYPES = {
  IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  VIDEO: ['video/mp4', 'video/webm', 'video/ogg']
};

// 最大文件大小 (字节)
export const MAX_FILE_SIZE = {
  IMAGE: 5 * 1024 * 1024, // 5MB
  VIDEO: 50 * 1024 * 1024 // 50MB
};"
    
    # 将配置写入临时文件
    echo "$config_js_content" > /tmp/config.js
    
    # 上传配置文件
    if ! upload_file "/tmp/config.js" "$SERVER_FRONTEND_PATH/src/" "上传前端配置文件失败"; then
        print_message "error" "上传前端配置文件失败"
        return 1
    fi
    print_message "info" "前端配置修改完成"
    
    # 创建.env文件
    print_message "info" "创建前端.env文件..."
    local env_content="VITE_API_URL=$api_url"
    echo "$env_content" > /tmp/.env
    
    # 上传.env文件
    if ! upload_file "/tmp/.env" "$SERVER_FRONTEND_PATH/" "上传前端.env文件失败"; then
        print_message "error" "上传前端.env文件失败"
        return 1
    fi
    print_message "info" "前端.env文件创建完成"
    
    # 安装前端依赖
    print_message "info" "安装前端依赖..."
    if ! execute_remote_command "cd $SERVER_FRONTEND_PATH && npm install --registry=https://registry.npmmirror.com" "安装前端依赖失败"; then
        print_message "error" "安装前端依赖失败"
        return 1
    fi
    print_message "info" "前端依赖安装完成"
    
    # 构建前端代码
    print_message "info" "构建前端代码..."
    if ! execute_remote_command "cd $SERVER_FRONTEND_PATH && npm run build" "构建前端代码失败"; then
        print_message "error" "构建前端代码失败"
        return 1
    fi
    print_message "info" "前端代码构建完成"
    
    print_message "info" "前端构建完成"
    return 0
}# 步骤4: 后端配置
configure_backend() {
    print_title "步骤4: 后端配置"
    
    # 安装Node.js和npm（如果需要）
    print_message "info" "检查Node.js和npm..."
    if ! execute_remote_command "command -v node &> /dev/null && command -v npm &> /dev/null" "Node.js或npm未安装" "false"; then
        print_message "info" "安装Node.js和npm..."
        if ! execute_remote_command "curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash - && sudo apt-get install -y nodejs" "安装Node.js失败"; then
            print_message "error" "安装Node.js失败"
            return 1
        fi
        print_message "info" "Node.js和npm安装完成"
    else
        print_message "info" "Node.js和npm已安装"
    fi
    
    # 配置npm使用淘宝镜像源
    print_message "info" "配置npm使用淘宝镜像源..."
    if ! execute_remote_command "npm config set registry https://registry.npmmirror.com" "配置npm镜像源失败"; then
        print_message "error" "配置npm镜像源失败"
        return 1
    fi
    print_message "info" "npm镜像源配置完成"
    
    # 创建.env文件
    print_message "info" "创建后端.env文件..."
    local cors_origin="http://$DOMAIN_NAME"
    if [ "$USE_SSL" = "true" ]; then
        cors_origin="https://$DOMAIN_NAME"
    fi
    
    local env_content="PORT=$BACKEND_PORT
NODE_ENV=production
MONGODB_URI=$MONGODB_URI
JWT_SECRET=$JWT_SECRET
JWT_EXPIRE=$JWT_EXPIRE
UPLOAD_PATH=$UPLOAD_PATH
MAX_FILE_SIZE=$MAX_FILE_SIZE
CORS_ORIGIN=$cors_origin"
    
    echo "$env_content" > /tmp/.env
    
    # 上传.env文件
    if ! upload_file "/tmp/.env" "$SERVER_BACKEND_PATH/" "上传后端.env文件失败"; then
        print_message "error" "上传后端.env文件失败"
        return 1
    fi
    print_message "info" "后端.env文件创建完成"
    
    # 创建uploads目录及其子目录
    print_message "info" "创建uploads目录及其子目录..."
    if ! execute_remote_command "mkdir -p $SERVER_BACKEND_PATH/$UPLOAD_PATH/{posts,videos,avatars}" "创建uploads目录失败"; then
        print_message "error" "创建uploads目录失败"
        return 1
    fi
    print_message "info" "uploads目录创建完成"
    
    # 设置uploads目录权限
    print_message "info" "设置uploads目录权限..."
    if ! execute_remote_command "chmod -R 755 $SERVER_BACKEND_PATH/$UPLOAD_PATH && chown -R www-data:www-data $SERVER_BACKEND_PATH/$UPLOAD_PATH" "设置uploads目录权限失败"; then
        print_message "error" "设置uploads目录权限失败"
        return 1
    fi
    print_message "info" "uploads目录权限设置完成"
    
    # 安装后端依赖
    print_message "info" "安装后端依赖..."
    if ! execute_remote_command "cd $SERVER_BACKEND_PATH && npm install --registry=https://registry.npmmirror.com" "安装后端依赖失败"; then
        print_message "error" "安装后端依赖失败"
        return 1
    fi
    print_message "info" "后端依赖安装完成"
    
    print_message "info" "后端配置完成"
    return 0
}

# 步骤5: 数据库配置
configure_database() {
    print_title "步骤5: 数据库配置"
    
    if [ "$INIT_DATABASE" != "true" ]; then
        print_message "info" "跳过数据库初始化 (INIT_DATABASE=$INIT_DATABASE)"
        return 0
    fi
    
    # 初始化数据库
    print_message "info" "初始化数据库..."
    if ! execute_remote_command "cd $SERVER_BACKEND_PATH && node seeds/seedDB.js" "初始化数据库失败"; then
        print_message "error" "初始化数据库失败"
        return 1
    fi
    print_message "info" "数据库初始化完成"
    
    print_message "info" "数据库配置完成"
    return 0
}

# 步骤6: PM2配置
configure_pm2() {
    print_title "步骤6: PM2配置"
    
    # 安装PM2
    print_message "info" "安装PM2..."
    if ! execute_remote_command "npm install -g pm2 --registry=https://registry.npmmirror.com" "安装PM2失败"; then
        print_message "error" "安装PM2失败"
        return 1
    fi
    print_message "info" "PM2安装完成"
    
    # 使用PM2启动后端服务
    print_message "info" "启动后端服务..."
    if ! execute_remote_command "cd $SERVER_BACKEND_PATH && pm2 start index.js --name eat-backend" "启动后端服务失败"; then
        print_message "error" "启动后端服务失败"
        return 1
    fi
    print_message "info" "后端服务启动完成"
    
    # 配置PM2开机自启
    print_message "info" "配置PM2开机自启..."
    if ! execute_remote_command "pm2 startup" "配置PM2开机自启失败" "false"; then
        print_message "warn" "PM2开机自启配置可能需要手动执行"
        print_message "info" "请在服务器上执行PM2提供的命令"
    fi
    
    # 保存PM2进程列表
    if ! execute_remote_command "pm2 save" "保存PM2进程列表失败"; then
        print_message "error" "保存PM2进程列表失败"
        return 1
    fi
    print_message "info" "PM2开机自启配置完成"
    
    print_message "info" "PM2配置完成"
    return 0
}# 步骤7: Nginx配置
configure_nginx() {
    print_title "步骤7: Nginx配置"
    
    # 创建Nginx配置文件
    print_message "info" "创建Nginx配置文件..."
    
    local ssl_config=""
    if [ "$USE_SSL" = "true" ]; then
        ssl_config="
    listen 443 ssl http2;
    ssl_certificate /www/server/panel/vhost/cert/$DOMAIN_NAME/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/$DOMAIN_NAME/privkey.pem;
    ssl_protocols TLSv1.1 TLSv1.2 TLSv1.3;
    ssl_ciphers EECDH+CHACHA20:EECDH+CHACHA20-draft:EECDH+AES128:RSA+AES128:EECDH+AES256:RSA+AES256:EECDH+3DES:RSA+3DES:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    add_header Strict-Transport-Security \"max-age=31536000\";
    
    # HTTP重定向到HTTPS
    if (\$server_port !~ 443) {
        rewrite ^(/.*)$ https://\$host\$1 permanent;
    }"
    else
        ssl_config="
    listen 80;"
    fi
    
    local nginx_config="server {
    $ssl_config
    server_name $DOMAIN_NAME;
    index index.html index.htm;
    root $SERVER_FRONTEND_PATH/dist;
    
    # 前端静态文件
    location / {
        try_files \$uri \$uri/ /index.html;
        add_header Cache-Control \"public, max-age=86400\";
    }
    
    # API反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:$BACKEND_PORT/api/;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    
    # 上传文件反向代理
    location /uploads/ {
        proxy_pass http://127.0.0.1:$BACKEND_PORT/uploads/;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    
    # 静态资源缓存
    location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
        expires 7d;
        add_header Cache-Control \"public, max-age=604800\";
    }
    
    # 日志配置
    access_log /www/wwwlogs/$DOMAIN_NAME.log;
    error_log /www/wwwlogs/$DOMAIN_NAME.error.log;
}"
    
    echo "$nginx_config" > /tmp/eat-site.conf
    
    # 上传Nginx配置文件
    if ! upload_file "/tmp/eat-site.conf" "/www/server/panel/vhost/nginx/" "上传Nginx配置文件失败"; then
        print_message "error" "上传Nginx配置文件失败"
        return 1
    fi
    print_message "info" "Nginx配置文件创建完成"
    
    # 创建软链接
    print_message "info" "创建Nginx配置软链接..."
    if ! execute_remote_command "ln -sf /www/server/panel/vhost/nginx/eat-site.conf /www/server/nginx/conf/vhost/$DOMAIN_NAME.conf" "创建Nginx配置软链接失败"; then
        print_message "error" "创建Nginx配置软链接失败"
        return 1
    fi
    print_message "info" "Nginx配置软链接创建完成"
    
    # 检查Nginx配置
    print_message "info" "检查Nginx配置..."
    if ! execute_remote_command "nginx -t" "Nginx配置检查失败"; then
        print_message "error" "Nginx配置检查失败"
        return 1
    fi
    print_message "info" "Nginx配置检查通过"
    
    # 重启Nginx
    print_message "info" "重启Nginx..."
    if ! execute_remote_command "systemctl restart nginx" "重启Nginx失败"; then
        print_message "error" "重启Nginx失败"
        return 1
    fi
    print_message "info" "Nginx重启完成"
    
    print_message "info" "Nginx配置完成"
    return 0
}

# 步骤8: 验证部署
verify_deployment() {
    print_title "步骤8: 验证部署"
    
    # 检查前端是否可访问
    print_message "info" "检查前端是否可访问..."
    local protocol="http"
    if [ "$USE_SSL" = "true" ]; then
        protocol="https"
    fi
    
    if ! execute_command "curl -s -o /dev/null -w '%{http_code}' $protocol://$DOMAIN_NAME/" "检查前端访问失败" | grep -q "200"; then
        print_message "warn" "前端可能无法访问，请手动检查"
    else
        print_message "info" "前端可以正常访问"
    fi
    
    # 检查API是否正常工作
    print_message "info" "检查API是否正常工作..."
    if ! execute_command "curl -s -o /dev/null -w '%{http_code}' $protocol://$DOMAIN_NAME/api/test" "检查API访问失败" | grep -q "200"; then
        print_message "warn" "API可能无法访问，请手动检查"
    else
        print_message "info" "API可以正常访问"
    fi
    
    # 检查后端服务状态
    print_message "info" "检查后端服务状态..."
    if ! execute_remote_command "pm2 status eat-backend | grep -q 'online'" "检查后端服务状态失败"; then
        print_message "warn" "后端服务可能未正常运行，请手动检查"
    else
        print_message "info" "后端服务正常运行"
    fi
    
    print_message "info" "部署验证完成"
    return 0
}# =============================================
# 主函数
# =============================================

main() {
    # 初始化日志文件
    echo "吃啥好呢项目自动化部署脚本 v$VERSION" > $LOG_FILE
    echo "开始时间: $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
    echo "=============================================" >> $LOG_FILE
    
    print_title "吃啥好呢项目自动化部署脚本 v$VERSION"
    print_message "info" "开始部署..."
    
    # 加载配置文件
    print_message "info" "加载配置文件: $CONFIG_FILE"
    source $CONFIG_FILE
    
    # 创建日志目录
    if [ ! -d "$LOG_PATH" ]; then
        mkdir -p $LOG_PATH
    fi
    
    # 执行部署步骤
    local start_step=${START_STEP:-1}
    local success=true
    
    if [ $start_step -le 1 ]; then
        if ! check_environment; then
            success=false
            print_message "error" "环境检查失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤1: 环境检查"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 2 ]; then
        if ! upload_code; then
            success=false
            print_message "error" "代码上传失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤2: 代码上传"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 3 ]; then
        if ! build_frontend; then
            success=false
            print_message "error" "前端构建失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤3: 前端构建"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 4 ]; then
        if ! configure_backend; then
            success=false
            print_message "error" "后端配置失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤4: 后端配置"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 5 ]; then
        if ! configure_database; then
            success=false
            print_message "error" "数据库配置失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤5: 数据库配置"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 6 ]; then
        if ! configure_pm2; then
            success=false
            print_message "error" "PM2配置失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤6: PM2配置"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 7 ]; then
        if ! configure_nginx; then
            success=false
            print_message "error" "Nginx配置失败，部署终止"
            exit 1
        fi
    else
        print_message "info" "跳过步骤7: Nginx配置"
    fi
    
    if [ "$success" = "true" ] && [ $start_step -le 8 ]; then
        if ! verify_deployment; then
            success=false
            print_message "warn" "部署验证存在问题，请手动检查"
        fi
    else
        print_message "info" "跳过步骤8: 验证部署"
    fi
    
    if [ "$success" = "true" ]; then
        print_title "部署完成"
        print_message "info" "吃啥好呢项目已成功部署到服务器"
        print_message "info" "前端地址: http://$DOMAIN_NAME"
        if [ "$USE_SSL" = "true" ]; then
            print_message "info" "前端地址(HTTPS): https://$DOMAIN_NAME"
        fi
        print_message "info" "后端API地址: http://$DOMAIN_NAME/api"
        print_message "info" "部署日志: $LOG_FILE"
    else
        print_title "部署失败"
        print_message "error" "吃啥好呢项目部署失败，请查看日志排查问题"
        print_message "error" "部署日志: $LOG_FILE"
    fi
    
    echo "=============================================" >> $LOG_FILE
    echo "结束时间: $(date '+%Y-%m-%d %H:%M:%S')" >> $LOG_FILE
    echo "部署状态: $([ "$success" = "true" ] && echo "成功" || echo "失败")" >> $LOG_FILE
}

# =============================================
# 解析命令行参数
# =============================================

# 默认值
START_STEP=1

# 解析命令行参数
while [[ $# -gt 0 ]]; do
    key="$1"
    
    case $key in
        -h|--help)
            show_help
            exit 0
            ;;
        -c|--config)
            CONFIG_FILE="$2"
            shift
            shift
            ;;
        -s|--step)
            START_STEP="$2"
            shift
            shift
            ;;
        -v|--version)
            show_version
            exit 0
            ;;
        *)
            print_message "error" "未知选项: $1"
            show_help
            exit 1
            ;;
    esac
done

# 检查配置文件
check_config_file

# 执行主函数
main