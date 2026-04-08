# 吃啥好呢项目部署脚本

这是一个用于将"吃啥好呢"项目部署到服务器的自动化脚本。

## 文件说明

- `deploy.sh` - 原始部署脚本（不完整）
- `deploy_complete.sh` - 完整的部署脚本
- `config.sh` - 配置文件
- `config.template.sh` - 配置文件模板
- `run_deploy.bat` - 在Windows环境中启动Git Bash并执行部署脚本的批处理文件

## 使用方法

### 方法1：使用批处理文件（推荐）

1. 确保已安装Git for Windows（包含Git Bash）
2. 双击 `run_deploy.bat` 文件
3. 脚本将在Git Bash中执行，并自动添加执行权限

### 方法2：手动在Git Bash中执行

1. 打开Git Bash
2. 导航到脚本目录：
   ```bash
   cd /d/eat/eat-deploy-scripts
   ```
3. 添加执行权限：
   ```bash
   chmod +x deploy_complete.sh
   ```
4. 执行脚本：
   ```bash
   ./deploy_complete.sh
   ```

## 配置文件

部署脚本需要一个配置文件 `config.sh`，该文件包含了服务器信息、项目路径、数据库配置等。如果配置文件不存在，可以基于 `config.template.sh` 创建：

```bash
cp config.template.sh config.sh
```

然后编辑 `config.sh` 文件，根据实际情况修改配置。

## 部署步骤

脚本包含以下部署步骤：

1. 环境检查
2. 代码上传
3. 前端构建
4. 后端配置
5. 数据库配置
6. PM2配置
7. Nginx配置
8. 验证部署

可以使用 `-s` 参数指定从哪一步开始执行：

```bash
./deploy_complete.sh -s 3  # 从第3步（前端构建）开始执行
```

## 故障排除

如果脚本执行失败，可以查看日志文件 `deploy.log` 获取详细信息。

常见问题：

1. **脚本没有执行权限**：使用 `chmod +x deploy_complete.sh` 添加执行权限
2. **配置文件不存在**：确保 `config.sh` 文件存在并包含正确的配置
3. **SSH连接失败**：检查服务器IP、端口、用户名和密码是否正确
4. **命令未找到**：确保本地和服务器上安装了必要的命令（ssh、scp、tar、gzip等）

## 注意事项

- 脚本设计用于在Linux/Unix环境中运行，在Windows上需要使用Git Bash或WSL
- 脚本会在服务器上安装和配置必要的软件（Node.js、Nginx等）
- 脚本会覆盖服务器上的项目文件，请确保已备份重要数据
