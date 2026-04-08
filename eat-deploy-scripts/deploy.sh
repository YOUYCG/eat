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
}