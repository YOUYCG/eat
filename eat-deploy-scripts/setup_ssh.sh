#!/bin/bash

# =============================================
# 设置SSH密钥认证脚本
# =============================================

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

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
}

# 打印分隔线
print_separator() {
    echo -e "${PURPLE}==============================================${NC}"
}

# 打印脚本标题
print_title() {
    local title=$1
    print_separator
    echo -e "${CYAN}$title${NC}"
    print_separator
}

# 检查配置文件是否存在
check_config_file() {
    if [ ! -f "./config.sh" ]; then
        print_message "error" "配置文件 './config.sh' 不存在"
        print_message "info" "请基于 'config.template.sh' 创建配置文件"
        exit 1
    fi
}

# 主函数
main() {
    print_title "设置SSH密钥认证"
    
    # 加载配置文件
    print_message "info" "加载配置文件: ./config.sh"
    source ./config.sh
    
    # 检查SSH密钥是否存在
    print_message "info" "检查SSH密钥是否存在..."
    if [ ! -f "$HOME/.ssh/id_rsa" ]; then
        print_message "info" "SSH密钥不存在，正在生成..."
        ssh-keygen -t rsa -b 4096 -f "$HOME/.ssh/id_rsa" -N ""
        if [ $? -ne 0 ]; then
            print_message "error" "生成SSH密钥失败"
            exit 1
        fi
        print_message "info" "SSH密钥生成完成"
    else
        print_message "info" "SSH密钥已存在"
    fi
    
    # 上传公钥到服务器
    print_message "info" "上传公钥到服务器..."
    print_message "info" "请输入服务器密码..."
    
    # 使用sshpass自动输入密码（如果安装了sshpass）
    if command -v sshpass &> /dev/null; then
        print_message "info" "使用sshpass上传公钥..."
        sshpass -p "$SERVER_PASSWORD" ssh-copy-id -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP
        if [ $? -ne 0 ]; then
            print_message "error" "使用sshpass上传公钥失败"
            print_message "info" "尝试手动上传公钥..."
            ssh-copy-id -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP
        fi
    else
        print_message "info" "手动上传公钥..."
        ssh-copy-id -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP
    fi
    
    if [ $? -ne 0 ]; then
        print_message "error" "上传公钥失败"
        exit 1
    fi
    
    print_message "info" "公钥上传完成"
    
    # 测试SSH连接
    print_message "info" "测试SSH连接..."
    ssh -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP "echo 'SSH连接测试成功'"
    if [ $? -ne 0 ]; then
        print_message "error" "SSH连接测试失败"
        exit 1
    fi
    
    print_message "info" "SSH连接测试成功"
    print_message "info" "SSH密钥认证设置完成"
    
    print_title "设置完成"
    print_message "info" "现在可以运行部署脚本了: ./deploy_complete.sh"
}

# 检查配置文件
check_config_file

# 执行主函数
main
