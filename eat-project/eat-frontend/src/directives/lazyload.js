/**
 * 图片懒加载指令
 * 使用方法：v-lazy="图片URL"
 */

import { API_URL } from '../config';

export default {
  beforeMount(el, binding) {
    // 获取图片URL
    let imgUrl = binding.value;

    // 处理URL
    if (imgUrl && !imgUrl.startsWith('http')) {
      // 从API_URL中获取基础URL
      const baseUrl = API_URL.replace('/api', '');

      // 确保路径格式正确
      let normalizedPath = imgUrl;
      if (normalizedPath.startsWith('/')) {
        normalizedPath = normalizedPath.substring(1);
      }

      // 拼接完整URL
      imgUrl = `${baseUrl}/${normalizedPath}`;
    }

    // 保存处理后的图片URL
    el.dataset.src = imgUrl;

    // 设置占位图
    el.setAttribute('src', 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzIDIiPjwvc3ZnPg==');

    // 添加加载中的样式
    el.classList.add('lazy-image-loading');
  },

  mounted(el) {
    // 创建IntersectionObserver实例
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        // 当元素进入视口
        if (entry.isIntersecting) {
          // 加载图片
          const img = new Image();
          img.src = el.dataset.src;

          img.onload = () => {
            el.src = el.dataset.src;
            el.classList.remove('lazy-image-loading');
            el.classList.add('lazy-image-loaded');
          };

          img.onerror = () => {
            el.classList.remove('lazy-image-loading');
            el.classList.add('lazy-image-error');
          };

          // 停止观察
          observer.unobserve(el);
        }
      });
    }, {
      rootMargin: '50px 0px', // 提前50px开始加载
      threshold: 0.01 // 只要有1%进入视口就开始加载
    });

    // 开始观察元素
    observer.observe(el);

    // 保存observer实例，以便在beforeUnmount中清理
    el._observer = observer;
  },

  updated(el, binding) {
    // 如果图片URL发生变化
    if (binding.value !== binding.oldValue) {
      // 获取图片URL
      let imgUrl = binding.value;

      // 处理URL
      if (imgUrl && !imgUrl.startsWith('http')) {
        // 从API_URL中获取基础URL
        const baseUrl = API_URL.replace('/api', '');

        // 确保路径格式正确
        let normalizedPath = imgUrl;
        if (normalizedPath.startsWith('/')) {
          normalizedPath = normalizedPath.substring(1);
        }

        // 拼接完整URL
        imgUrl = `${baseUrl}/${normalizedPath}`;
      }

      // 保存处理后的图片URL
      el.dataset.src = imgUrl;

      // 如果已经加载过，则重新加载
      if (el.classList.contains('lazy-image-loaded')) {
        el.src = imgUrl;
      }
    }
  },

  beforeUnmount(el) {
    // 清理observer
    if (el._observer) {
      el._observer.unobserve(el);
      delete el._observer;
    }
  }
};