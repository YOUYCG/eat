const express = require('express');
const router = express.Router();
const { authenticate, isAdmin } = require('../middleware/auth');
const { checkDbConnection } = require('../middleware/dbCheck');

// 测试管理员认证端点
router.get('/auth-test', authenticate, isAdmin, (req, res) => {
  console.log('管理员认证测试端点被访问');
  console.log('认证用户:', req.user);
  res.json({
    message: '管理员认证成功',
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// 导入管理员控制器
const adminController = require('../controllers/adminController');

// 用户管理路由
router.get('/users', authenticate, isAdmin, adminController.getAllUsers);
router.get('/users/:id', authenticate, isAdmin, adminController.getUserById);
router.put('/users/:id', authenticate, isAdmin, adminController.updateUser);
router.put('/users/:id/status', authenticate, isAdmin, adminController.updateUserStatus);
router.put('/users/:id/role', authenticate, isAdmin, adminController.updateUserRole);
router.put('/users/:id/reset-password', authenticate, isAdmin, adminController.resetUserPassword);
// 批量用户操作
router.post('/users/batch-status', authenticate, isAdmin, adminController.batchUpdateUserStatus);
router.post('/users/batch-role', authenticate, isAdmin, adminController.batchUpdateUserRole);

// 内容管理路由
router.get('/posts', authenticate, isAdmin, adminController.getAllPosts);
router.get('/posts/categories', authenticate, isAdmin, adminController.getPostCategories);
router.get('/posts/:id', authenticate, isAdmin, adminController.getPostById);
router.put('/posts/:id', authenticate, isAdmin, adminController.updatePost);
router.delete('/posts/:id', authenticate, isAdmin, adminController.deletePost);
// 批量帖子操作
router.post('/posts/batch-delete', authenticate, isAdmin, adminController.batchDeletePosts);

router.get('/comments', authenticate, isAdmin, adminController.getAllComments);
router.get('/comments/test/:id', authenticate, isAdmin, adminController.testCommentId);
router.delete('/comments/:id', authenticate, isAdmin, adminController.deleteComment);
// 批量评论操作
router.post('/comments/batch-delete', authenticate, isAdmin, adminController.batchDeleteComments);

// 食谱管理路由
router.get('/recipes', authenticate, isAdmin, adminController.getAllRecipes);
router.get('/recipes/:id', authenticate, isAdmin, adminController.getRecipeById);
router.put('/recipes/:id', authenticate, isAdmin, adminController.updateRecipe);
router.delete('/recipes/:id', authenticate, isAdmin, adminController.deleteRecipe);
// 批量食谱操作
router.post('/recipes/batch-delete', authenticate, isAdmin, adminController.batchDeleteRecipes);

// 管理员账号管理路由
router.get('/admins', authenticate, isAdmin, adminController.getAllAdmins);
router.post('/admins', authenticate, isAdmin, adminController.addAdmin);
router.post('/admins/create', authenticate, isAdmin, adminController.createAdmin);
router.put('/admins/:id', authenticate, isAdmin, adminController.updateAdmin);
router.delete('/admins/:id', authenticate, isAdmin, adminController.removeAdmin);

// 管理员日志路由
router.get('/logs', authenticate, isAdmin, adminController.getAdminLogs);
router.get('/logs/export', authenticate, isAdmin, adminController.exportAdminLogs);

// 设置管理路由
router.get('/settings', authenticate, isAdmin, adminController.getSettings);
router.put('/settings', authenticate, isAdmin, adminController.updateSettings);

// 系统维护路由
router.post('/backup', authenticate, isAdmin, adminController.backupDatabase);
router.post('/clear-cache', authenticate, isAdmin, adminController.clearCache);

// 数据统计路由
router.get('/stats/users', authenticate, isAdmin, checkDbConnection, adminController.getUserStats);
router.get('/stats/content', authenticate, isAdmin, checkDbConnection, adminController.getContentStats);
router.get('/stats/users/overview', authenticate, isAdmin, checkDbConnection, adminController.getUserStatsOverview);
router.get('/stats/content/overview', authenticate, isAdmin, checkDbConnection, adminController.getContentStatsOverview);
router.get('/stats/users/growth', authenticate, isAdmin, checkDbConnection, adminController.getUserGrowth);
router.get('/stats/users/activity', authenticate, isAdmin, checkDbConnection, adminController.getUserActivityData);
router.get('/stats/users/region', authenticate, isAdmin, checkDbConnection, adminController.getUserRegionData);
router.get('/stats/users/preference', authenticate, isAdmin, checkDbConnection, adminController.getUserPreferenceData);
router.get('/stats/users/export', authenticate, isAdmin, checkDbConnection, adminController.exportUserData);
router.get('/stats/recent-activity', authenticate, isAdmin, checkDbConnection, adminController.getRecentActivity);

// 内容统计详细路由
router.get('/stats/content/growth', authenticate, isAdmin, checkDbConnection, adminController.getContentGrowthData);
router.get('/stats/content/category', authenticate, isAdmin, checkDbConnection, adminController.getContentCategoryData);
router.get('/stats/content/interaction', authenticate, isAdmin, checkDbConnection, adminController.getContentInteractionData);
router.get('/stats/content/popular', authenticate, isAdmin, checkDbConnection, adminController.getPopularContentData);
router.get('/stats/content/export', authenticate, isAdmin, checkDbConnection, adminController.exportContentData);

module.exports = router;
