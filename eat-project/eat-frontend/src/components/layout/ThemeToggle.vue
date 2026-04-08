<template>
  <div class="theme-toggle">
    <el-dropdown trigger="click" @command="handleCommand">
      <div class="theme-icon">
        <el-icon v-if="themeStore.currentTheme === 'light'"><Sunny /></el-icon>
        <el-icon v-else><Moon /></el-icon>
      </div>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="light" :class="{ active: themeStore.theme === 'light' }">
            <div class="theme-option">
              <el-icon><Sunny /></el-icon>
              <span>浅色模式</span>
            </div>
          </el-dropdown-item>
          <el-dropdown-item command="dark" :class="{ active: themeStore.theme === 'dark' }">
            <div class="theme-option">
              <el-icon><Moon /></el-icon>
              <span>深色模式</span>
            </div>
          </el-dropdown-item>
          <el-dropdown-item command="system" :class="{ active: themeStore.theme === 'system' }">
            <div class="theme-option">
              <el-icon><Monitor /></el-icon>
              <span>跟随系统</span>
            </div>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { Sunny, Moon, Monitor } from '@element-plus/icons-vue';
import { useThemeStore } from '../../stores/theme';

export default defineComponent({
  name: 'ThemeToggle',
  components: {
    Sunny,
    Moon,
    Monitor
  },
  setup() {
    const themeStore = useThemeStore();
    
    // 处理主题选择
    const handleCommand = (command) => {
      themeStore.setTheme(command);
    };
    
    return {
      themeStore,
      handleCommand
    };
  }
});
</script>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.theme-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.theme-icon:hover {
  background-color: var(--color-primary);
  color: white;
  transform: rotate(30deg);
}

.theme-icon .el-icon {
  font-size: 20px;
}

.theme-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

.theme-option .el-icon {
  font-size: 16px;
}

.el-dropdown-item.active {
  color: var(--color-primary);
  background-color: rgba(255, 107, 107, 0.1);
}

/* 深色模式适配 */
:deep(.el-dropdown-menu) {
  background-color: var(--color-card-bg);
  border-color: var(--color-border);
}

:deep(.el-dropdown-menu__item) {
  color: var(--color-text-primary);
}

:deep(.el-dropdown-menu__item:hover) {
  background-color: var(--color-bg-tertiary);
}
</style>