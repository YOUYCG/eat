<template>
  <div class="admin-logs">
    <h1 class="page-title">管理员操作日志</h1>

    <!-- 搜索和过滤 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索日志内容"
        class="search-input"
        clearable
        @clear="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
        <template #append>
          <el-button @click="handleSearch">搜索</el-button>
        </template>
      </el-input>

      <el-select v-model="actionFilter" placeholder="操作类型" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option label="创建" value="CREATE" />
        <el-option label="更新" value="UPDATE" />
        <el-option label="删除" value="DELETE" />
        <el-option label="重置密码" value="RESET_PASSWORD" />
        <el-option label="状态变更" value="STATUS_CHANGE" />
        <el-option label="角色变更" value="ROLE_CHANGE" />
        <el-option label="登录" value="LOGIN" />
        <el-option label="退出" value="LOGOUT" />
        <el-option label="其他" value="OTHER" />
      </el-select>

      <el-select v-model="adminFilter" placeholder="管理员" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option
          v-for="admin in adminList"
          :key="admin._id"
          :label="admin.username"
          :value="admin._id"
        />
      </el-select>

      <div class="date-range-picker">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          @change="handleDateRangeChange"
        />
      </div>

      <el-button type="success" @click="handleExport">
        <el-icon><Download /></el-icon>
        导出日志
      </el-button>
    </div>

    <!-- 日志列表 -->
    <el-card shadow="hover" class="log-list-card">
      <el-table
        :data="logs"
        style="width: 100%"
        v-loading="loading"
        border
      >
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column label="管理员" width="150">
          <template #default="scope">
            <span v-if="scope.row.adminId">{{ scope.row.adminId.username }}</span>
            <span v-else>未知</span>
          </template>
        </el-table-column>
        <el-table-column label="操作类型" width="120">
          <template #default="scope">
            <el-tag :type="getActionTypeTag(scope.row.action)">
              {{ getActionTypeLabel(scope.row.action) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="IP地址" width="150">
          <template #default="scope">
            {{ scope.row.ipAddress || '未记录' }}
          </template>
        </el-table-column>
        <el-table-column label="详情">
          <template #default="scope">
            <el-button type="primary" size="small" @click="showLogDetails(scope.row)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 日志详情对话框 -->
    <el-dialog
      v-model="logDetailDialogVisible"
      title="日志详情"
      width="600px"
    >
      <div v-if="selectedLog" class="log-detail">
        <div class="detail-item">
          <span class="detail-label">ID:</span>
          <span class="detail-value">{{ selectedLog._id }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">管理员:</span>
          <span class="detail-value">{{ selectedLog.adminId ? selectedLog.adminId.username : '未知' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">操作类型:</span>
          <el-tag :type="getActionTypeTag(selectedLog.action)">
            {{ getActionTypeLabel(selectedLog.action) }}
          </el-tag>
        </div>
        <div class="detail-item">
          <span class="detail-label">操作时间:</span>
          <span class="detail-value">{{ formatDate(selectedLog.createdAt) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">IP地址:</span>
          <span class="detail-value">{{ selectedLog.ipAddress || '未记录' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">用户代理:</span>
          <span class="detail-value">{{ selectedLog.userAgent || '未记录' }}</span>
        </div>
        <div class="detail-item" v-if="selectedLog.target">
          <span class="detail-label">目标ID:</span>
          <span class="detail-value">{{ selectedLog.target }}</span>
        </div>
        <div class="detail-item" v-if="selectedLog.targetModel">
          <span class="detail-label">目标类型:</span>
          <span class="detail-value">{{ selectedLog.targetModel }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">详细信息:</span>
          <div class="detail-json">
            <pre>{{ JSON.stringify(selectedLog.details, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue';
import { ElMessage, ElLoading } from 'element-plus';
import { Search, Download } from '@element-plus/icons-vue';
import api from '../../utils/axios';

export default defineComponent({
  name: 'AdminLogs',
  components: {
    Search,
    Download
  },
  setup() {
    // 状态
    const loading = ref(false);
    const logs = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(20);
    const searchQuery = ref('');
    const actionFilter = ref('');
    const adminFilter = ref('');
    const dateRange = ref(null);
    const adminList = ref([]);
    const logDetailDialogVisible = ref(false);
    const selectedLog = ref(null);

    // 获取日志列表
    const fetchLogs = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          action: actionFilter.value,
          admin: adminFilter.value
        };

        // 如果有日期范围，添加到参数中
        if (dateRange.value && dateRange.value.length === 2) {
          params.startDate = dateRange.value[0];
          params.endDate = dateRange.value[1];
        }

        const response = await api.get('/admin/logs', { params });

        logs.value = response.data.logs;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取管理员日志失败:', error);
        ElMessage.error('获取管理员日志失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 获取管理员列表（用于过滤）
    const fetchAdmins = async () => {
      try {
        const response = await api.get('/admin/admins', {
          params: { limit: 100 } // 获取足够多的管理员
        });

        adminList.value = response.data.admins;
      } catch (error) {
        console.error('获取管理员列表失败:', error);
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchLogs();
    };

    // 处理日期范围变化
    const handleDateRangeChange = () => {
      currentPage.value = 1;
      fetchLogs();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchLogs();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchLogs();
    };

    // 显示日志详情
    const showLogDetails = (log) => {
      selectedLog.value = log;
      logDetailDialogVisible.value = true;
    };

    // 导出日志
    const handleExport = async () => {
      try {
        // 显示加载状态
        const loadingInstance = ElLoading.service({
          text: '正在导出日志...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        // 构建导出参数
        const params = {
          action: actionFilter.value
        };

        // 如果有日期范围，添加到参数中
        if (dateRange.value && dateRange.value.length === 2) {
          params.startDate = dateRange.value[0];
          params.endDate = dateRange.value[1];
        }

        console.log('开始导出日志，参数:', params);

        try {
          // 使用 axios 的 blob 响应类型获取文件
          const response = await api.get('/admin/logs/export', {
            params,
            responseType: 'blob',
            timeout: 30000 // 增加超时时间到30秒
          });

          console.log('导出日志响应成功，数据类型:', response.data.type);

          // 创建临时下载链接
          const url = window.URL.createObjectURL(new Blob([response.data]));
          const link = document.createElement('a');
          link.href = url;

          // 生成文件名
          const date = new Date().toISOString().split('T')[0];
          const actionText = actionFilter.value ? `_${actionFilter.value}` : '';
          const fileName = `admin_logs${actionText}_${date}.csv`;
          link.setAttribute('download', fileName);

          // 添加链接到文档，点击下载，然后移除链接
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          ElMessage.success('日志导出成功');
        } catch (requestError) {
          console.error('导出日志请求失败:', requestError);

          // 检查是否是认证错误
          if (requestError.response && requestError.response.status === 401) {
            ElMessage.error('认证失败，请重新登录后再试');
          } else if (requestError.response && requestError.response.status === 403) {
            ElMessage.error('您没有权限执行此操作');
          } else {
            ElMessage.error('导出日志失败，请稍后再试');
          }
        } finally {
          // 关闭加载状态
          loadingInstance.close();
        }
      } catch (error) {
        console.error('导出日志过程中出错:', error);
        ElMessage.error('导出日志失败，请稍后再试');
      }
    };

    // 获取操作类型标签样式
    const getActionTypeTag = (action) => {
      const tagMap = {
        CREATE: 'success',
        UPDATE: 'warning',
        DELETE: 'danger',
        RESET_PASSWORD: 'warning',
        STATUS_CHANGE: 'info',
        ROLE_CHANGE: 'info',
        LOGIN: 'success',
        LOGOUT: 'info',
        OTHER: ''
      };

      return tagMap[action] || '';
    };

    // 获取操作类型中文标签
    const getActionTypeLabel = (action) => {
      const actionMap = {
        CREATE: '创建',
        UPDATE: '更新',
        DELETE: '删除',
        RESET_PASSWORD: '重置密码',
        STATUS_CHANGE: '状态变更',
        ROLE_CHANGE: '角色变更',
        LOGIN: '登录',
        LOGOUT: '退出',
        OTHER: '其他'
      };

      return actionMap[action] || action;
    };

    // 格式化日期
    const formatDate = (dateString) => {
      if (!dateString) return '';

      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    };

    onMounted(() => {
      fetchLogs();
      fetchAdmins();
    });

    return {
      loading,
      logs,
      total,
      currentPage,
      pageSize,
      searchQuery,
      actionFilter,
      adminFilter,
      dateRange,
      adminList,
      logDetailDialogVisible,
      selectedLog,
      handleSearch,
      handleDateRangeChange,
      handleSizeChange,
      handleCurrentChange,
      showLogDetails,
      handleExport,
      getActionTypeTag,
      getActionTypeLabel,
      formatDate
    };
  }
});
</script>

<style scoped>
.admin-logs {
  padding: 20px 0;
}

.page-title {
  margin-bottom: 24px;
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.filter-container {
  display: flex;
  margin-bottom: 20px;
  gap: 15px;
  flex-wrap: wrap;
  align-items: center;
}

.search-input {
  width: 300px;
}

.date-range-picker {
  min-width: 350px;
}

.log-list-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.log-detail {
  padding: 10px;
}

.detail-item {
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
}

.detail-label {
  font-weight: bold;
  margin-bottom: 5px;
  color: var(--color-text-secondary);
}

.detail-value {
  word-break: break-all;
}

.detail-json {
  background-color: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  overflow: auto;
  max-height: 200px;
}

.detail-json pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

@media (max-width: 768px) {
  .filter-container {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input,
  .date-range-picker {
    width: 100%;
  }
}
</style>