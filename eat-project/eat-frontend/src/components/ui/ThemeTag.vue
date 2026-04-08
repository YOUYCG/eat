<template>
  <div 
    class="theme-tag"
    :class="{ 'active': active }"
    @click="handleClick"
  >
    <span v-if="icon" class="tag-icon">{{ icon }}</span>
    <slot></slot>
  </div>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'ThemeTag',
  props: {
    active: {
      type: Boolean,
      default: false
    },
    icon: {
      type: String,
      default: ''
    }
  },
  emits: ['click'],
  setup(props, { emit }) {
    const handleClick = () => {
      emit('click');
    };

    return {
      handleClick
    };
  }
});
</script>

<style scoped>
.theme-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-right: 8px;
  margin-bottom: 12px;
  padding: 8px 16px;
  border-radius: 50px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: var(--el-bg-color);
  color: var(--el-text-color-primary);
  border: 1px solid var(--el-border-color);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.theme-tag:hover {
  transform: translateY(-2px);
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}

.theme-tag.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.2);
}

.tag-icon {
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 深色模式适配 */
:root.dark .theme-tag,
html.dark .theme-tag {
  background-color: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.85);
}

:root.dark .theme-tag:hover,
html.dark .theme-tag:hover {
  background-color: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.95);
}

:root.dark .theme-tag.active,
html.dark .theme-tag.active {
  background-color: #ff6b6b;
  color: white;
  border-color: #ff6b6b;
}
</style> 