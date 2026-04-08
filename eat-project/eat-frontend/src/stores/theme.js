import { defineStore } from 'pinia';

export const useThemeStore = defineStore('theme', {
  state: () => ({
    // 默认使用系统主题
    theme: localStorage.getItem('theme') || 'system',
    // 系统主题偏好
    systemTheme: 'light'
  }),
  
  getters: {
    // 当前实际使用的主题
    currentTheme: (state) => {
      if (state.theme === 'system') {
        return state.systemTheme;
      }
      return state.theme;
    },
    
    // 是否为深色模式
    isDarkMode: (state) => {
      return state.theme === 'dark' || (state.theme === 'system' && state.systemTheme === 'dark');
    }
  },
  
  actions: {
    // 初始化主题
    initTheme() {
      // 检测系统主题偏好
      this.detectSystemTheme();
      
      // 监听系统主题变化
      this.listenForSystemThemeChanges();
      
      // 应用当前主题
      this.applyTheme();
    },
    
    // 设置主题
    setTheme(theme) {
      this.theme = theme;
      localStorage.setItem('theme', theme);
      this.applyTheme();
    },
    
    // 切换主题
    toggleTheme() {
      const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
      this.setTheme(newTheme);
    },
    
    // 检测系统主题偏好
    detectSystemTheme() {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        this.systemTheme = 'dark';
      } else {
        this.systemTheme = 'light';
      }
    },
    
    // 监听系统主题变化
    listenForSystemThemeChanges() {
      if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
          this.systemTheme = e.matches ? 'dark' : 'light';
          
          // 如果当前使用系统主题，则应用新的系统主题
          if (this.theme === 'system') {
            this.applyTheme();
          }
        });
      }
    },
    
    // 应用主题
    applyTheme() {
      const theme = this.currentTheme;
      
      // 设置 data-theme 属性
      document.documentElement.setAttribute('data-theme', theme);
      
      // 设置 meta theme-color
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute(
          'content',
          theme === 'dark' ? '#1a1a1a' : '#ffffff'
        );
      }
    }
  }
});