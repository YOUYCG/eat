// 主题工具函数

// 应用主题设置
const applyThemeSettings = (settings) => {
  if (!settings) return;
  
  const { themeColor, fontSize } = settings;
  
  // 应用主题颜色
  if (themeColor) {
    document.documentElement.style.setProperty('--color-primary', themeColor);
    
    // 生成主题色的亮色和暗色变体
    const lighterColor = lightenColor(themeColor, 15);
    const darkerColor = darkenColor(themeColor, 15);
    
    document.documentElement.style.setProperty('--color-primary-light', lighterColor);
    document.documentElement.style.setProperty('--color-primary-dark', darkerColor);
  }
  
  // 应用字体大小
  if (fontSize) {
    let rootFontSize;
    switch (fontSize) {
      case 'small':
        rootFontSize = '14px';
        break;
      case 'large':
        rootFontSize = '18px';
        break;
      case 'medium':
      default:
        rootFontSize = '16px';
        break;
    }
    
    document.documentElement.style.setProperty('--font-size-base', rootFontSize);
  }
  
  // 应用自定义CSS
  applyCustomCSS(settings.customCss);
};

// 应用自定义CSS
const applyCustomCSS = (css) => {
  if (!css) return;
  
  // 查找或创建自定义样式标签
  let styleTag = document.getElementById('custom-css');
  
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'custom-css';
    document.head.appendChild(styleTag);
  }
  
  // 设置自定义CSS
  styleTag.textContent = css;
};

// 辅助函数：使颜色变亮
const lightenColor = (color, percent) => {
  // 简单实现，实际应用中可能需要更复杂的颜色处理
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const lightenValue = (value) => {
    return Math.min(255, Math.floor(value * (1 + percent / 100)));
  };
  
  const rr = lightenValue(r).toString(16).padStart(2, '0');
  const gg = lightenValue(g).toString(16).padStart(2, '0');
  const bb = lightenValue(b).toString(16).padStart(2, '0');
  
  return `#${rr}${gg}${bb}`;
};

// 辅助函数：使颜色变暗
const darkenColor = (color, percent) => {
  // 简单实现，实际应用中可能需要更复杂的颜色处理
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const darkenValue = (value) => {
    return Math.max(0, Math.floor(value * (1 - percent / 100)));
  };
  
  const rr = darkenValue(r).toString(16).padStart(2, '0');
  const gg = darkenValue(g).toString(16).padStart(2, '0');
  const bb = darkenValue(b).toString(16).padStart(2, '0');
  
  return `#${rr}${gg}${bb}`;
};

export {
  applyThemeSettings,
  applyCustomCSS,
  lightenColor,
  darkenColor
};
