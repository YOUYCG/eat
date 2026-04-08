const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const loginController = require('../controllers/loginController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// 公开路由
// 统一使用loginController处理所有登录请求
router.post('/login', loginController.login);
// 保留兼容性路径，也使用loginController处理
router.post('/users/login', loginController.login);

router.post('/register', userController.registerUser);
router.post('/forgot-password', userController.forgotPassword);
router.put('/reset-password/:token', userController.resetPassword);
router.post('/reset-status', userController.resetUserStatus);
router.post('/unlock-account', userController.unlockAccount);

// 受保护路由
router.get('/profile', protect, userController.getUserProfile);
router.put('/profile', protect, userController.updateUserProfile);
router.put('/preferences', protect, userController.updateUserPreferences);
router.post('/avatar', protect, upload.single('avatar'), userController.uploadAvatar);

// 收藏相关路由
router.post('/favorites/:recipeId', protect, userController.addToFavorites);
router.delete('/favorites/:recipeId', protect, userController.removeFromFavorites);
router.get('/favorites', protect, userController.getFavorites);

// 帖子收藏相关路由
router.post('/post-favorites/:postId', protect, userController.addPostToFavorites);
router.delete('/post-favorites/:postId', protect, userController.removePostFromFavorites);
router.get('/post-favorites', protect, userController.getPostFavorites);
router.get('/post-favorites/:postId/check', protect, userController.checkPostFavorite);

module.exports = router;