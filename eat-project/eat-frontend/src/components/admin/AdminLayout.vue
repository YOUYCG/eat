<template>
  <div class="admin-layout">
    <el-container>
      <!-- 侧边栏 -->
      <el-aside width="250px" class="admin-sidebar">
        <div class="sidebar-header">
          <router-link to="/" class="logo-link">
            <div class="logo-icon">
              <span class="logo-text">吃</span>
            </div>
            <h2>吃啥好呢 - 管理后台</h2>
          </router-link>
        </div>

        <el-menu
          :default-active="activeMenu"
          class="sidebar-menu"
          :router="true"
          :collapse="isCollapse"
        >
          <el-menu-item index="/admin/dashboard">
            <el-icon><DataLine /></el-icon>
            <span>仪表盘</span>
          </el-menu-item>

          <el-sub-menu index="user-management">
            <template #title>
              <el-icon><User /></el-icon>
              <span>用户管理</span>
            </template>
            <el-menu-item index="/admin/users">
              <el-icon><List /></el-icon>
              <span>用户列表</span>
            </el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="content-management">
            <template #title>
              <el-icon><Document /></el-icon>
              <span>内容管理</span>
            </template>
            <el-menu-item index="/admin/posts">
              <el-icon><ChatDotRound /></el-icon>
              <span>帖子管理</span>
            </el-menu-item>
            <el-menu-item index="/admin/comments">
              <el-icon><ChatLineRound /></el-icon>
              <span>评论管理</span>
            </el-menu-item>
            <el-menu-item index="/admin/recipes">
              <el-icon><Bowl /></el-icon>
              <span>食谱管理</span>
            </el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="system-settings">
            <template #title>
              <el-icon><Setting /></el-icon>
              <span>系统设置</span>
            </template>
            <el-menu-item index="/admin/admins">
              <el-icon><UserFilled /></el-icon>
              <span>管理员账号</span>
            </el-menu-item>
            <el-menu-item index="/admin/settings">
              <el-icon><Tools /></el-icon>
              <span>网站设置</span>
            </el-menu-item>
            <el-menu-item index="/admin/logs">
              <el-icon><Document /></el-icon>
              <span>操作日志</span>
            </el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="statistics">
            <template #title>
              <el-icon><PieChart /></el-icon>
              <span>数据统计</span>
            </template>
            <el-menu-item index="/admin/stats/users">
              <el-icon><Avatar /></el-icon>
              <span>用户统计</span>
            </el-menu-item>
            <el-menu-item index="/admin/stats/content">
              <el-icon><Histogram /></el-icon>
              <span>内容统计</span>
            </el-menu-item>
          </el-sub-menu>
        </el-menu>

        <div class="sidebar-footer">
          <el-button
            type="text"
            class="collapse-btn"
            @click="toggleCollapse"
          >
            <el-icon>
              <component :is="isCollapse ? 'Expand' : 'Fold'" />
            </el-icon>
          </el-button>
        </div>
      </el-aside>

      <!-- 主内容区 -->
      <el-container>
        <el-header class="admin-header">
          <div class="header-left">
            <el-breadcrumb separator="/">
              <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">首页</el-breadcrumb-item>
              <el-breadcrumb-item v-for="(item, index) in breadcrumbs" :key="index">
                {{ item }}
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>

          <div class="header-right">
            <el-dropdown trigger="click" @command="handleCommand">
              <span class="user-dropdown">
                <div class="user-avatar">
                  {{ username.charAt(0) }}
                </div>
                <span class="username">{{ username }}</span>
                <el-icon><arrow-down /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="backToSite">
                    <el-icon><Back /></el-icon>
                    返回网站
                  </el-dropdown-item>
                  <el-dropdown-item command="logout">
                    <el-icon><SwitchButton /></el-icon>
                    退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </el-header>

        <el-main class="admin-main">
          <router-view />
        </el-main>

        <el-footer class="admin-footer">
          <p>© {{ currentYear }} 吃啥好呢 管理后台. 保留所有权利.</p>
        </el-footer>
      </el-container>
    </el-container>
  </div>
</template>

<script>
import { defineComponent, ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../../stores/user';
import { ElMessage } from 'element-plus';
import {
  DataLine, User, List, Document, ChatDotRound, ChatLineRound,
  Bowl, Setting, UserFilled, Tools, PieChart, Avatar, Histogram,
  Expand, Fold, ArrowDown, Back, SwitchButton
} from '@element-plus/icons-vue';

export default defineComponent({
  name: 'AdminLayout',
  components: {
    DataLine, User, List, Document, ChatDotRound, ChatLineRound,
    Bowl, Setting, UserFilled, Tools, PieChart, Avatar, Histogram,
    Expand, Fold, ArrowDown, Back, SwitchButton
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const userStore = useUserStore();

    const isCollapse = ref(false);
    const breadcrumbs = ref([]);

    // 检查用户是否有管理员权限
    const checkAdminPermission = async () => {
      console.log('检查管理员权限，当前用户信息:', userStore.user);

      try {
      // 如果没有用户信息，尝试获取
      if (!userStore.user && userStore.token) {
        console.log('没有用户信息但有token，尝试获取用户信息');
        try {
          await userStore.fetchUserProfile({ silent: true });
          console.log('成功获取用户信息:', userStore.user);
        } catch (error) {
          console.error('获取用户信息失败:', error);
          ElMessage.error('获取用户信息失败，请重新登录');
          userStore.logout();
          router.push('/login');
          return;
        }
      }

      // 再次检查用户信息和角色
      if (!userStore.user) {
        console.log('用户未登录，重定向到登录页面');
        ElMessage.error('请先登录');
        router.push('/login');
        return;
      }

      if (userStore.user.role !== 'admin') {
        console.log('用户不是管理员，角色:', userStore.user.role);
        ElMessage.error('您没有管理员权限，无法访问管理后台');
        router.push('/');
        return;
      }

      console.log('管理员权限检查通过，用户:', userStore.user.username);
      } catch (error) {
        console.error('检查管理员权限时发生错误:', error);
        ElMessage.error('验证权限时出错，请重新登录');
        userStore.logout();
        router.push('/login');
      }
    };

    // 在组件挂载时检查权限
    onMounted(async () => {
      await checkAdminPermission();
    });

    // 监听用户信息变化
    watch(() => userStore.user, async (newUser, oldUser) => {
      try {
        if (newUser === undefined || newUser === null) {
          console.log('用户信息为空，重定向到登录页面');
          router.push('/login');
          return;
        }

      console.log('用户信息变化，重新检查权限', {
        newUser: newUser ? { id: newUser._id, role: newUser.role } : null,
        oldUser: oldUser ? { id: oldUser._id, role: oldUser.role } : null
      });
      await checkAdminPermission();
      } catch (error) {
        console.error('监听用户信息变化时出错:', error);
      }
    });

    // 计算当前年份
    const currentYear = computed(() => new Date().getFullYear());

    // 计算当前活动菜单
    const activeMenu = computed(() => route.path);

    // 获取用户名
    const username = computed(() => userStore.user?.username || '管理员');

    // 切换侧边栏折叠状态
    const toggleCollapse = () => {
      isCollapse.value = !isCollapse.value;
    };

    // 处理下拉菜单命令
    const handleCommand = (command) => {
      if (command === 'logout') {
        userStore.logout();
        router.push('/login');
        ElMessage.success('已成功退出登录');
      } else if (command === 'backToSite') {
        router.push('/');
      }
    };

    // 监听路由变化，更新面包屑
    watch(
      () => route.path,
      (path) => {
        const pathSegments = path.split('/').filter(Boolean);
        breadcrumbs.value = [];

        if (pathSegments.length > 1) {
          for (let i = 1; i < pathSegments.length; i++) {
            let segment = pathSegments[i];

            // 转换为更友好的显示名称
            switch (segment) {
              case 'dashboard':
                segment = '仪表盘';
                break;
              case 'users':
                segment = '用户列表';
                break;
              case 'posts':
                segment = '帖子管理';
                break;
              case 'comments':
                segment = '评论管理';
                break;
              case 'recipes':
                segment = '食谱管理';
                break;
              case 'admins':
                segment = '管理员账号';
                break;
              case 'settings':
                segment = '网站设置';
                break;
              case 'logs':
                segment = '操作日志';
                break;
              case 'stats':
                segment = '数据统计';
                break;
              default:
                // 如果是ID，不添加到面包屑
                if (segment.match(/^[0-9a-fA-F]{24}$/)) {
                  continue;
                }
                // 首字母大写
                segment = segment.charAt(0).toUpperCase() + segment.slice(1);
            }

            breadcrumbs.value.push(segment);
          }
        }
      },
      { immediate: true }
    );

    return {
      isCollapse,
      activeMenu,
      breadcrumbs,
      username,
      currentYear,
      toggleCollapse,
      handleCommand
    };
  }
});
</script>

<style scoped>
.admin-layout {
  height: 100vh;
  display: flex;
}

.admin-sidebar {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  transition: width 0.3s;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid var(--color-border);
}

.logo-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: var(--color-text-primary);
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
}

.logo-text {
  color: white;
  font-weight: bold;
  font-size: 18px;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
}

.sidebar-footer {
  padding: 10px;
  border-top: 1px solid var(--color-border);
  display: flex;
  justify-content: center;
}

.admin-header {
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.user-dropdown {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
}

.username {
  margin-right: 5px;
}

.admin-main {
  background-color: var(--color-bg-soft);
  padding: 20px;
  overflow-y: auto;
}

.admin-footer {
  background-color: var(--color-bg-primary);
  color: var(--color-text-secondary);
  text-align: center;
  padding: 15px 0;
  font-size: 14px;
}
</style>
