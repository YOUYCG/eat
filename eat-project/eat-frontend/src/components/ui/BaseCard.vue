<template>
  <div 
    class="base-card" 
    :class="[
      `shadow-${shadow}`, 
      { 
        'is-hoverable': hoverable, 
        'is-bordered': bordered,
        'is-rounded': rounded
      }
    ]"
  >
    <div v-if="$slots.header || title" class="card-header">
      <slot name="header">
        <div class="card-title">
          <span v-if="icon" class="card-icon">{{ icon }}</span>
          <h3>{{ title }}</h3>
        </div>
      </slot>
    </div>
    
    <div class="card-body" :style="bodyStyle">
      <slot></slot>
    </div>
    
    <div v-if="$slots.footer" class="card-footer">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'BaseCard',
  props: {
    title: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: ''
    },
    shadow: {
      type: String,
      default: 'always',
      validator: (value) => ['always', 'hover', 'never'].includes(value)
    },
    hoverable: {
      type: Boolean,
      default: false
    },
    bordered: {
      type: Boolean,
      default: true
    },
    rounded: {
      type: Boolean,
      default: true
    },
    bodyStyle: {
      type: Object,
      default: () => ({})
    }
  }
});
</script>

<style lang="scss" scoped>
@import '../../styles/variables.scss';

.base-card {
  background-color: var(--color-background-soft);
  transition: all $transition-normal;
  overflow: hidden;
  
  &.is-rounded {
    border-radius: $radius-lg;
  }
  
  &.is-bordered {
    border: 1px solid $border-color;
  }
  
  &.shadow-always {
    box-shadow: $shadow-md;
  }
  
  &.shadow-hover {
    box-shadow: none;
    
    &:hover {
      box-shadow: $shadow-md;
    }
  }
  
  &.shadow-never {
    box-shadow: none;
  }
  
  &.is-hoverable {
    cursor: pointer;
    
    &:hover {
      transform: translateY(-5px);
      box-shadow: $shadow-lg;
    }
  }
}

.card-header {
  padding: $spacing-md;
  border-bottom: 1px solid $border-color;
}

.card-title {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  
  h3 {
    margin: 0;
    font-size: $font-size-lg;
    font-weight: 500;
    color: $text-primary;
  }
}

.card-icon {
  font-size: 20px;
  color: $primary-color;
}

.card-body {
  padding: $spacing-md;
}

.card-footer {
  padding: $spacing-md;
  border-top: 1px solid $border-color;
  background-color: var(--color-background-soft);
}
</style>