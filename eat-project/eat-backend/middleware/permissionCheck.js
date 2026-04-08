const User = require('../models/User');

/**
 * 权限检查中间件 - 检查管理员是否有特定权限
 * @param {string|string[]} requiredPermissions - 需要的权限或权限数组
 * @returns {function} 中间件函数
 */
const hasPermission = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      console.log('权限检查: 路径=', req.originalUrl, '方法=', req.method);

      // 确保用户已认证
      if (!req.user) {
        console.log('权限检查失败: 用户未认证');
        return res.status(401).json({ message: '未认证，请先登录' });
      }

      // 确保用户是管理员
      if (req.user.role !== 'admin') {
        console.log('权限检查失败: 用户不是管理员, 用户ID=', req.user._id, '用户名=', req.user.username);
        return res.status(403).json({ message: '需要管理员权限' });
      }

      // 获取完整的用户信息，包括adminRole和permissions
      const user = await User.findById(req.user._id).select('adminRole permissions');
      
      if (!user) {
        console.log('权限检查失败: 找不到用户, 用户ID=', req.user._id);
        return res.status(404).json({ message: '用户不存在' });
      }

      // 超级管理员拥有所有权限
      if (user.adminRole === 'superadmin') {
        console.log('权限检查通过: 超级管理员拥有所有权限');
        return next();
      }

      // 根据管理员角色分配默认权限
      let userPermissions = [];
      
      if (user.adminRole === 'content_admin') {
        userPermissions = ['posts', 'recipes', 'comments'];
      } else if (user.adminRole === 'user_admin') {
        userPermissions = ['users'];
      } else if (user.adminRole === 'custom' && user.permissions && user.permissions.length > 0) {
        userPermissions = user.permissions;
      }

      // 将单个权限转换为数组
      const permissions = Array.isArray(requiredPermissions) 
        ? requiredPermissions 
        : [requiredPermissions];

      // 检查用户是否拥有所需的所有权限
      const hasAllPermissions = permissions.every(permission => 
        userPermissions.includes(permission)
      );

      if (hasAllPermissions) {
        console.log('权限检查通过: 用户拥有所需权限', permissions);
        next();
      } else {
        console.log('权限检查失败: 用户没有所需权限', permissions);
        res.status(403).json({ 
          message: '权限不足',
          requiredPermissions: permissions,
          userPermissions: userPermissions
        });
      }
    } catch (error) {
      console.error('权限检查过程中出错:', error);
      res.status(500).json({ message: '服务器错误', error: error.message });
    }
  };
};

/**
 * 检查是否是超级管理员
 */
const isSuperAdmin = async (req, res, next) => {
  try {
    console.log('超级管理员检查: 路径=', req.originalUrl, '方法=', req.method);

    // 确保用户已认证
    if (!req.user) {
      console.log('超级管理员检查失败: 用户未认证');
      return res.status(401).json({ message: '未认证，请先登录' });
    }

    // 确保用户是管理员
    if (req.user.role !== 'admin') {
      console.log('超级管理员检查失败: 用户不是管理员, 用户ID=', req.user._id, '用户名=', req.user.username);
      return res.status(403).json({ message: '需要管理员权限' });
    }

    // 获取完整的用户信息，包括adminRole
    const user = await User.findById(req.user._id).select('adminRole');
    
    if (!user) {
      console.log('超级管理员检查失败: 找不到用户, 用户ID=', req.user._id);
      return res.status(404).json({ message: '用户不存在' });
    }

    // 检查是否是超级管理员
    if (user.adminRole === 'superadmin') {
      console.log('超级管理员检查通过: 用户是超级管理员');
      next();
    } else {
      console.log('超级管理员检查失败: 用户不是超级管理员, 用户ID=', req.user._id, '用户名=', req.user.username);
      res.status(403).json({ message: '需要超级管理员权限' });
    }
  } catch (error) {
    console.error('超级管理员检查过程中出错:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  hasPermission,
  isSuperAdmin
};
