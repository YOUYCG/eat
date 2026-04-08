<template>
  <div class="admin-content-stats">
    <h1 class="page-title">内容统计</h1>

    <!-- 数据总览 -->
    <el-row :gutter="20" class="data-overview">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon recipe-icon">
              <el-icon><Bowl /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">总食谱数</div>
              <div class="stat-value">{{ totalRecipes }}</div>
              <div class="stat-change" :class="{ 'positive': recipeGrowth > 0, 'negative': recipeGrowth < 0 }">
                {{ recipeGrowth > 0 ? '+' : '' }}{{ recipeGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon post-icon">
              <el-icon><ChatDotRound /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">总帖子数</div>
              <div class="stat-value">{{ totalPosts }}</div>
              <div class="stat-change" :class="{ 'positive': postGrowth > 0, 'negative': postGrowth < 0 }">
                {{ postGrowth > 0 ? '+' : '' }}{{ postGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon comment-icon">
              <el-icon><ChatLineRound /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">总评论数</div>
              <div class="stat-value">{{ totalComments }}</div>
              <div class="stat-change" :class="{ 'positive': commentGrowth > 0, 'negative': commentGrowth < 0 }">
                {{ commentGrowth > 0 ? '+' : '' }}{{ commentGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon like-icon">
              <el-icon><Star /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">总点赞数</div>
              <div class="stat-value">{{ totalLikes }}</div>
              <div class="stat-change" :class="{ 'positive': likeGrowth > 0, 'negative': likeGrowth < 0 }">
                {{ likeGrowth > 0 ? '+' : '' }}{{ likeGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>内容增长趋势</h3>
              <el-radio-group v-model="contentGrowthTimeRange" size="small" @change="fetchContentGrowthData">
                <el-radio-button label="week">近一周</el-radio-button>
                <el-radio-button label="month">近一月</el-radio-button>
                <el-radio-button label="year">近一年</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="contentGrowthChart" class="chart-container"></div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>内容分类分布</h3>
              <el-select v-model="contentType" size="small" @change="fetchContentCategoryData">
                <el-option label="食谱分类" value="recipe" />
                <el-option label="帖子分类" value="post" />
              </el-select>
            </div>
          </template>
          <div ref="contentCategoryChart" class="chart-container"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>内容互动统计</h3>
              <el-radio-group v-model="interactionTimeRange" size="small" @change="fetchInteractionData">
                <el-radio-button label="week">近一周</el-radio-button>
                <el-radio-button label="month">近一月</el-radio-button>
                <el-radio-button label="quarter">近三月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="interactionChart" class="chart-container"></div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>热门内容分析</h3>
              <el-select v-model="popularContentType" size="small" @change="fetchPopularContentData">
                <el-option label="热门食谱" value="recipe" />
                <el-option label="热门帖子" value="post" />
              </el-select>
            </div>
          </template>
          <div class="popular-content-container">
            <el-table :data="popularContent" style="width: 100%" v-loading="loadingPopularContent">
              <el-table-column prop="rank" label="排名" width="70" />
              <el-table-column prop="title" label="标题" min-width="200">
                <template #default="scope">
                  <el-tooltip :content="scope.row.title" placement="top" :show-after="500">
                    <div class="title-cell">{{ scope.row.title }}</div>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column label="统计" width="180">
                <template #default="scope">
                  <div class="content-stats">
                    <div class="stat-item">
                      <el-icon><View /></el-icon>
                      <span>{{ scope.row.viewCount || 0 }}</span>
                    </div>
                    <div class="stat-item">
                      <el-icon><Star /></el-icon>
                      <span>{{ scope.row.likeCount || 0 }}</span>
                    </div>
                    <div class="stat-item">
                      <el-icon><ChatLineRound /></el-icon>
                      <span>{{ scope.row.commentCount || 0 }}</span>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="author" label="作者" width="120">
                <template #default="scope">
                  {{ scope.row.author?.username || '未知作者' }}
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 数据导出 -->
    <el-card shadow="hover" class="export-card">
      <template #header>
        <div class="export-header">
          <h3>数据导出</h3>
        </div>
      </template>
      <el-form :inline="true" class="export-form">
        <el-form-item label="数据类型">
          <el-select v-model="exportDataType" placeholder="选择数据类型">
            <el-option label="内容增长数据" value="content_growth" />
            <el-option label="内容分类数据" value="content_category" />
            <el-option label="内容互动数据" value="interaction_data" />
            <el-option label="热门内容数据" value="popular_content" />
            <el-option label="所有内容数据" value="all_content_data" />
          </el-select>
        </el-form-item>

        <el-form-item label="时间范围">
          <el-date-picker
            v-model="exportDateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :disabled="exportDataType === 'content_category'"
          />
        </el-form-item>

        <el-form-item label="文件格式">
          <el-select v-model="exportFileFormat" placeholder="选择文件格式">
            <el-option label="CSV" value="csv" />
            <el-option label="Excel" value="excel" />
            <el-option label="PDF" value="pdf" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="exportData" :loading="exporting">导出数据</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { Bowl, ChatDotRound, ChatLineRound, Star, View } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import api from '../../utils/axios';

export default defineComponent({
  name: 'AdminContentStats',
  components: {
    Bowl,
    ChatDotRound,
    ChatLineRound,
    Star,
    View
  },
  setup() {
    // 数据总览
    const totalRecipes = ref(0);
    const totalPosts = ref(0);
    const totalComments = ref(0);
    const totalLikes = ref(0);
    const recipeGrowth = ref(0);
    const postGrowth = ref(0);
    const commentGrowth = ref(0);
    const likeGrowth = ref(0);

    // 图表参数
    const contentGrowthTimeRange = ref('month');
    const contentType = ref('recipe');
    const interactionTimeRange = ref('month');
    const popularContentType = ref('recipe');

    // 热门内容
    const popularContent = ref([]);
    const loadingPopularContent = ref(false);

    // 图表引用
    const contentGrowthChart = ref(null);
    const contentCategoryChart = ref(null);
    const interactionChart = ref(null);

    // 图表实例
    let contentGrowthChartInstance = null;
    let contentCategoryChartInstance = null;
    let interactionChartInstance = null;

    // 导出相关
    const exportDataType = ref('content_growth');
    const exportDateRange = ref([]);
    const exportFileFormat = ref('excel');
    const exporting = ref(false);

    // 获取数据概览
    const fetchDataOverview = async () => {
      try {
        console.log('正在获取数据概览');
        const response = await api.get('/admin/stats/content/overview');
        console.log('获取数据概览成功:', response.data);

        // 更新数据
        totalRecipes.value = response.data.totalRecipes;
        totalPosts.value = response.data.totalPosts;
        totalComments.value = response.data.totalComments;
        totalLikes.value = response.data.totalLikes;
        recipeGrowth.value = response.data.recipeGrowth;
        postGrowth.value = response.data.postGrowth;
        commentGrowth.value = response.data.commentGrowth;
        likeGrowth.value = response.data.likeGrowth;
      } catch (error) {
        console.error('获取数据概览失败:', error);
        ElMessage.error('获取数据概览失败，请稍后再试');
      }
    };

    // 获取内容增长数据
    const fetchContentGrowthData = async () => {
      try {
        console.log('正在获取内容增长数据，时间范围:', contentGrowthTimeRange.value);
        const response = await api.get('/admin/stats/content/growth', {
          params: { timeRange: contentGrowthTimeRange.value }
        });
        console.log('获取内容增长数据成功:', response.data);

        renderContentGrowthChart(response.data);
      } catch (error) {
        console.error('获取内容增长数据失败:', error);
        ElMessage.error('获取内容增长数据失败，请稍后再试');
      }
    };

    // 渲染内容增长图表
    const renderContentGrowthChart = (data) => {
      if (!contentGrowthChartInstance) {
        contentGrowthChartInstance = echarts.init(contentGrowthChart.value);
      }

      const option = {
        title: {
          text: '内容增长趋势',
          left: 'center'
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          }
        },
        legend: {
          data: ['食谱数', '帖子数', '评论数'],
          bottom: '0%'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '10%',
          top: '15%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: data.dates
        },
        yAxis: {
          type: 'value',
          name: '数量'
        },
        series: [
          {
            name: '食谱数',
            type: 'line',
            stack: 'Total',
            data: data.recipes,
            smooth: true,
            itemStyle: {
              color: '#67C23A'
            }
          },
          {
            name: '帖子数',
            type: 'line',
            stack: 'Total',
            data: data.posts,
            smooth: true,
            itemStyle: {
              color: '#409EFF'
            }
          },
          {
            name: '评论数',
            type: 'line',
            stack: 'Total',
            data: data.comments,
            smooth: true,
            itemStyle: {
              color: '#E6A23C'
            }
          }
        ]
      };

      contentGrowthChartInstance.setOption(option);
      window.addEventListener('resize', () => contentGrowthChartInstance.resize());
    };

    // 获取内容分类数据
    const fetchContentCategoryData = async () => {
      try {
        console.log('正在获取内容分类数据，类型:', contentType.value);
        const response = await api.get('/admin/stats/content/category', {
          params: { type: contentType.value }
        });
        console.log('获取内容分类数据成功:', response.data);

        renderContentCategoryChart(response.data);
      } catch (error) {
        console.error('获取内容分类数据失败:', error);
        ElMessage.error('获取内容分类数据失败，请稍后再试');
      }
    };

    // 渲染内容分类图表
    const renderContentCategoryChart = (data) => {
      if (!contentCategoryChartInstance) {
        contentCategoryChartInstance = echarts.init(contentCategoryChart.value);
      }

      const option = {
        title: {
          text: contentType.value === 'recipe' ? '食谱分类分布' : '帖子分类分布',
          left: 'center'
        },
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c} ({d}%)'
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          type: 'scroll'
        },
        series: [
          {
            name: '分类分布',
            type: 'pie',
            radius: '65%',
            center: ['50%', '50%'],
            data: data.categories,
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)'
              }
            }
          }
        ]
      };

      contentCategoryChartInstance.setOption(option);
      window.addEventListener('resize', () => contentCategoryChartInstance.resize());
    };

    // 获取内容互动数据
    const fetchInteractionData = async () => {
      try {
        console.log('正在获取内容互动数据，时间范围:', interactionTimeRange.value);
        const response = await api.get('/admin/stats/content/interaction', {
          params: { timeRange: interactionTimeRange.value }
        });
        console.log('获取内容互动数据成功:', response.data);

        renderInteractionChart(response.data);
      } catch (error) {
        console.error('获取内容互动数据失败:', error);
        ElMessage.error('获取内容互动数据失败，请稍后再试');
      }
    };

    // 渲染内容互动图表
    const renderInteractionChart = (data) => {
      if (!interactionChartInstance) {
        interactionChartInstance = echarts.init(interactionChart.value);
      }

      const option = {
        title: {
          text: '内容互动统计',
          left: 'center'
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          }
        },
        legend: {
          data: ['浏览量', '点赞数', '评论数', '收藏数'],
          bottom: '0%'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '10%',
          top: '15%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: data.dates
        },
        yAxis: {
          type: 'value',
          name: '数量'
        },
        series: [
          {
            name: '浏览量',
            type: 'bar',
            data: data.views,
            itemStyle: {
              color: '#409EFF'
            }
          },
          {
            name: '点赞数',
            type: 'bar',
            data: data.likes,
            itemStyle: {
              color: '#F56C6C'
            }
          },
          {
            name: '评论数',
            type: 'bar',
            data: data.comments,
            itemStyle: {
              color: '#E6A23C'
            }
          },
          {
            name: '收藏数',
            type: 'bar',
            data: data.favorites,
            itemStyle: {
              color: '#67C23A'
            }
          }
        ]
      };

      interactionChartInstance.setOption(option);
      window.addEventListener('resize', () => interactionChartInstance.resize());
    };

    // 获取热门内容数据
    const fetchPopularContentData = async () => {
      loadingPopularContent.value = true;

      try {
        console.log('正在获取热门内容数据，类型:', popularContentType.value);
        const response = await api.get('/admin/stats/content/popular', {
          params: { type: popularContentType.value }
        });
        console.log('获取热门内容数据成功:', response.data);

        popularContent.value = response.data.contents.map((content, index) => ({
          ...content,
          rank: index + 1
        }));
      } catch (error) {
        console.error('获取热门内容数据失败:', error);
        ElMessage.error('获取热门内容数据失败，请稍后再试');
      } finally {
        loadingPopularContent.value = false;
      }
    };

    // 导出数据
    const exportData = async () => {
      // 验证
      if (!exportDataType.value) {
        ElMessage.warning('请选择要导出的数据类型');
        return;
      }

      if (exportDataType.value !== 'content_category' &&
          (!exportDateRange.value || exportDateRange.value.length !== 2)) {
        ElMessage.warning('请选择时间范围');
        return;
      }

      if (!exportFileFormat.value) {
        ElMessage.warning('请选择导出文件格式');
        return;
      }

      exporting.value = true;

      try {
        const params = {
          type: exportDataType.value,
          format: exportFileFormat.value
        };

        if (exportDateRange.value && exportDateRange.value.length === 2) {
          params.startDate = exportDateRange.value[0].toISOString().split('T')[0];
          params.endDate = exportDateRange.value[1].toISOString().split('T')[0];
        }

        // 使用 blob 响应类型获取文件
        const response = await api.get('/admin/stats/content/export', {
          params,
          responseType: 'blob'
        });

        // 创建临时下载链接
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;

        // 生成文件名
        const date = new Date().toISOString().split('T')[0];
        const fileName = `content_stats_${exportDataType.value}_${date}.${exportFileFormat.value}`;
        link.setAttribute('download', fileName);

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        ElMessage.success('数据导出成功');
      } catch (error) {
        console.error('导出数据失败:', error);
        ElMessage.error('导出数据失败，请稍后再试');
      } finally {
        exporting.value = false;
      }
    };

    // 初始化图表
    const initCharts = () => {
      nextTick(() => {
        fetchContentGrowthData();
        fetchContentCategoryData();
        fetchInteractionData();
        fetchPopularContentData();
      });
    };

    onMounted(() => {
      fetchDataOverview();
      initCharts();
    });

    return {
      // 数据总览
      totalRecipes,
      totalPosts,
      totalComments,
      totalLikes,
      recipeGrowth,
      postGrowth,
      commentGrowth,
      likeGrowth,

      // 图表参数
      contentGrowthTimeRange,
      contentType,
      interactionTimeRange,
      popularContentType,

      // 热门内容
      popularContent,
      loadingPopularContent,

      // 图表引用
      contentGrowthChart,
      contentCategoryChart,
      interactionChart,

      // 导出相关
      exportDataType,
      exportDateRange,
      exportFileFormat,
      exporting,
      exportData,

      // 方法
      fetchContentGrowthData,
      fetchContentCategoryData,
      fetchInteractionData,
      fetchPopularContentData
    };
  }
});
</script>

<style scoped>
.admin-content-stats {
  padding: 20px 0;
}

.page-title {
  margin-bottom: 24px;
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.data-overview {
  margin-bottom: 20px;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-card-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 15px;
  color: white;
  font-size: 24px;
}

.recipe-icon {
  background-color: #67C23A;
}

.post-icon {
  background-color: #409EFF;
}

.comment-icon {
  background-color: #E6A23C;
}

.like-icon {
  background-color: #F56C6C;
}

.stat-info {
  flex: 1;
}

.stat-title {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 5px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: var(--color-text-primary);
  margin-bottom: 5px;
}

.stat-change {
  font-size: 13px;
}

.stat-change.positive {
  color: #67C23A;
}

.stat-change.negative {
  color: #F56C6C;
}

.stat-change span {
  color: var(--color-text-secondary);
  font-size: 12px;
}

.chart-row {
  margin-bottom: 20px;
}

.chart-card {
  margin-bottom: 20px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-header h3 {
  font-size: 16px;
  margin: 0;
  color: var(--color-text-primary);
}

.chart-container {
  height: 300px;
  width: 100%;
}

.popular-content-container {
  height: 300px;
  overflow-y: auto;
}

.title-cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 250px;
}

.content-stats {
  display: flex;
  gap: 10px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.export-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.export-header h3 {
  font-size: 16px;
  margin: 0;
  color: var(--color-text-primary);
}

.export-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

@media (max-width: 768px) {
  .stat-card-content {
    flex-direction: column;
    text-align: center;
  }

  .stat-icon {
    margin-right: 0;
    margin-bottom: 10px;
  }

  .chart-header {
    flex-direction: column;
    gap: 10px;
  }

  .export-form {
    flex-direction: column;
    align-items: flex-start;
  }

  .chart-container {
    height: 250px;
  }

  .popular-content-container {
    height: 250px;
  }
}
</style>