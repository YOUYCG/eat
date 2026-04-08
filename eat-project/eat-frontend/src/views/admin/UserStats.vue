<template>
  <div class="admin-user-stats">
    <h1 class="page-title">用户统计</h1>

    <!-- 数据总览 -->
    <el-row :gutter="20" class="data-overview">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon user-icon">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">总用户数</div>
              <div class="stat-value">{{ totalUsers }}</div>
              <div class="stat-change" :class="{ 'positive': userGrowth > 0, 'negative': userGrowth < 0 }">
                {{ userGrowth > 0 ? '+' : '' }}{{ userGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon active-icon">
              <el-icon><Timer /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">活跃用户</div>
              <div class="stat-value">{{ activeUsers }}</div>
              <div class="stat-change" :class="{ 'positive': activeGrowth > 0, 'negative': activeGrowth < 0 }">
                {{ activeGrowth > 0 ? '+' : '' }}{{ activeGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon new-icon">
              <el-icon><UserPlus /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">新注册用户</div>
              <div class="stat-value">{{ newUsers }}</div>
              <div class="stat-change" :class="{ 'positive': newUserGrowth > 0, 'negative': newUserGrowth < 0 }">
                {{ newUserGrowth > 0 ? '+' : '' }}{{ newUserGrowth }}% <span>较上月</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-card-content">
            <div class="stat-icon contributor-icon">
              <el-icon><Edit /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">内容贡献者</div>
              <div class="stat-value">{{ contributors }}</div>
              <div class="stat-change" :class="{ 'positive': contributorGrowth > 0, 'negative': contributorGrowth < 0 }">
                {{ contributorGrowth > 0 ? '+' : '' }}{{ contributorGrowth }}% <span>较上月</span>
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
              <h3>用户增长趋势</h3>
              <el-radio-group v-model="userGrowthTimeRange" size="small" @change="fetchUserGrowthData">
                <el-radio-button label="week">近一周</el-radio-button>
                <el-radio-button label="month">近一月</el-radio-button>
                <el-radio-button label="year">近一年</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="userGrowthChart" class="chart-container"></div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>用户活跃度分析</h3>
              <el-radio-group v-model="userActivityTimeRange" size="small" @change="fetchUserActivityData">
                <el-radio-button label="week">近一周</el-radio-button>
                <el-radio-button label="month">近一月</el-radio-button>
                <el-radio-button label="quarter">近三月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="userActivityChart" class="chart-container"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>用户地域分布</h3>
              <el-select v-model="regionType" size="small" @change="fetchUserRegionData">
                <el-option label="省份分布" value="province" />
                <el-option label="城市分布" value="city" />
              </el-select>
            </div>
          </template>
          <div ref="userRegionChart" class="chart-container"></div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <h3>用户偏好分析</h3>
              <el-select v-model="preferenceType" size="small" @change="fetchUserPreferenceData">
                <el-option label="食谱分类偏好" value="recipe_category" />
                <el-option label="帖子分类偏好" value="post_category" />
              </el-select>
            </div>
          </template>
          <div ref="userPreferenceChart" class="chart-container"></div>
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
            <el-option label="用户增长数据" value="user_growth" />
            <el-option label="用户活跃度数据" value="user_activity" />
            <el-option label="用户地域分布" value="user_region" />
            <el-option label="用户偏好数据" value="user_preference" />
            <el-option label="所有用户数据" value="all_user_data" />
          </el-select>
        </el-form-item>

        <el-form-item label="时间范围">
          <el-date-picker
            v-model="exportDateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :disabled="exportDataType === 'user_region' || exportDataType === 'user_preference'"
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
import { User, Timer, Edit } from '@element-plus/icons-vue';
import api from '../../utils/axios';
import mapUtils from '../../utils/mapData';

export default defineComponent({
  name: 'AdminUserStats',
  components: {
    User,
    Timer,
    Edit
  },
  setup() {
    // 数据总览
    const totalUsers = ref(0);
    const activeUsers = ref(0);
    const newUsers = ref(0);
    const contributors = ref(0);
    const userGrowth = ref(0);
    const activeGrowth = ref(0);
    const newUserGrowth = ref(0);
    const contributorGrowth = ref(0);

    // 图表参数
    const userGrowthTimeRange = ref('month');
    const userActivityTimeRange = ref('month');
    const regionType = ref('province');
    const preferenceType = ref('recipe_category');

    // 图表引用
    const userGrowthChart = ref(null);
    const userActivityChart = ref(null);
    const userRegionChart = ref(null);
    const userPreferenceChart = ref(null);

    // 图表实例
    let userGrowthChartInstance = null;
    let userActivityChartInstance = null;
    let userRegionChartInstance = null;
    let userPreferenceChartInstance = null;

    // 导出相关
    const exportDataType = ref('user_growth');
    const exportDateRange = ref([]);
    const exportFileFormat = ref('excel');
    const exporting = ref(false);

    // 获取数据概览
    const fetchDataOverview = async () => {
      try {
        const response = await api.get('/admin/stats/users/overview');

        // 更新数据
        totalUsers.value = response.data.totalUsers;
        activeUsers.value = response.data.activeUsers;
        newUsers.value = response.data.newUsers;
        contributors.value = response.data.contributors;
        userGrowth.value = response.data.userGrowth;
        activeGrowth.value = response.data.activeGrowth;
        newUserGrowth.value = response.data.newUserGrowth;
        contributorGrowth.value = response.data.contributorGrowth;
      } catch (error) {
        console.error('获取数据概览失败:', error);
        ElMessage.error('获取数据概览失败，请稍后再试');
      }
    };

    // 获取用户增长数据
    const fetchUserGrowthData = async () => {
      try {
        const response = await api.get('/admin/stats/users/growth', {
          params: { timeRange: userGrowthTimeRange.value }
        });

        renderUserGrowthChart(response.data);
      } catch (error) {
        console.error('获取用户增长数据失败:', error);
        ElMessage.error('获取用户增长数据失败，请稍后再试');
      }
    };

    // 渲染用户增长图表
    const renderUserGrowthChart = (data) => {
      try {
        // 确保DOM元素存在
        if (!userGrowthChart.value) {
          console.error('用户增长图表容器不存在');
          return;
        }

        // 初始化图表实例
        if (!userGrowthChartInstance) {
          userGrowthChartInstance = mapUtils.initChart(userGrowthChart.value);
          if (!userGrowthChartInstance) {
            console.error('初始化用户增长图表失败');
            return;
          }
        }

        const option = {
          title: {
            text: '用户增长趋势',
            left: 'center'
          },
          tooltip: {
            trigger: 'axis'
          },
          legend: {
            data: ['总用户数', '新增用户数'],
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
            boundaryGap: false,
            data: data.dates
          },
          yAxis: [
            {
              type: 'value',
              name: '总用户数',
              position: 'left'
            },
            {
              type: 'value',
              name: '新增用户数',
              position: 'right'
            }
          ],
          series: [
            {
              name: '总用户数',
              type: 'line',
              smooth: true,
              data: data.totalUsers,
              yAxisIndex: 0,
              areaStyle: {
                opacity: 0.2
              },
              itemStyle: {
                color: '#409EFF'
              }
            },
            {
              name: '新增用户数',
              type: 'bar',
              data: data.newUsers,
              yAxisIndex: 1,
              itemStyle: {
                color: '#67C23A'
              }
            }
          ]
        };

        // 安全地设置图表选项
        mapUtils.setChartOption(userGrowthChartInstance, option);

        // 添加窗口大小变化监听器
        window.addEventListener('resize', () => {
          if (userGrowthChartInstance) {
            userGrowthChartInstance.resize();
          }
        });
      } catch (error) {
        console.error('渲染用户增长图表失败:', error);
      }
    };

    // 获取用户活跃度数据
    const fetchUserActivityData = async () => {
      try {
        const response = await api.get('/admin/stats/users/activity', {
          params: { timeRange: userActivityTimeRange.value }
        });

        renderUserActivityChart(response.data);
      } catch (error) {
        console.error('获取用户活跃度数据失败:', error);
        ElMessage.error('获取用户活跃度数据失败，请稍后再试');
      }
    };

    // 渲染用户活跃度图表
    const renderUserActivityChart = (data) => {
      try {
        // 确保DOM元素存在
        if (!userActivityChart.value) {
          console.error('用户活跃度图表容器不存在');
          return;
        }

        // 初始化图表实例
        if (!userActivityChartInstance) {
          userActivityChartInstance = mapUtils.initChart(userActivityChart.value);
          if (!userActivityChartInstance) {
            console.error('初始化用户活跃度图表失败');
            return;
          }
        }

        const option = {
          title: {
            text: '用户活跃度分析',
            left: 'center'
          },
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'shadow'
            }
          },
          legend: {
            data: ['日活跃用户', '周活跃用户', '月活跃用户'],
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
            name: '用户数'
          },
          series: [
            {
              name: '日活跃用户',
              type: 'line',
              data: data.dailyActiveUsers,
              smooth: true,
              itemStyle: {
                color: '#F56C6C'
              }
            },
            {
              name: '周活跃用户',
              type: 'line',
              data: data.weeklyActiveUsers,
              smooth: true,
              itemStyle: {
                color: '#E6A23C'
              }
            },
            {
              name: '月活跃用户',
              type: 'line',
              data: data.monthlyActiveUsers,
              smooth: true,
              itemStyle: {
                color: '#409EFF'
              }
            }
          ]
        };

        // 安全地设置图表选项
        mapUtils.setChartOption(userActivityChartInstance, option);

        // 添加窗口大小变化监听器
        window.addEventListener('resize', () => {
          if (userActivityChartInstance) {
            userActivityChartInstance.resize();
          }
        });
      } catch (error) {
        console.error('渲染用户活跃度图表失败:', error);
      }
    };

    // 获取用户地域分布数据
    const fetchUserRegionData = async () => {
      try {
        const response = await api.get('/admin/stats/users/region', {
          params: { type: regionType.value }
        });

        renderUserRegionChart(response.data);
      } catch (error) {
        console.error('获取用户地域分布数据失败:', error);
        ElMessage.error('获取用户地域分布数据失败，请稍后再试');
      }
    };

    // 渲染用户地域分布图表
    const renderUserRegionChart = (data) => {
      try {
        // 确保DOM元素存在
        if (!userRegionChart.value) {
          console.error('用户地域分布图表容器不存在');
          return;
        }

        // 使用nextTick确保DOM已经渲染
        nextTick(() => {
          try {
            // 检查是否为省份分布模式
            if (regionType.value === 'province') {
              console.log('省份分布模式，使用备用饼图展示');
              // 直接使用备用饼图，不尝试加载地图
              renderRegionFallbackChart(data);
              return;
            }

            // 如果已存在图表实例，先销毁它
            if (userRegionChartInstance) {
              mapUtils.disposeChart(userRegionChartInstance);
              userRegionChartInstance = null;
            }

            // 初始化图表实例
            userRegionChartInstance = mapUtils.initChart(userRegionChart.value);
            if (!userRegionChartInstance) {
              console.error('初始化用户地域分布图表失败，使用备用饼图');
              renderRegionFallbackChart(data);
              return;
            }

            // 城市分布饼图
            const option = {
              title: {
                text: '用户城市分布 (TOP 10)',
                left: 'center'
              },
              tooltip: {
                trigger: 'item',
                formatter: '{b}: {c} ({d}%)'
              },
              legend: {
                type: 'scroll',
                orient: 'vertical',
                right: 10,
                top: 20,
                bottom: 20
              },
              series: [
                {
                  name: '用户数量',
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
                      fontSize: '16',
                      fontWeight: 'bold'
                    }
                  },
                  labelLine: {
                    show: false
                  },
                  data: data.cities ? data.cities.slice(0, 10) : []
                }
              ]
            };

            // 安全地设置图表选项
            const success = mapUtils.setChartOption(userRegionChartInstance, option);
            if (!success) {
              console.error('设置图表选项失败，使用备用饼图');
              renderRegionFallbackChart(data);
              return;
            }

            // 添加窗口大小变化监听器
            const resizeHandler = () => {
              if (userRegionChartInstance) {
                try {
                  userRegionChartInstance.resize();
                } catch (resizeError) {
                  console.error('图表调整大小失败:', resizeError);
                }
              }
            };

            window.removeEventListener('resize', resizeHandler);
            window.addEventListener('resize', resizeHandler);
          } catch (innerError) {
            console.error('渲染用户地域分布图表失败:', innerError);
            // 如果出现任何错误，尝试使用饼图作为备用
            try {
              renderRegionFallbackChart(data);
            } catch (fallbackError) {
              console.error('渲染备用图表也失败:', fallbackError);
            }
          }
        });
      } catch (error) {
        console.error('渲染用户地域分布图表外层错误:', error);
        // 如果是地图相关错误，尝试使用饼图作为备用
        nextTick(() => {
          try {
            renderRegionFallbackChart(data);
          } catch (fallbackError) {
            console.error('渲染备用图表也失败:', fallbackError);
          }
        });
      }
    };

    // 备用图表 - 当地图加载失败时使用
    const renderRegionFallbackChart = (data) => {
      try {
        // 确保DOM元素存在
        if (!userRegionChart.value) {
          console.error('用户地域分布图表容器不存在，无法渲染备用图表');
          return;
        }

        // 使用nextTick确保DOM已经渲染
        nextTick(() => {
          try {
            // 如果已存在图表实例，先销毁它
            if (userRegionChartInstance) {
              mapUtils.disposeChart(userRegionChartInstance);
              userRegionChartInstance = null;
            }

            // 初始化新的图表实例
            userRegionChartInstance = mapUtils.initChart(userRegionChart.value);
            if (!userRegionChartInstance) {
              console.error('初始化备用图表失败');
              return;
            }

            // 准备数据
            const chartData = data.regions && Array.isArray(data.regions)
              ? data.regions.sort((a, b) => b.value - a.value).slice(0, 15)
              : [];

            // 使用饼图作为备用
            const option = {
              title: {
                text: '用户省份分布 (备用图表)',
                left: 'center'
              },
              tooltip: {
                trigger: 'item',
                formatter: '{b}: {c} ({d}%)'
              },
              legend: {
                type: 'scroll',
                orient: 'vertical',
                right: 10,
                top: 20,
                bottom: 20,
                formatter: function(name) {
                  // 限制长度，防止图例过长
                  return name.length > 6 ? name.slice(0, 6) + '...' : name;
                }
              },
              series: [
                {
                  name: '用户数量',
                  type: 'pie',
                  radius: ['30%', '70%'],
                  center: ['50%', '50%'],
                  roseType: 'area',
                  itemStyle: {
                    borderRadius: 5
                  },
                  data: chartData
                }
              ]
            };

            // 安全地设置图表选项
            const success = mapUtils.setChartOption(userRegionChartInstance, option);
            if (!success) {
              console.error('设置备用图表选项失败');
            }

            // 添加窗口大小变化监听器
            const resizeHandler = () => {
              if (userRegionChartInstance) {
                try {
                  userRegionChartInstance.resize();
                } catch (resizeError) {
                  console.error('备用图表调整大小失败:', resizeError);
                }
              }
            };

            window.removeEventListener('resize', resizeHandler);
            window.addEventListener('resize', resizeHandler);
          } catch (error) {
            console.error('渲染备用图表失败:', error);
          }
        });
      } catch (error) {
        console.error('渲染备用图表外层错误:', error);
      }
    };

    // 获取用户偏好数据
    const fetchUserPreferenceData = async () => {
      try {
        const response = await api.get('/admin/stats/users/preference', {
          params: { type: preferenceType.value }
        });

        renderUserPreferenceChart(response.data);
      } catch (error) {
        console.error('获取用户偏好数据失败:', error);
        ElMessage.error('获取用户偏好数据失败，请稍后再试');
      }
    };

    // 渲染用户偏好图表
    const renderUserPreferenceChart = (data) => {
      try {
        // 确保DOM元素存在
        if (!userPreferenceChart.value) {
          console.error('用户偏好图表容器不存在');
          return;
        }

        // 初始化图表实例
        if (!userPreferenceChartInstance) {
          userPreferenceChartInstance = mapUtils.initChart(userPreferenceChart.value);
          if (!userPreferenceChartInstance) {
            console.error('初始化用户偏好图表失败');
            return;
          }
        }

        const option = {
          title: {
            text: preferenceType.value === 'recipe_category' ? '食谱分类偏好' : '帖子分类偏好',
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
              name: '用户偏好',
              type: 'pie',
              radius: '65%',
              center: ['50%', '50%'],
              data: data.preferences,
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

        // 安全地设置图表选项
        mapUtils.setChartOption(userPreferenceChartInstance, option);

        // 添加窗口大小变化监听器
        window.addEventListener('resize', () => {
          if (userPreferenceChartInstance) {
            userPreferenceChartInstance.resize();
          }
        });
      } catch (error) {
        console.error('渲染用户偏好图表失败:', error);
      }
    };

    // 导出数据
    const exportData = async () => {
      // 验证
      if (!exportDataType.value) {
        ElMessage.warning('请选择要导出的数据类型');
        return;
      }

      if (exportDataType.value !== 'user_region' && exportDataType.value !== 'user_preference'
          && (!exportDateRange.value || exportDateRange.value.length !== 2)) {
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
        const response = await api.get('/admin/stats/users/export', {
          params,
          responseType: 'blob'
        });

        // 创建临时下载链接
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;

        // 生成文件名
        const date = new Date().toISOString().split('T')[0];
        const fileName = `user_stats_${exportDataType.value}_${date}.${exportFileFormat.value}`;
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
      // 注册中国地图数据
      mapUtils.registerChinaMap();

      // 使用nextTick确保DOM已经渲染
      nextTick(() => {
        try {
          // 延迟初始化图表，确保DOM完全渲染
          setTimeout(() => {
            try {
              // 分别初始化各个图表，使用try-catch分别捕获每个图表的错误
              try {
                fetchUserGrowthData();
              } catch (growthError) {
                console.error('初始化用户增长图表失败:', growthError);
              }

              try {
                fetchUserActivityData();
              } catch (activityError) {
                console.error('初始化用户活跃度图表失败:', activityError);
              }

              try {
                fetchUserRegionData();
              } catch (regionError) {
                console.error('初始化用户地域分布图表失败:', regionError);
              }

              try {
                fetchUserPreferenceData();
              } catch (preferenceError) {
                console.error('初始化用户偏好图表失败:', preferenceError);
              }
            } catch (innerError) {
              console.error('初始化图表内部错误:', innerError);
              ElMessage.error('初始化图表失败，请刷新页面重试');
            }
          }, 100); // 延迟100毫秒，确保DOM已渲染
        } catch (error) {
          console.error('初始化图表外层错误:', error);
          ElMessage.error('初始化图表失败，请刷新页面重试');
        }
      });
    };

    onMounted(() => {
      fetchDataOverview();
      initCharts();
    });

    return {
      // 数据总览
      totalUsers,
      activeUsers,
      newUsers,
      contributors,
      userGrowth,
      activeGrowth,
      newUserGrowth,
      contributorGrowth,

      // 图表参数
      userGrowthTimeRange,
      userActivityTimeRange,
      regionType,
      preferenceType,

      // 图表引用
      userGrowthChart,
      userActivityChart,
      userRegionChart,
      userPreferenceChart,

      // 导出相关
      exportDataType,
      exportDateRange,
      exportFileFormat,
      exporting,
      exportData,

      // 方法
      fetchUserGrowthData,
      fetchUserActivityData,
      fetchUserRegionData,
      fetchUserPreferenceData
    };
  }
});
</script>

<style scoped>
.admin-user-stats {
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

.user-icon {
  background-color: #409EFF;
}

.active-icon {
  background-color: #67C23A;
}

.new-icon {
  background-color: #E6A23C;
}

.contributor-icon {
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
}
</style>