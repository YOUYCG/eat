# =============================================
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