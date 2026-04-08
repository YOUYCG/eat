# 步骤4: 后端配置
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
}