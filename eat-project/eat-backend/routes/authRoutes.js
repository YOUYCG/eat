/**
 * 认证相关路由
 *
 * 专门处理登录、解锁账号等认证功能
 */

const express = require('express');
const router = express.Router();
const loginController = require('../controllers/loginController');

// 登录路由 - 单一标准路径
router.post('/login', loginController.login);

// 登录状态检查路由
router.get('/check-login', loginController.checkLoginStatus);

// 账号管理路由
router.post('/unlock-account', loginController.unlockAccount);
router.post('/reset-status', loginController.resetStatus);

module.exports = router;