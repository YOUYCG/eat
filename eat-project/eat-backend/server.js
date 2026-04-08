// 导入路由
const userRoutes = require('./routes/userRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const searchRoutes = require('./routes/searchRoutes');
const adminRoutes = require('./routes/adminRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');
// 导入新的认证路由
const authRoutes = require('./routes/authRoutes');

// 统一使用/api前缀，确保路径一致性
const apiRouter = express.Router();

// 注册所有API路由到apiRouter
apiRouter.use('/users', userRoutes);
apiRouter.use('/recipes', recipeRoutes);
apiRouter.use('/categories', categoryRoutes);
apiRouter.use('/posts', postRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/search', searchRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/upload', uploadRoutes);
apiRouter.use('/statistics', statisticsRoutes);
// 添加认证路由 - 注意使用根路径
apiRouter.use('/', authRoutes);

// 将apiRouter挂载到/api路径
app.use('/api', apiRouter);

// 额外的兼容性路由 - 直接访问根路径的登录请求重定向到/api/login
app.post('/login', (req, res) => {
  // 重定向到/api/login
  res.redirect(307, '/api/login');
});

// 统一处理静态资源
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); 