<template>
  <div class="tag-selector">
    <div class="tag-selector-header" v-if="title">
      <div class="tag-selector-title">
        <span class="title-icon" v-if="icon">{{ icon }}</span>
        <h3>{{ title }}</h3>
      </div>
      <div class="tag-selector-actions" v-if="selectedTags.length > 0">
        <button class="clear-btn" @click="clearAll">清除全部</button>
      </div>
    </div>
    
    <div class="search-box" v-if="searchable">
      <input 
        type="text" 
        v-model="searchQuery" 
        :placeholder="searchPlaceholder" 
        class="search-input"
      />
      <span class="search-icon">🔍</span>
    </div>
    
    <div class="tags-container">
      <div 
        v-for="tag in filteredTags" 
        :key="tag.value"
        :class="['tag-item', { active: isSelected(tag.value) }]"
        @click="toggleTag(tag.value)"
      >
        <span class="tag-icon" v-if="tag.icon">{{ tag.icon }}</span>
        <span class="tag-label">{{ tag.label }}</span>
      </div>
      
      <div v-if="filteredTags.length === 0" class="no-results">
        没有找到匹配的选项
      </div>
    </div>
    
    <div class="selected-tags" v-if="selectedTags.length > 0 && showSelected">
      <div class="selected-label">已选择:</div>
      <div class="selected-tags-list">
        <div 
          v-for="tagValue in selectedTags" 
          :key="tagValue"
          class="selected-tag"
        >
          <span class="selected-tag-label">{{ getTagLabel(tagValue) }}</span>
          <span class="remove-tag" @click.stop="removeTag(tagValue)">×</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, computed, watch } from 'vue';

export default defineComponent({
  name: 'TagSelector',
  props: {
    title: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: ''
    },
    tags: {
      type: Array,
      required: true
    },
    modelValue: {
      type: Array,
      default: () => []
    },
    searchable: {
      type: Boolean,
      default: true
    },
    searchPlaceholder: {
      type: String,
      default: '搜索...'
    },
    showSelected: {
      type: Boolean,
      default: true
    },
    maxHeight: {
      type: String,
      default: '200px'
    }
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const searchQuery = ref('');
    const selectedTags = computed({
      get: () => props.modelValue,
      set: (value) => emit('update:modelValue', value)
    });
    
    const filteredTags = computed(() => {
      if (!searchQuery.value) return props.tags;
      
      const query = searchQuery.value.toLowerCase();
      return props.tags.filter(tag => 
        tag.label.toLowerCase().includes(query) || 
        (tag.value && tag.value.toLowerCase().includes(query))
      );
    });
    
    const isSelected = (value) => {
      return selectedTags.value.includes(value);
    };
    
    const toggleTag = (value) => {
      const index = selectedTags.value.indexOf(value);
      const newSelected = [...selectedTags.value];
      
      if (index === -1) {
        newSelected.push(value);
      } else {
        newSelected.splice(index, 1);
      }
      
      selectedTags.value = newSelected;
    };
    
    const removeTag = (value) => {
      const index = selectedTags.value.indexOf(value);
      if (index !== -1) {
        const newSelected = [...selectedTags.value];
        newSelected.splice(index, 1);
        selectedTags.value = newSelected;
      }
    };
    
    const clearAll = () => {
      selectedTags.value = [];
    };
    
    const getTagLabel = (value) => {
      const tag = props.tags.find(t => t.value === value);
      return tag ? tag.label : value;
    };
    
    // Clear search when tags change
    watch(() => props.tags, () => {
      searchQuery.value = '';
    });
    
    return {
      searchQuery,
      selectedTags,
      filteredTags,
      isSelected,
      toggleTag,
      removeTag,
      clearAll,
      getTagLabel
    };
  }
});
</script>

<style scoped>
.tag-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.tag-selector-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.tag-selector-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-icon {
  font-size: 20px;
}

.tag-selector-title h3 {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin: 0;
}

.tag-selector-actions {
  display: flex;
  align-items: center;
}

.clear-btn {
  background: none;
  border: none;
  color: #ff6b6b;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.clear-btn:hover {
  background-color: rgba(255, 107, 107, 0.1);
}

.search-box {
  position: relative;
  margin-bottom: 8px;
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 32px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #ff6b6b;
  box-shadow: 0 0 0 2px rgba(255, 107, 107, 0.2);
}

.search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  color: #999;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: v-bind(maxHeight);
  overflow-y: auto;
  padding: 4px;
  scrollbar-width: thin;
  scrollbar-color: #ddd #f5f5f5;
}

.tags-container::-webkit-scrollbar {
  width: 6px;
}

.tags-container::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 10px;
}

.tags-container::-webkit-scrollbar-thumb {
  background: #ddd;
  border-radius: 10px;
}

.tags-container::-webkit-scrollbar-thumb:hover {
  background: #ccc;
}

.tag-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 20px;
  background-color: #f5f5f5;
  color: #555;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.tag-item:hover {
  background-color: #eee;
  transform: translateY(-2px);
}

.tag-item.active {
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: white;
  box-shadow: 0 2px 6px rgba(255, 107, 107, 0.3);
}

.tag-icon {
  font-size: 16px;
}

.no-results {
  width: 100%;
  padding: 16px;
  text-align: center;
  color: #999;
  font-style: italic;
}

.selected-tags {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.selected-label {
  font-size: 14px;
  color: #666;
}

.selected-tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.selected-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 16px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: white;
  font-size: 13px;
}

.remove-tag {
  font-size: 16px;
  cursor: pointer;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.remove-tag:hover {
  background-color: rgba(255, 255, 255, 0.3);
}

@media (max-width: 768px) {
  .tag-item {
    padding: 6px 10px;
    font-size: 13px;
  }
}
</style>