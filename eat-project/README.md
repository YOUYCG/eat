# 吃啥好呢

一个基于Vue.js和Express.js的美食推荐网站，帮助用户根据个人偏好找到合适的食谱。

## 功能特点

- 个性化美食推荐
- 用户可以设置饮食偏好、口味偏好、烹饪难度和时间
- 食谱筛选和搜索
- 用户注册和登录
- 食谱收藏和评价
- 响应式设计，适配各种设备

## 技术栈

### 前端
- Vue.js 3
- Vue Router
- Pinia (状态管理)
- Element Plus (UI组件库)
- Axios (HTTP客户端)

### 后端
- Express.js
- MongoDB Atlas (云数据库)
- Mongoose (ODM)
- JWT (身份验证)
- Bcrypt (密码加密)

## 项目结构

```
eat-project/
├── frontend/          # Vue.js前端项目
├── backend/           # Express.js后端项目
│   ├── config/        # 配置文件
│   ├── controllers/   # 控制器
│   ├── middleware/    # 中间件
│   ├── models/        # 数据模型
│   ├── routes/        # 路由
│   └── seeds/         # 数据种子
└── README.md          # 项目说明
```

## 安装和运行

### 前提条件
- Node.js (v14+)
- npm (v6+)
- MongoDB Atlas账号 (或本地MongoDB)

### 后端设置
1. 进入后端目录
   ```
   cd eat-backend
   ```

2. 安装依赖
   ```
   npm install
   ```

3. 创建.env文件并配置环境变量
   ```
   PORT=5000
   MONGODB_URI=你的MongoDB连接字符串
   JWT_SECRET=你的JWT密钥
   ```

4. 导入初始数据
   ```
   npm run seed
   ```

5. 启动后端服务器
   ```
   npm run dev
   ```

### 前端设置
1. 进入前端目录
   ```
   cd eat-frontend
   ```

2. 安装依赖
   ```
   npm install
   ```

3. 启动开发服务器
   ```
   npm run serve
   ```

4. 在浏览器中访问
   ```
   http://localhost:8080
   ```

## 数据初始化

项目包含一个数据种子脚本，可以自动导入初始食谱数据。初始数据包括6个不同类别的食谱，覆盖了素菜、荤菜、水产、主食和甜品等主要分类。

如果需要清空数据库并重新导入数据，可以运行：
```
npm run seed:clear
```

## 后续改进计划

- 添加更多食谱数据
- 实现图片上传功能
- 添加用户创建食谱功能
- 优化推荐算法
- 添加社交分享功能
- 实现PWA支持

## 许可证

MIT