# 步骤2: 代码上传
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
}