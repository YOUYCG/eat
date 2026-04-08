const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  updateUserPreferences,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  uploadAvatar,
  forgotPassword,
  resetPassword,
  addPostToFavorites,
  removePostFromFavorites,
  getPostFavorites,
  checkPostFavorite,
  resetUserStatus,
  unlockAccount
} = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { upload } = require('../middleware/uploadMiddleware');

// 公开路由
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);
router.post('/reset-status', resetUserStatus);
router.post('/unlock-account', unlockAccount);

// 需要认证的路由
router.get('/profile', authenticate, getUserProfile);
router.put('/profile', authenticate, updateUserProfile);
router.put('/preferences', authenticate, updateUserPreferences);
router.post('/favorites/:recipeId', authenticate, addToFavorites);
router.delete('/favorites/:recipeId', authenticate, removeFromFavorites);
router.get('/favorites', authenticate, getFavorites);
router.post('/avatar', authenticate, upload.single('avatar'), uploadAvatar);

// 帖子收藏路由
router.post('/post-favorites/:postId', authenticate, addPostToFavorites);
router.delete('/post-favorites/:postId', authenticate, removePostFromFavorites);
router.get('/post-favorites', authenticate, getPostFavorites);
router.get('/post-favorites/:postId/check', authenticate, checkPostFavorite);

module.exports = router;