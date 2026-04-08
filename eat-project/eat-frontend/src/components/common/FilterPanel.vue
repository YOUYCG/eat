<template>
  <div class="filter-panel" :class="{ 'is-collapsed': isCollapsed }">
    <div class="panel-header" @click="toggleCollapse">
      <div class="panel-title">
        <span class="panel-icon" v-if="icon">{{ icon }}</span>
        <h3>{{ title }}</h3>
        <span class="selected-count" v-if="selectedCount > 0">({{ selectedCount }})</span>
      </div>
      <div class="panel-actions">
        <span class="collapse-icon">{{ isCollapsed ? '▼' : '▲' }}</span>
      </div>
    </div>
    
    <div class="panel-content" v-show="!isCollapsed">
      <slot></slot>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref } from 'vue';

export default defineComponent({
  name: 'FilterPanel',
  props: {
    title: {
      type: String,
      required: true
    },
    icon: {
      type: String,
      default: ''
    },
    selectedCount: {
      type: Number,
      default: 0
    },
    defaultCollapsed: {
      type: Boolean,
      default: false
    }
  },
  setup(props) {
    const isCollapsed = ref(props.defaultCollapsed);
    
    const toggleCollapse = () => {
      isCollapsed.value = !isCollapsed.value;
    };
    
    return {
      isCollapsed,
      toggleCollapse
    };
  }
});
</script>

<style scoped>
.filter-panel {
  background-color: var(--color-background-soft);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  transition: all 0.3s ease;
  margin-bottom: 16px;
}

.filter-panel:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  cursor: pointer;
  background: linear-gradient(to right, #f9f9f9, white);
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s ease;
}

.filter-panel.is-collapsed .panel-header {
  border-bottom: none;
}

.panel-header:hover {
  background-color: #f5f5f5;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel-icon {
  font-size: 20px;
}

.panel-title h3 {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin: 0;
}

.selected-count {
  font-size: 14px;
  color: #ff6b6b;
  font-weight: 500;
}

.panel-actions {
  display: flex;
  align-items: center;
}

.collapse-icon {
  font-size: 12px;
  color: #999;
  transition: transform 0.3s ease;
}

.filter-panel.is-collapsed .collapse-icon {
  transform: rotate(180deg);
}

.panel-content {
  padding: 16px;
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .panel-header {
    padding: 12px;
  }
  
  .panel-content {
    padding: 12px;
  }
}
</style>