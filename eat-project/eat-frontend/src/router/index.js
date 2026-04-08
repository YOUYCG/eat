import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue')
  },
  {
    path: '/recommend',
    name: 'Recommend',
    component: () => import('../views/Recommend.vue')
  },
  {
    path: '/personal',
    name: 'Personal',
    component: () => import('../views/Personal.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/update-log',
    name: 'UpdateLog',
    component: () => import('../views/UpdateLog.vue')
  },
  {
    path: '/contact',
    name: 'Contact',
    component: () => import('../views/Contact.vue')
  },
  {
    path: '/feedback',
    name: 'Feedback',
    component: () => import('../views/Feedback.vue')
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/Register.vue')
  },
  {
    path: '/recipe/:id',
    name: 'RecipeDetail',
    component: () => import('../views/RecipeDetail.vue')
  },
  {
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('../views/ResetPassword.vue')
  },
  {
    path: '/reset-password/:token',
    name: 'ResetPasswordWithToken',
    component: () => import('../views/ResetPassword.vue')
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../views/Search.vue')
  },
  {
    path: '/post/:id',
    name: 'PostDetail',
    component: () => import('../views/PostDetail.vue')
  },
  {
    path: '/community',
    name: 'Community',
    component: () => import('../views/Community.vue')
  },
  {
    path: '/community/create',
    name: 'CreatePost',
    component: () => import('../views/CreatePost.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/post/:id/edit',
    name: 'EditPost',
    component: () => import('../views/EditPost.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/recipes/create',
    name: 'CreateRecipe',
    component: () => import('../views/CreateRecipe.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/recipe/:id/edit',
    name: 'EditRecipe',
    component: () => import('../views/EditRecipe.vue'),
    meta: { requiresAuth: true }
  },
  // 管理员路由
  {
    path: '/admin',
    component: () => import('../components/admin/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard'
      },
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('../views/admin/Dashboard.vue')
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('../views/admin/Users.vue')
      },
      {
        path: 'posts',
        name: 'AdminPosts',
        component: () => import('../views/admin/Posts.vue')
      },
      {
        path: 'comments',
        name: 'AdminComments',
        component: () => import('../views/admin/Comments.vue')
      },
      {
        path: 'recipes',
        name: 'AdminRecipes',
        component: () => import('../views/admin/Recipes.vue')
      },
      {
        path: 'admins',
        name: 'AdminAccounts',
        component: () => import('../views/admin/Admins.vue')
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('../views/admin/Settings.vue')
      },
      {
        path: 'stats/users',
        name: 'AdminUserStats',
        component: () => import('../views/admin/UserStats.vue')
      },
      {
        path: 'stats/content',
        name: 'AdminContentStats',
        component: () => import('../views/admin/ContentStats.vue')
      },
      {
        path: 'logs',
        name: 'AdminLogs',
        component: () => import('../views/admin/AdminLogs.vue')
      }
    ]
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token');
  const tokenExpireTime = parseInt(localStorage.getItem('tokenExpireTime'));
  const userRole = localStorage.getItem('userRole');
  const now = Date.now();

  console.log('路由守卫检查 - 路径:', to.path);
  console.log('路由守卫检查 - Token:', token ? '存在' : '不存在');
  if (tokenExpireTime) {
    const remainingTime = tokenExpireTime - now;
    const remainingMinutes = Math.floor(remainingTime / (60 * 1000));
    console.log('路由守卫检查 - Token剩余有效时间:', remainingMinutes, '分钟');
  }
  console.log('路由守卫检查 - 用户角色:', userRole);

  // 检查是否需要认证
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
  // 检查是否需要管理员权限
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin);

  // 如果前往登录或注册页面且已有有效token，直接放行或重定向到首页
  if ((to.name === 'Login' || to.name === 'Register') && token) {
    // 检查token是否有效
    if (!tokenExpireTime || now < tokenExpireTime) {
      console.log('用户已登录且token有效，重定向到首页');
      next({ name: 'Home' });
      return;
    }
  }

  // 如果需要认证
  if (requiresAuth) {
    // 如果没有token或token已过期，重定向到登录页面
    if (!token || (tokenExpireTime && now >= tokenExpireTime)) {
      console.log('需要认证但token不存在或已过期，重定向到登录页面');
      next({
        name: 'Login',
        query: { redirect: to.fullPath }
      });
      return;
    }
  }

  // 如果需要管理员权限
  if (requiresAdmin) {
    // 如果没有token或token已过期，重定向到登录页面
    if (!token || (tokenExpireTime && now >= tokenExpireTime)) {
      console.log('需要管理员权限但token不存在或已过期，重定向到登录页面');
      next({
        name: 'Login',
        query: { redirect: to.fullPath }
      });
      return;
    }

    // 如果有token但不是管理员，重定向到首页
    if (userRole !== 'admin') {
      console.log('需要管理员权限但用户不是管理员，重定向到首页');
      next({ name: 'Home' });
      return;
    }
  }

  // 其他情况，允许访问
  console.log('允许访问:', to.path);
  next();
});

export default router;