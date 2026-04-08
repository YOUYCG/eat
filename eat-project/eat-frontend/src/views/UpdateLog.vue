<template>
  <div class="update-log-page">
    <h1 class="page-title">更新日志</h1>

    <div class="log-container">
      <div class="log-entry">
        <div class="log-header">
          <h2>v1.2.0</h2>
          <span class="log-date">2025-05-20</span>
        </div>
        <div class="log-content">
          <h3>🚀 新功能</h3>
          <ul>
            <li>添加管理员后台系统，包含用户管理、内容管理、系统设置和数据统计功能</li>
            <li>实现帖子收藏功能，用户可在个人中心查看收藏的帖子</li>
            <li>新增忘记密码功能，方便用户重置密码</li>
            <li>实现全站深色模式，提供更舒适的夜间浏览体验</li>
            <li>在收藏帖子右侧添加管理删除收藏的按钮，方便用户管理收藏内容</li>
            <li>取消帖子图片大小限制，支持上传更高质量的图片</li>
            <li>实现饮食偏好实时更新显示，无需刷新页面即可看到变化</li>
          </ul>

          <h3>🎨 界面优化</h3>
          <ul>
            <li>优化社区页面UI和交互设计，支持视频上传和预览</li>
            <li>改进搜索页面，添加更多美观的图标和优化筛选功能</li>
            <li>统一社区帖子详情页中按钮的样式，提升UI一致性</li>
            <li>优化移动端适配，提升小屏幕设备的用户体验</li>
            <li>改进字体显示效果，提高清晰度和可读性</li>
            <li>在UI中使用emoji表情符号替代图标库，增强视觉表现力</li>
            <li>在界面中使用应用图标替代文本图标，提升品牌一致性</li>
            <li>在UI中显示用户名而非用户ID，增强用户体验</li>
            <li>扩大搜索页面排序区域宽度，优化排序下拉菜单布局</li>
            <li>改进帖子详情页，使用B站风格的视频播放器，提升视频观看体验</li>
          </ul>

          <h3>🛠️ 问题修复</h3>
          <ul>
            <li>修复食谱评价功能无法正常使用的问题</li>
            <li>解决管理员仪表盘数据图表初始化失败的问题</li>
            <li>修复烹饪步骤显示乱码的问题</li>
            <li>解决用户账号被意外禁用的问题</li>
            <li>修复登录验证问题，确保账号密码正确时能成功登录</li>
            <li>解决社区图片加载和收藏功能的问题</li>
            <li>修复个人中心收藏帖子页面的显示问题</li>
            <li>解决首次访问个人中心自动跳转至注册页面的问题</li>
            <li>修复个人中心初始化失败和点击空白区域的问题</li>
            <li>解决收藏食谱图片加载失败问题，自动使用默认图片</li>
          </ul>

          <h3>💾 技术改进</h3>
          <ul>
            <li>使用MongoDB Atlas云数据库存储食谱数据，提高数据可靠性</li>
            <li>优化数据库结构，改进食谱数据存储方式</li>
            <li>为视频帖子自动截取第一帧作为封面图，提升浏览体验</li>
          </ul>

          <h3>🔒 安全改进</h3>
          <ul>
            <li>优化账号安全策略，调整密码错误尝试次数限制</li>
            <li>移除系统默认密码，提高账号安全性</li>
          </ul>
        </div>
      </div>

      <div class="log-entry">
        <div class="log-header">
          <h2>v1.1.0</h2>
          <span class="log-date">2025-05-15</span>
        </div>
        <div class="log-content">
          <h3>✨ 新功能</h3>
          <ul>
            <li>推出社区互动功能，用户可以发布、评论和点赞帖子</li>
            <li>新增食谱创建与分享功能，用户可以上传自己的食谱</li>
            <li>添加食谱评分系统，用户可以为喜欢的食谱打分</li>
            <li>实现个性化推荐算法优化，提供更精准的美食推荐</li>
            <li>添加社区视频功能，支持视频上传、预览和播放</li>
            <li>实现帖子点赞和收藏功能，使用👍和❤️表情符号作为图标</li>
          </ul>

          <h3>🔄 功能改进</h3>
          <ul>
            <li>优化图片加载速度和质量</li>
            <li>改进移动端适配，提升响应式体验</li>
            <li>增强输入验证，提高表单提交成功率</li>
            <li>优化饮食偏好设置，支持实时更新显示</li>
            <li>改进导航栏和自定义面板UI，提升用户体验</li>
            <li>优化个人中心的UI和交互设计，使其更具吸引力</li>
            <li>改进所有页面的UI和交互动画，提升视觉效果</li>
          </ul>

          <h3>🧰 技术升级</h3>
          <ul>
            <li>集成MongoDB Atlas云数据库，优化数据存储和访问</li>
            <li>完善食谱数据结构，支持更丰富的内容展示</li>
            <li>优化前端组件结构，提高代码复用性和维护性</li>
          </ul>
        </div>
      </div>

      <div class="log-entry">
        <div class="log-header">
          <h2>v1.0.0</h2>
          <span class="log-date">2025-05-08</span>
        </div>
        <div class="log-content">
          <h3>🎉 首次发布</h3>
          <ul>
            <li>基础功能上线，提供完整的美食推荐和食谱浏览体验</li>
            <li>用户可以注册和登录，支持邮箱验证和密码找回</li>
            <li>支持个性化美食推荐，基于用户口味偏好智能匹配食谱</li>
            <li>用户可以设置饮食偏好，包括口味、食材和烹饪方式等</li>
            <li>支持按分类、口味、难度和烹饪时间筛选食谱</li>
            <li>详细的食谱页面，包含食材清单、步骤说明和烹饪技巧</li>
            <li>响应式设计，支持在手机、平板和电脑上流畅使用</li>
            <li>食谱收藏功能，方便用户保存喜欢的美食</li>
            <li>搜索功能，支持按食谱名称和食材搜索</li>
            <li>用户个人中心，管理个人信息和偏好设置</li>
          </ul>

          <h3>🎨 界面设计</h3>
          <ul>
            <li>简洁现代的用户界面，注重用户体验</li>
            <li>精美的食谱图片展示，激发烹饪兴趣</li>
            <li>直观的导航系统，便于用户快速找到所需内容</li>
            <li>统一的色彩方案和设计语言，提供一致的视觉体验</li>
          </ul>
        </div>
      </div>

      <div class="log-entry">
        <div class="log-header">
          <h2>v0.9.0</h2>
          <span class="log-date">2025-05-01</span>
        </div>
        <div class="log-content">
          <h3>🚀 Beta测试版</h3>
          <ul>
            <li>完成主要功能开发，实现核心用户流程</li>
            <li>进行内部测试，收集用户反馈和使用数据</li>
            <li>修复已知问题，提高系统稳定性</li>
            <li>优化用户界面，改进视觉设计和交互体验</li>
            <li>完善食谱数据库，增加更多种类的美食食谱</li>
            <li>优化推荐算法，提高推荐准确度</li>
            <li>改进搜索功能，支持更复杂的搜索条件</li>
            <li>增强移动端适配，优化小屏幕设备体验</li>
          </ul>

          <h3>🔧 技术优化</h3>
          <ul>
            <li>优化前端性能，提高页面加载速度</li>
            <li>改进后端架构，增强系统可扩展性</li>
            <li>完善数据库索引，提高查询效率</li>
            <li>增强安全措施，保护用户数据安全</li>
          </ul>
        </div>
      </div>

      <div class="log-entry">
        <div class="log-header">
          <h2>v0.5.0</h2>
          <span class="log-date">2025-04-15</span>
        </div>
        <div class="log-content">
          <h3>🔧 Alpha测试版</h3>
          <ul>
            <li>开始开发核心功能，构建基础框架</li>
            <li>设计用户界面，确定整体视觉风格</li>
            <li>建立数据库结构，设计食谱数据模型</li>
            <li>实现基础推荐算法，初步测试个性化推荐</li>
            <li>搭建前端基础架构，使用Vue.js框架</li>
            <li>构建后端API系统，使用Node.js和Express</li>
            <li>创建用户认证系统，实现基本的注册和登录</li>
            <li>开发食谱浏览功能，支持基本的筛选</li>
          </ul>

          <h3>🏗️ 项目基础</h3>
          <ul>
            <li>确定项目技术栈和架构设计</li>
            <li>建立开发环境和工作流程</li>
            <li>设计数据库架构和API接口规范</li>
            <li>制定UI/UX设计规范和组件库</li>
            <li>收集初始食谱数据，建立基础数据集</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'UpdateLogPage'
});
</script>

<style scoped>
.update-log-page {
  padding: 20px;
}

.page-title {
  font-size: 28px;
  color: var(--el-text-color-primary);
  margin-bottom: 24px;
  text-align: center;
}

.log-container {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.log-entry {
  background-color: var(--color-background-soft);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.log-header {
  background-color: var(--el-fill-color-light);
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.log-header h2 {
  font-size: 20px;
  color: var(--el-text-color-primary);
  margin: 0;
}

.log-date {
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.log-content {
  padding: 20px;
}

.log-content h3 {
  font-size: 18px;
  color: #ff6b6b;
  margin: 0 0 16px;
}

.log-content ul {
  margin: 0;
  padding-left: 20px;
}

.log-content li {
  margin-bottom: 8px;
  color: var(--el-text-color-regular);
}

@media (max-width: 768px) {
  .log-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>