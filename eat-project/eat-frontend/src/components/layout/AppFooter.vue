<template>
  <footer class="app-footer">
    <div class="footer-container">
      <div class="footer-content">
        <div class="footer-section">
          <div class="footer-logo">
            <div class="logo-icon">
              <span class="logo-text">吃</span>
            </div>
            <div class="logo-content">
              <h2>吃啥好呢</h2>
              <p class="slogan">让灵感喂饱你</p>
            </div>
          </div>
          <p class="footer-description">
            个性化美食推荐平台，帮助您发现适合的美食，让烹饪变得轻松愉快。
          </p>
        </div>

        <div class="footer-section">
          <h3>快速链接</h3>
          <ul class="footer-links">
            <li><router-link to="/">首页</router-link></li>
            <li><router-link to="/recommend">美食推荐</router-link></li>
            <li><router-link to="/personal">个人中心</router-link></li>
            <li><router-link to="/update-log">更新日志</router-link></li>
          </ul>
        </div>

        <div class="footer-section">
          <h3>联系我们</h3>
          <ul class="footer-links">
            <li><router-link to="/contact">联系方式</router-link></li>
            <li><router-link to="/feedback">产品反馈</router-link></li>
            <li><a href="mailto:youycg.outlook.com">youycg.outlook.com</a></li>
          </ul>
        </div>

        <div class="footer-section">
          <h3>关注我们</h3>
          <div class="social-links">
            <a href="#" class="social-link" title="微信">
              <svg class="social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M8.69,11.52c-0.59,0-1.21,0.39-1.21,1.05c0,0.59,0.59,1.05,1.21,1.05c0.92,0,1.51-0.46,1.51-1.05
                C10.2,11.91,9.61,11.52,8.69,11.52z M12.58,15.28c-0.59,0-1.05,0.39-1.05,0.98c0,0.66,0.46,0.98,1.05,0.98
                c0.79,0,1.31-0.33,1.31-0.98C13.89,15.67,13.37,15.28,12.58,15.28z M14.95,11.52c-0.59,0-1.18,0.39-1.18,1.05
                c0,0.59,0.59,1.05,1.18,1.05c0.92,0,1.51-0.46,1.51-1.05C16.46,11.91,15.87,11.52,14.95,11.52z M18.84,15.28
                c-0.59,0-1.05,0.39-1.05,0.98c0,0.66,0.46,0.98,1.05,0.98c0.79,0,1.31-0.33,1.31-0.98C20.15,15.67,19.63,15.28,18.84,15.28z
                 M19.83,9.42c0.13,0,0.26,0,0.39,0.01c-0.79-3.67-4.66-6.38-9.09-6.38C5.96,3.05,1.7,6.7,1.7,11.22c0,2.62,1.44,4.77,3.85,6.44
                l-0.96,2.89l3.35-1.7c1.21,0.23,2.16,0.46,3.35,0.46c0.3,0,0.59-0.01,0.89-0.04c-0.2-0.66-0.3-1.34-0.3-2.06
                C11.88,12.9,15.48,9.42,19.83,9.42L19.83,9.42z M24,16.26c0-3.81-3.81-6.9-8.08-6.9c-4.53,0-8.08,3.09-8.08,6.9
                c0,3.81,3.55,6.9,8.08,6.9c0.95,0,1.9-0.23,2.85-0.46l2.62,1.44l-0.72-2.36C22.56,20.39,24,18.48,24,16.26L24,16.26z"/>
              </svg>
            </a>
            <a href="#" class="social-link" title="微博">
              <svg class="social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M10.098 20c-3.308 0-6-2.692-6-6s2.692-6 6-6 6 2.692 6 6-2.692 6-6 6zm.32-9.37c-1.449-.241-2.731.962-2.731 2.402 0 1.382 1.18 2.503 2.64 2.503 1.449.241 2.731-.962 2.731-2.402 0-1.382-1.18-2.503-2.64-2.503zm1.1 3.39c-.24.402-.782.573-1.21.389-.422-.18-.573-.652-.331-1.054.24-.402.782-.573 1.21-.389.422.18.573.652.331 1.054zm-.812-1.028c-.301 0-.541.24-.541.54 0 .3.24.54.541.54.301 0 .541-.24.541-.54 0-.3-.24-.54-.541-.54zM20.5 14c0-1.5-1.5-2.5-3-2.5V10c0-2-2.5-4-5-4V4.5C12.5 3.12 11.38 2 10 2H4c-.55 0-1 .45-1 1s.45 1 1 1h6c.28 0 .5.22.5.5v2.02c-2.92.41-5.22 2.53-5.45 5.48H4c-.55 0-1 .45-1 1s.45 1 1 1h1.06c.59 3.43 3.59 6 7.19 6 4.01 0 7.25-3.25 7.25-7.25V11.5c.28 0 .5.22.5.5v2c0 .55.45 1 1 1s1-.45 1-1v-1z"/>
              </svg>
            </a>
            <a href="#" class="social-link" title="抖音">
              <svg class="social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-5.201 1.743l-.002-.001.002.001a2.895 2.895 0 0 1 3.183-4.51v-3.5a6.329 6.329 0 0 0-5.394 10.692 6.33 6.33 0 0 0 10.857-4.424V8.687a8.182 8.182 0 0 0 4.773 1.526V6.79a4.831 4.831 0 0 1-1.003-.104z"/>
              </svg>
            </a>
            <a href="#" class="social-link" title="小红书">
              <svg class="social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M15.9,4.8h-3.8V12H8.3v3.8h3.8v3.8h3.8v-3.8h3.8V12h-3.8V4.8z M12,2.1c5.5,0,9.9,4.4,9.9,9.9s-4.4,9.9-9.9,9.9S2.1,17.5,2.1,12S6.5,2.1,12,2.1z"/>
              </svg>
            </a>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <p class="copyright">
          &copy; {{ currentYear }} 吃啥好呢. 保留所有权利.
        </p>
        <div class="footer-bottom-links">
          <router-link to="/privacy">隐私政策</router-link>
          <router-link to="/terms">使用条款</router-link>
        </div>
      </div>
    </div>
  </footer>
</template>

<script>
import { defineComponent, computed } from 'vue';

export default defineComponent({
  name: 'AppFooter',
  setup() {
    const currentYear = computed(() => new Date().getFullYear());

    return {
      currentYear
    };
  }
});
</script>

<style lang="scss" scoped>
@import '../../styles/variables.scss';
@import '../../styles/mixins.scss';

.app-footer {
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-primary);
  padding: $spacing-xl 0 $spacing-md;
  margin-top: $spacing-xxl;
  transition: var(--transition-theme);
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 $spacing-md;
}

.footer-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: $spacing-xl;
  margin-bottom: $spacing-xl;
}

.footer-section {
  h3 {
    font-size: $font-size-md;
    margin-bottom: $spacing-md;
    color: var(--color-text-primary);
    position: relative;
    padding-bottom: $spacing-xs;
    transition: var(--transition-theme);

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 40px;
      height: 2px;
      background: $primary-gradient;
    }
  }
}

.footer-logo {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-bottom: $spacing-md;
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: $primary-gradient;
  border-radius: $radius-md;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-text {
  color: white;
  font-size: 20px;
  font-weight: bold;
}

.logo-content {
  h2 {
    font-size: $font-size-lg;
    margin: 0;
    color: var(--color-text-primary);
    transition: var(--transition-theme);
  }

  .slogan {
    font-size: $font-size-xs;
    color: rgba(255, 255, 255, 0.7);
    margin: 0;
  }
}

.footer-description {
  color: var(--color-text-secondary);
  font-size: $font-size-sm;
  line-height: $line-height-loose;
  transition: var(--transition-theme);
}

.footer-links {
  list-style: none;
  padding: 0;
  margin: 0;

  li {
    margin-bottom: $spacing-sm;
  }

  a {
    color: var(--color-text-secondary);
    text-decoration: none;
    transition: color $transition-fast;
    font-size: $font-size-sm;

    &:hover {
      color: $primary-light;
    }
  }
}

.social-links {
  display: flex;
  gap: $spacing-md;
  flex-wrap: wrap;
}

.social-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: $radius-full;
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
  text-decoration: none;
  transition: all $transition-fast;

  &:hover {
    background-color: $primary-color;
    transform: translateY(-3px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  }
}

.social-icon {
  width: 20px;
  height: 20px;
  fill: currentColor;
  transition: all $transition-fast;

  .social-link:hover & {
    fill: white;
  }
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: $spacing-md;
  border-top: 1px solid var(--color-border);

  @include respond-to(md) {
    flex-direction: column;
    gap: $spacing-sm;
    text-align: center;
  }
}

.copyright {
  color: var(--color-text-tertiary);
  font-size: $font-size-xs;
  margin: 0;
  transition: var(--transition-theme);
}

.footer-bottom-links {
  display: flex;
  gap: $spacing-md;

  a {
    color: var(--color-text-tertiary);
    text-decoration: none;
    font-size: $font-size-xs;
    transition: color $transition-fast;

    &:hover {
      color: $primary-light;
    }
  }
}
</style>