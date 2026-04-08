/**
 * 地图数据工具
 * 用于加载和注册ECharts地图数据
 */

import * as echarts from 'echarts';
// 导入地图扩展
import 'echarts-extension-amap';

/**
 * 注册中国地图数据
 * 注意：由于我们没有直接导入中国地图JSON数据，
 * 这个函数现在只是一个占位符，实际上不会注册地图。
 * 我们将使用饼图作为备用方案。
 */
export const registerChinaMap = () => {
  console.log('尝试注册中国地图数据');
  // 由于没有直接导入中国地图JSON数据，这里不执行实际的注册操作
  return false;
};

/**
 * 初始化图表并处理错误
 * @param {HTMLElement} container 图表容器DOM元素
 * @param {Object} options 图表配置项
 * @returns {Object|null} 图表实例或null（如果初始化失败）
 */
export const initChart = (container, options = {}) => {
  // 检查DOM元素是否存在
  if (!container) {
    console.error('图表容器不存在');
    return null;
  }

  // 检查DOM元素是否已经挂载到文档中
  if (!document.body.contains(container)) {
    console.error('图表容器未挂载到文档中');
    return null;
  }

  // 检查容器尺寸
  const { width, height } = container.getBoundingClientRect();
  if (width === 0 || height === 0) {
    console.error('图表容器尺寸为0，无法初始化图表');
    return null;
  }

  try {
    // 如果容器上已经有图表实例，先销毁它
    const existingChart = echarts.getInstanceByDom(container);
    if (existingChart) {
      existingChart.dispose();
    }

    // 初始化新的图表实例
    const chart = echarts.init(container);

    // 设置图表选项
    if (options && Object.keys(options).length > 0) {
      chart.setOption(options);
    }

    return chart;
  } catch (error) {
    console.error('初始化图表失败:', error);
    console.error('错误详情:', error.message);
    console.error('容器信息:', {
      id: container.id,
      className: container.className,
      width: container.clientWidth,
      height: container.clientHeight,
      isVisible: container.offsetParent !== null
    });
    return null;
  }
};

/**
 * 安全地设置图表选项
 * @param {Object} chart 图表实例
 * @param {Object} options 图表配置项
 * @returns {Boolean} 是否设置成功
 */
export const setChartOption = (chart, options) => {
  if (!chart || !options) {
    console.error('图表实例或配置项无效');
    return false;
  }

  try {
    // 检查图表实例是否有效
    if (typeof chart.setOption !== 'function') {
      console.error('无效的图表实例，缺少setOption方法');
      return false;
    }

    // 检查图表容器是否仍然存在于DOM中
    const chartDom = chart.getDom();
    if (!chartDom || !document.body.contains(chartDom)) {
      console.error('图表容器已从DOM中移除');
      return false;
    }

    chart.setOption(options);
    return true;
  } catch (error) {
    console.error('设置图表选项失败:', error);
    console.error('错误详情:', error.message);
    return false;
  }
};

/**
 * 安全地销毁图表实例
 * @param {Object} chart 图表实例
 * @returns {Boolean} 是否销毁成功
 */
export const disposeChart = (chart) => {
  if (!chart) {
    return false;
  }

  try {
    chart.dispose();
    return true;
  } catch (error) {
    console.error('销毁图表实例失败:', error);
    return false;
  }
};

export default {
  registerChinaMap,
  initChart,
  setChartOption,
  disposeChart
};
