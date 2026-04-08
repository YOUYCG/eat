<template>
  <div class="admin-dashboard">
    <h1 class="page-title">仪表盘</h1>

    <!-- 数据库连接错误提示 -->
    <el-alert
      v-if="dbConnectionError"
      title="数据库连接失败"
      type="error"
      description="无法连接到数据库，请检查网络连接或联系管理员。系统将自动重试连接。"
      show-icon
      :closable="false"
      class="db-error-alert"
    />

    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-icon user-icon">
            <el-icon><User /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.users.total || 0 }}</div>
            <div class="stat-label">用户总数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-icon post-icon">
            <el-icon><ChatDotRound /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.content.posts || 0 }}</div>
            <div class="stat-label">帖子总数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-icon comment-icon">
            <el-icon><ChatLineRound /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.content.comments || 0 }}</div>
            <div class="stat-label">评论总数</div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-icon recipe-icon">
            <el-icon><Bowl /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.content.recipes || 0 }}</div>
            <div class="stat-label">食谱总数</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>用户统计</span>
            </div>
          </template>
          <div class="chart-container">
            <el-skeleton :rows="6" animated v-if="loading" />
            <div ref="userChart" class="chart" v-else></div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>内容分布</span>
            </div>
          </template>
          <div class="chart-container">
            <el-skeleton :rows="6" animated v-if="loading" />
            <div ref="contentChart" class="chart" v-else></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近活动 -->
    <el-card shadow="hover" class="recent-activity">
      <template #header>
        <div class="card-header">
          <span>最近活动</span>
          <el-button type="primary" size="small" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>

      <!-- 错误提示 -->
      <el-alert
        v-if="activityError"
        :title="activityError"
        type="error"
        show-icon
        :closable="false"
        style="margin-bottom: 15px;"
      />

      <!-- 空数据状态 -->
      <el-empty
        v-if="!loadingActivity && recentActivity.length === 0 && !activityError"
        description="暂无活动数据"
      >
        <el-button type="primary" size="small" @click="fetchRecentActivity">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </el-empty>

      <!-- 数据表格 -->
      <el-table
        :data="recentActivity"
        style="width: 100%"
        v-loading="loadingActivity"
        empty-text="暂无活动数据"
        :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
      >
        <el-table-column prop="type" label="类型" width="100">
          <template #default="scope">
            <el-tag :type="getActivityTypeTag(scope.row.type)">
              <el-icon v-if="scope.row.type === 'user'"><User /></el-icon>
              <el-icon v-else-if="scope.row.type === 'post'"><ChatDotRound /></el-icon>
              <el-icon v-else-if="scope.row.type === 'comment'"><ChatLineRound /></el-icon>
              <el-icon v-else-if="scope.row.type === 'recipe'"><Bowl /></el-icon>
              <span style="margin-left: 5px;">{{ getActivityTypeLabel(scope.row.type) }}</span>
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容" show-overflow-tooltip>
          <template #default="scope">
            <el-tooltip :content="scope.row.content" placement="top" :show-after="500">
              <span>{{ scope.row.content }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="user" label="用户" width="120">
          <template #default="scope">
            <el-tooltip :content="scope.row.user" placement="top" :show-after="500">
              <span>{{ scope.row.user }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="time" label="时间" width="180">
          <template #default="scope">
            <el-tooltip :content="scope.row.time" placement="top" :show-after="500">
              <span>{{ scope.row.time }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, onMounted, nextTick } from 'vue';
import { User, ChatDotRound, ChatLineRound, Bowl, Refresh } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import api from '../../utils/axios';
import mapUtils from '../../utils/mapData';

export default defineComponent({
  name: 'AdminDashboard',
  components: {
    User,
    ChatDotRound,
    ChatLineRound,
    Bowl,
    Refresh
  },
  setup() {
    const loading = ref(true);
    const loadingActivity = ref(true); // 独立的活动数据加载状态
    const dbConnectionError = ref(false);
    const userChart = ref(null);
    const contentChart = ref(null);
    const stats = reactive({
      users: {
        total: 0,
        active: 0,
        disabled: 0,
        new: 0
      },
      content: {
        posts: 0,
        comments: 0,
        recipes: 0,
        newPosts: 0,
        newComments: 0
      }
    });

    // 最近活动数据
    const recentActivity = ref([]);
    const activityError = ref(''); // 活动数据加载错误信息

    // 获取活动类型标签
    const getActivityTypeTag = (type) => {
      switch (type) {
        case 'user':
          return 'success';
        case 'post':
          return 'primary';
        case 'comment':
          return 'warning';
        case 'recipe':
          return 'danger';
        default:
          return 'info';
      }
    };

    // 获取活动类型标签文本
    const getActivityTypeLabel = (type) => {
      switch (type) {
        case 'user':
          return '用户';
        case 'post':
          return '帖子';
        case 'comment':
          return '评论';
        case 'recipe':
          return '食谱';
        default:
          return '其他';
      }
    };

    // 图表实例
    let userChartInstance = null;
    let contentChartInstance = null;

    // 初始化图表
    const initCharts = () => {
      console.log('开始初始化图表...');
      console.log('当前用户统计数据:', JSON.stringify(stats.users));
      console.log('当前内容统计数据:', JSON.stringify(stats.content));

      // 使用 nextTick 确保 DOM 已经渲染
      nextTick(() => {
        try {
          // 延迟初始化图表，确保 DOM 完全渲染
          setTimeout(() => {
            try {
              console.log('开始初始化用户统计图表...');
              // 初始化用户统计图表
              if (userChart.value) {
                console.log('用户统计图表容器存在，尺寸:',
                  userChart.value.clientWidth, 'x', userChart.value.clientHeight);

                // 确保容器尺寸正常
                if (userChart.value.clientWidth > 0 && userChart.value.clientHeight > 0) {
                  userChartInstance = mapUtils.initChart(userChart.value);
                  if (userChartInstance) {
                    console.log('用户统计图表实例创建成功');

                    // 确保数据有效
                    const activeUsers = stats.users.active || 0;
                    const disabledUsers = stats.users.disabled || 0;
                    const adminUsers = stats.users.admin || 0;

                    console.log('用户图表数据:', {
                      activeUsers,
                      disabledUsers,
                      adminUsers
                    });

                    const userChartOption = {
                      title: {
                        text: '用户状态分布',
                        left: 'center'
                      },
                      tooltip: {
                        trigger: 'item',
                        formatter: '{a} <br/>{b}: {c} ({d}%)'
                      },
                      legend: {
                        orient: 'vertical',
                        left: 'left',
                        data: ['活跃用户', '禁用用户', '管理员']
                      },
                      series: [
                        {
                          name: '用户状态',
                          type: 'pie',
                          radius: ['40%', '70%'],
                          avoidLabelOverlap: false,
                          itemStyle: {
                            borderRadius: 10,
                            borderColor: '#fff',
                            borderWidth: 2
                          },
                          label: {
                            show: false,
                            position: 'center'
                          },
                          emphasis: {
                            label: {
                              show: true,
                              fontSize: '18',
                              fontWeight: 'bold'
                            }
                          },
                          labelLine: {
                            show: false
                          },
                          data: [
                            { value: activeUsers, name: '活跃用户' },
                            { value: disabledUsers, name: '禁用用户' },
                            { value: adminUsers, name: '管理员' }
                          ]
                        }
                      ]
                    };

                    const success = mapUtils.setChartOption(userChartInstance, userChartOption);
                    console.log('用户统计图表选项设置' + (success ? '成功' : '失败'));
                  } else {
                    console.error('初始化用户统计图表失败');
                  }
                } else {
                  console.error('用户统计图表容器尺寸异常:',
                    userChart.value.clientWidth, 'x', userChart.value.clientHeight);
                }
              } else {
                console.error('用户统计图表容器不存在');
              }

              console.log('开始初始化内容分布图表...');
              // 初始化内容分布图表
              if (contentChart.value) {
                console.log('内容分布图表容器存在，尺寸:',
                  contentChart.value.clientWidth, 'x', contentChart.value.clientHeight);

                // 确保容器尺寸正常
                if (contentChart.value.clientWidth > 0 && contentChart.value.clientHeight > 0) {
                  contentChartInstance = mapUtils.initChart(contentChart.value);
                  if (contentChartInstance) {
                    console.log('内容分布图表实例创建成功');

                    // 确保数据有效
                    const posts = stats.content.posts || 0;
                    const comments = stats.content.comments || 0;
                    const recipes = stats.content.recipes || 0;
                    const newPosts = stats.content.newPosts || 0;
                    const newComments = stats.content.newComments || 0;
                    const newRecipes = stats.content.newRecipes || 0;

                    console.log('内容图表数据:', {
                      posts,
                      comments,
                      recipes,
                      newPosts,
                      newComments,
                      newRecipes
                    });

                    const contentChartOption = {
                      title: {
                        text: '内容分布',
                        left: 'center'
                      },
                      tooltip: {
                        trigger: 'axis',
                        axisPointer: {
                          type: 'shadow'
                        }
                      },
                      legend: {
                        data: ['总数', '最近7天'],
                        top: 'bottom'
                      },
                      grid: {
                        left: '3%',
                        right: '4%',
                        bottom: '15%',
                        containLabel: true
                      },
                      xAxis: {
                        type: 'category',
                        data: ['帖子', '评论', '食谱']
                      },
                      yAxis: {
                        type: 'value'
                      },
                      series: [
                        {
                          name: '总数',
                          type: 'bar',
                          data: [
                            posts,
                            comments,
                            recipes
                          ]
                        },
                        {
                          name: '最近7天',
                          type: 'bar',
                          data: [
                            newPosts,
                            newComments,
                            newRecipes || 0
                          ]
                        }
                      ]
                    };

                    const success = mapUtils.setChartOption(contentChartInstance, contentChartOption);
                    console.log('内容分布图表选项设置' + (success ? '成功' : '失败'));
                  } else {
                    console.error('初始化内容分布图表失败');
                  }
                } else {
                  console.error('内容分布图表容器尺寸异常:',
                    contentChart.value.clientWidth, 'x', contentChart.value.clientHeight);
                }
              } else {
                console.error('内容分布图表容器不存在');
              }

              // 监听窗口大小变化，调整图表大小
              const resizeHandler = () => {
                if (userChartInstance) {
                  try {
                    userChartInstance.resize();
                  } catch (error) {
                    console.error('调整用户图表大小失败:', error);
                  }
                }
                if (contentChartInstance) {
                  try {
                    contentChartInstance.resize();
                  } catch (error) {
                    console.error('调整内容图表大小失败:', error);
                  }
                }
              };

              window.removeEventListener('resize', resizeHandler);
              window.addEventListener('resize', resizeHandler);

              console.log('图表初始化完成');
            } catch (innerError) {
              console.error('初始化图表内部错误:', innerError);
              console.error('错误堆栈:', innerError.stack);
              ElMessage.error('初始化图表失败，请刷新页面重试');
            }
          }, 300); // 延迟300毫秒，确保DOM已完全渲染
        } catch (error) {
          console.error('初始化图表外层错误:', error);
          console.error('错误堆栈:', error.stack);
          ElMessage.error('初始化图表失败，请刷新页面重试');
        }
      });
    };

    // 格式化时间显示
    const formatDateTime = (dateTimeStr) => {
      if (!dateTimeStr) return '未知时间';

      try {
        const date = new Date(dateTimeStr);
        if (isNaN(date.getTime())) return dateTimeStr; // 如果日期无效，返回原始字符串

        return date.toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        });
      } catch (e) {
        console.error('时间格式化错误:', e);
        return dateTimeStr; // 出错时返回原始字符串
      }
    };

    // 获取最近活动数据
    const fetchRecentActivity = async (retryCount = 0, maxRetries = 3) => {
      loadingActivity.value = true; // 设置活动数据加载状态
      activityError.value = ''; // 清除之前的错误信息

      try {
        console.log('开始获取最近活动数据...');
        console.log('请求参数:', { limit: 10 });

        const response = await api.get('/admin/stats/recent-activity', {
          params: { limit: 10 }
        });

        if (response && response.data) {
          console.log('成功获取最近活动数据:', response.data.length, '条记录');
          console.log('活动数据示例:', response.data.slice(0, 2)); // 记录前两条数据作为示例

          // 数据验证和格式化
          const validatedData = response.data.map(item => {
            // 确保每个字段都有有效值
            return {
              type: item.type || 'other', // 默认为'other'
              content: item.content || '未知活动', // 默认为'未知活动'
              user: item.user || '未知用户', // 默认为'未知用户'
              time: formatDateTime(item.time), // 格式化时间
              id: item.id || `temp-${Math.random().toString(36).substr(2, 9)}` // 生成临时ID
            };
          });

          console.log('数据验证和格式化完成，处理后数据条数:', validatedData.length);
          recentActivity.value = validatedData;

          // 成功获取数据，重置数据库连接错误状态
          dbConnectionError.value = false;
        } else {
          console.warn('获取最近活动数据成功，但响应数据为空或格式不正确');
          activityError.value = '获取数据格式不正确';
          recentActivity.value = []; // 清空活动数据，显示空状态
        }
      } catch (error) {
        console.error(`获取最近活动数据失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);
        console.error('错误详情:', {
          name: error.name,
          message: error.message,
          stack: error.stack,
          response: error.response ? {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data
          } : 'No response'
        });

        // 检查是否是数据库连接错误
        const isDbError = error.response &&
                         (error.response.status === 503 ||
                          (error.response.data && error.response.data.error &&
                           error.response.data.error.type === 'database_connection'));

        // 更新数据库连接错误状态
        if (isDbError) {
          dbConnectionError.value = true;
          activityError.value = '数据库连接失败，请稍后再试';
        } else {
          // 根据错误类型设置不同的错误信息
          if (error.message && error.message.includes('Network Error')) {
            activityError.value = '网络连接错误，请检查网络连接';
          } else if (error.code === 'ECONNABORTED') {
            activityError.value = '请求超时，请稍后再试';
          } else if (error.response && error.response.status === 401) {
            activityError.value = '未授权，请重新登录';
          } else if (error.response && error.response.status === 403) {
            activityError.value = '没有权限访问此资源';
          } else if (error.response && error.response.status === 404) {
            activityError.value = '请求的资源不存在';
          } else {
            activityError.value = '获取数据失败，请稍后再试';
          }
        }

        if (retryCount < maxRetries) {
          // 如果是数据库连接错误，等待更长时间再重试
          const retryDelay = isDbError ? 3000 : 1000;
          console.log(`将在 ${retryDelay}ms 后重试获取最近活动数据...`);

          setTimeout(() => {
            fetchRecentActivity(retryCount + 1, maxRetries);
          }, retryDelay);

          return;
        }

        // 所有重试都失败了
        ElMessage.error({
          message: activityError.value || '获取最近活动数据失败，请检查网络连接或联系管理员',
          duration: 5000
        });

        console.error('所有重试都失败，无法获取最近活动数据');

        // 清空活动数据，显示空状态
        recentActivity.value = [];
      } finally {
        loadingActivity.value = false; // 无论成功或失败，都结束加载状态
      }
    };

    // 获取统计数据
    const fetchStats = async (retryCount = 0, maxRetries = 3) => {
      loading.value = true;

      try {
        console.log('开始获取仪表盘统计数据...');

        // 获取用户统计数据
        const userStatsResponse = await api.get('/admin/stats/users');
        if (userStatsResponse && userStatsResponse.data) {
          console.log('成功获取用户统计数据:', userStatsResponse.data);
          stats.users = {
            ...stats.users,
            ...userStatsResponse.data
          };
        }

        // 获取内容统计数据
        const contentStatsResponse = await api.get('/admin/stats/content');
        if (contentStatsResponse && contentStatsResponse.data) {
          console.log('成功获取内容统计数据:', contentStatsResponse.data);
          stats.content = {
            ...stats.content,
            ...contentStatsResponse.data
          };
        }

        // 成功获取数据，重置数据库连接错误状态
        dbConnectionError.value = false;

        // 初始化图表
        initCharts();
      } catch (error) {
        console.error(`获取统计数据失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`, error);

        // 检查是否是数据库连接错误
        const isDbError = error.response &&
                         (error.response.status === 503 ||
                          (error.response.data && error.response.data.error &&
                           error.response.data.error.type === 'database_connection'));

        // 更新数据库连接错误状态
        if (isDbError) {
          dbConnectionError.value = true;
        }

        if (retryCount < maxRetries) {
          // 如果是数据库连接错误，等待更长时间再重试
          const retryDelay = isDbError ? 3000 : 1000;
          console.log(`将在 ${retryDelay}ms 后重试获取统计数据...`);

          setTimeout(() => {
            fetchStats(retryCount + 1, maxRetries);
          }, retryDelay);

          return;
        }

        // 所有重试都失败了，显示错误消息
        ElMessage.error({
          message: '获取统计数据失败，请检查网络连接或联系管理员',
          duration: 5000
        });

        // 不使用模拟数据，保持当前状态
        console.error('所有重试都失败，无法获取统计数据');

        // 仍然尝试初始化图表，但可能会显示空数据
        initCharts();
      } finally {
        loading.value = false;
      }
    };

    // 刷新数据
    const refreshData = () => {
      fetchStats();
      fetchRecentActivity();
      ElMessage.success('数据已刷新');
    };

    onMounted(() => {
      fetchStats();
      fetchRecentActivity();
    });

    return {
      loading,
      loadingActivity,
      dbConnectionError,
      activityError,
      stats,
      recentActivity,
      userChart,
      contentChart,
      getActivityTypeTag,
      getActivityTypeLabel,
      refreshData,
      formatDateTime
    };
  }
});
</script>

<style scoped>
.admin-dashboard {
  padding: 20px 0;
}

.page-title {
  margin-bottom: 24px;
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.db-error-alert {
  margin-bottom: 20px;
}

.stat-cards {
  margin-bottom: 24px;
}

.stat-card {
  height: 120px;
  display: flex;
  align-items: center;
  padding: 20px;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  font-size: 24px;
  color: white;
}

.user-icon {
  background: linear-gradient(135deg, #1890ff 0%, #36cfc9 100%);
}

.post-icon {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
}

.comment-icon {
  background: linear-gradient(135deg, #faad14 0%, #ffc53d 100%);
}

.recipe-icon {
  background: linear-gradient(135deg, #f5222d 0%, #ff7875 100%);
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.chart-row {
  margin-bottom: 24px;
}

.chart-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-container {
  height: 300px;
}

.chart {
  width: 100%;
  height: 100%;
}

.recent-activity {
  margin-bottom: 20px;
}

@media (max-width: 768px) {
  .stat-card {
    margin-bottom: 16px;
  }

  .chart-container {
    height: 250px;
  }
}
</style>
