<template>
  <div class="contact-page">
    <h1 class="page-title">联系我们</h1>
    
    <div class="contact-container">
      <div class="contact-card">
        <h2>问题反馈</h2>
        <p>请发邮件至：<a href="mailto:youycg@outlook.com">youycg@outlook.com</a></p>
      </div>
      
      <div class="contact-card">
        <h2>QQ群</h2>
        <p>请搜索群号：823405857</p>
      </div>
      
      <div class="contact-card">
        <h2>微信群</h2>
        <p>请添加：YOUYCG，备注：吃啥好呢</p>
      </div>
      
      <div class="contact-card">
        <h2>GitHub</h2>
        <p>
          <a href="https://github.com/YOUYCG" target="_blank" rel="noopener noreferrer">
            https://github.com/YOUYCG
          </a>
        </p>
      </div>
    </div>
    
    <div class="contact-message">
      <p>我们欢迎任何建议与反馈，帮助我们持续优化产品体验。</p>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'ContactPage'
});
</script>

<style scoped>
.contact-page {
  padding: 20px;
}

.page-title {
  font-size: 28px;
  color: #333;
  margin-bottom: 24px;
  text-align: center;
}

.contact-container {
  max-width: 800px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.contact-card {
  background-color: var(--color-background-soft) !important;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  padding: 24px;
  transition: transform 0.3s, box-shadow 0.3s;
}

.contact-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.contact-card h2 {
  font-size: 20px;
  color: #ff6b6b;
  margin: 0 0 16px;
}

.contact-card p {
  color: #555;
  margin: 0;
}

.contact-card a {
  color: #ff6b6b;
  text-decoration: none;
}

.contact-card a:hover {
  text-decoration: underline;
}

.contact-message {
  max-width: 800px;
  margin: 40px auto 0;
  text-align: center;
  color: #666;
  font-size: 16px;
}

@media (max-width: 768px) {
  .contact-container {
    grid-template-columns: 1fr;
  }
}
</style>