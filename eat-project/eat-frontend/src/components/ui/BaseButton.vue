<template>
  <button 
    :class="[
      'base-button', 
      `type-${type}`, 
      `size-${size}`, 
      { 'is-round': round, 'is-block': block, 'is-loading': loading }
    ]"
    :disabled="disabled || loading"
    @click="handleClick"
  >
    <span v-if="loading" class="loading-spinner"></span>
    <span v-if="icon && !loading" class="button-icon">{{ icon }}</span>
    <span class="button-text" :class="{ 'has-icon': icon && !loading }">
      <slot></slot>
    </span>
  </button>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'BaseButton',
  props: {
    type: {
      type: String,
      default: 'primary',
      validator: (value) => ['primary', 'secondary', 'outline', 'text', 'success', 'warning', 'danger'].includes(value)
    },
    size: {
      type: String,
      default: 'medium',
      validator: (value) => ['small', 'medium', 'large'].includes(value)
    },
    icon: {
      type: String,
      default: ''
    },
    round: {
      type: Boolean,
      default: false
    },
    block: {
      type: Boolean,
      default: false
    },
    loading: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  emits: ['click'],
  setup(props, { emit }) {
    const handleClick = (event) => {
      if (!props.disabled && !props.loading) {
        emit('click', event);
      }
    };
    
    return {
      handleClick
    };
  }
});
</script>

<style lang="scss" scoped>
@import '../../styles/variables.scss';
@import '../../styles/animations.scss';

.base-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  border: none;
  outline: none;
  cursor: pointer;
  transition: all $transition-normal;
  position: relative;
  overflow: hidden;
  
  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
  
  // 波纹效果
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 5px;
    height: 5px;
    background: rgba(255, 255, 255, 0.5);
    opacity: 0;
    border-radius: 100%;
    transform: scale(1, 1) translate(-50%, -50%);
    transform-origin: 50% 50%;
  }
  
  &:focus:not(:active):not(:disabled)::after {
    animation: ripple 0.6s ease-out;
  }
  
  &.is-loading {
    cursor: wait;
  }
  
  &.is-block {
    display: flex;
    width: 100%;
  }
}

// 按钮尺寸
.size-small {
  padding: 6px 12px;
  font-size: $font-size-xs;
  border-radius: $radius-sm;
  
  .button-icon {
    font-size: 14px;
  }
}

.size-medium {
  padding: 8px 16px;
  font-size: $font-size-sm;
  border-radius: $radius-md;
  
  .button-icon {
    font-size: 16px;
  }
}

.size-large {
  padding: 12px 24px;
  font-size: $font-size-md;
  border-radius: $radius-md;
  
  .button-icon {
    font-size: 18px;
  }
}

// 圆角按钮
.is-round {
  border-radius: $radius-full;
}

// 按钮类型
.type-primary {
  background: $primary-gradient;
  color: white;
  box-shadow: $shadow-primary;
  
  &:hover:not(:disabled) {
    background: linear-gradient(135deg, lighten($primary-color, 3%) 0%, lighten($primary-light, 3%) 100%);
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(255, 107, 107, 0.35);
  }
  
  &:active:not(:disabled) {
    background: linear-gradient(135deg, darken($primary-color, 3%) 0%, darken($primary-light, 3%) 100%);
    transform: translateY(0);
  }
}

.type-secondary {
  background-color: $background-light;
  color: $text-primary;
  box-shadow: $shadow-sm;
  
  &:hover:not(:disabled) {
    background-color: darken($background-light, 3%);
    transform: translateY(-2px);
    box-shadow: $shadow-md;
  }
  
  &:active:not(:disabled) {
    background-color: darken($background-light, 5%);
    transform: translateY(0);
  }
}

.type-outline {
  background-color: transparent;
  color: $primary-color;
  border: 1px solid $primary-color;
  
  &:hover:not(:disabled) {
    background-color: rgba($primary-color, 0.05);
    transform: translateY(-2px);
  }
  
  &:active:not(:disabled) {
    background-color: rgba($primary-color, 0.1);
    transform: translateY(0);
  }
}

.type-text {
  background-color: transparent;
  color: $primary-color;
  padding-left: 8px;
  padding-right: 8px;
  
  &:hover:not(:disabled) {
    background-color: rgba($primary-color, 0.05);
  }
  
  &:active:not(:disabled) {
    background-color: rgba($primary-color, 0.1);
  }
}

.type-success {
  background-color: $success-color;
  color: white;
  
  &:hover:not(:disabled) {
    background-color: lighten($success-color, 5%);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba($success-color, 0.3);
  }
  
  &:active:not(:disabled) {
    background-color: darken($success-color, 5%);
    transform: translateY(0);
  }
}

.type-warning {
  background-color: $warning-color;
  color: white;
  
  &:hover:not(:disabled) {
    background-color: lighten($warning-color, 5%);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba($warning-color, 0.3);
  }
  
  &:active:not(:disabled) {
    background-color: darken($warning-color, 5%);
    transform: translateY(0);
  }
}

.type-danger {
  background-color: $error-color;
  color: white;
  
  &:hover:not(:disabled) {
    background-color: lighten($error-color, 5%);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba($error-color, 0.3);
  }
  
  &:active:not(:disabled) {
    background-color: darken($error-color, 5%);
    transform: translateY(0);
  }
}

// 图标和文本
.button-icon {
  margin-right: 6px;
}

.button-text.has-icon {
  margin-left: 4px;
}

// 加载状态
.is-loading {
  .loading-spinner {
    width: 16px;
    height: 16px;
    margin-right: 8px;
    border-color: rgba(255, 255, 255, 0.3);
    border-top-color: white;
  }
  
  &.type-outline .loading-spinner,
  &.type-text .loading-spinner {
    border-color: rgba($primary-color, 0.3);
    border-top-color: $primary-color;
  }
}
</style>