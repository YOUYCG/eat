# 步骤7: Nginx配置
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
}