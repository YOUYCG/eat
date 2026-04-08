const express = require('express');
const path = require('path');

// 创建Express应用
const app = express();

// 导入路由
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const danmakuRoutes = require('./routes/danmakuRoutes'); // 添加弹幕路由

// 统一API路由
const apiRouter = express.Router();

// 注册路由到apiRouter
apiRouter.use('/users', userRoutes);
apiRouter.use('/posts', postRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/danmakus', danmakuRoutes); // 添加弹幕路由

// 将apiRouter挂载到/api路径
app.use('/api', apiRouter);

// 统一处理静态资源
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

module.exports = app; 