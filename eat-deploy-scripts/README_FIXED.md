# 吃啥好呢项目部署脚本（修复版）

这是一个用于将"吃啥好呢"项目部署到服务器的自动化脚本的修复版本。

## 修复内容

1. **路径格式修复**：将Windows格式的路径转换为Git Bash兼容的格式
2. **解压命令优化**：将复杂的解压命令拆分为多个简单命令，增加错误检查和日志输出
3. **SSH认证改进**：添加对sshpass的支持，自动处理密码认证
4. **权限检查和修复**：添加目录权限检查和修复步骤
5. **路径验证**：在执行操作前验证所有相关路径是否存在

## 文件说明

- `deploy_complete.sh` - 完整的部署脚本（修复版）
- `config.sh` - 配置文件（已修改路径格式）
- `setup_ssh.sh` - SSH密钥认证设置脚本
- `README_FIXED.md` - 本文档

## 使用方法

### 步骤1：设置配置文件

1. 确保`config.sh`文件存在并包含正确的配置
2. 特别注意本地路径格式，应使用Git Bash兼容的格式（如`/d/eat/eat-project/eat-frontend`）

### 步骤2：设置SSH密钥认证（可选但推荐）

1. 在Git Bash中执行：
   ```bash
   chmod +x setup_ssh.sh
   ./setup_ssh.sh
   ```
2. 按照提示输入服务器密码
3. 设置完成后，后续部署将不再需要输入密码

### 步骤3：安装sshpass（可选）

如果不使用SSH密钥认证，可以安装sshpass来自动处理密码认证：

1. 在Windows上安装sshpass：
   ```bash
   # 在Git Bash中执行
   curl -L -o sshpass.exe https://github.com/darkbushido/sshpass-windows/releases/download/1.06/sshpass.exe
   mv sshpass.exe /usr/bin/
   ```

2. 确保`config.sh`中设置了`SERVER_PASSWORD`

### 步骤4：执行部署脚本

1. 在Git Bash中执行：
   ```bash
   chmod +x deploy_complete.sh
   ./deploy_complete.sh
   ```

2. 如果要从特定步骤开始执行，可以使用`-s`参数：
   ```bash
   ./deploy_complete.sh -s 3  # 从第3步（前端构建）开始执行
   ```

## 故障排除

### 前端解压错误

如果遇到前端解压错误，可以尝试以下方法：

1. **检查路径格式**：确保`config.sh`中的路径使用Git Bash兼容的格式
2. **检查目录权限**：确保服务器上的目录有正确的权限
3. **手动执行解压步骤**：
   ```bash
   # 在服务器上执行
   mkdir -p /tmp/frontend-extract
   tar -xzf /tmp/frontend.tar.gz -C /tmp/frontend-extract
   ls -la /tmp/frontend-extract  # 查看解压结果
   ```

### SSH认证问题

如果遇到SSH认证问题，可以尝试以下方法：

1. **使用SSH密钥认证**：执行`setup_ssh.sh`脚本设置SSH密钥认证
2. **使用sshpass**：安装sshpass并确保`config.sh`中设置了`SERVER_PASSWORD`
3. **手动测试SSH连接**：
   ```bash
   ssh -o StrictHostKeyChecking=no -p $SERVER_PORT $SERVER_USER@$SERVER_IP "echo 'SSH连接测试'"
   ```

## 注意事项

- 脚本设计用于在Git Bash环境中运行
- 脚本会在服务器上安装和配置必要的软件（Node.js、Nginx等）
- 脚本会覆盖服务器上的项目文件，请确保已备份重要数据
