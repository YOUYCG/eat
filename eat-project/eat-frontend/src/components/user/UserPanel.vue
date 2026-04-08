<div class="user-panel">
  <div v-if="userStore.loading" class="loading-container">
    <el-skeleton animated>
      <template #template>
        <div style="display: flex; align-items: center; margin-bottom: 10px;">
          <el-skeleton-item variant="circle" style="width: 40px; height: 40px;" />
          <div style="margin-left: 12px;">
            <el-skeleton-item variant="text" style="width: 100px;" />
            <el-skeleton-item variant="text" style="width: 160px; margin-top: 8px;" />
          </div>
        </div>
      </template>
    </el-skeleton>
  </div>
  
  <div v-else-if="userStore.error" class="error-container">
    <el-alert
      type="error"
      :title="userStore.error"
      :closable="false"
      show-icon
    />
    <el-button type="primary" @click="refreshUserInfo" size="small" class="retry-button">
      重试
    </el-button>
  </div>
  
  <div v-else-if="!userStore.user" class="empty-container">
    <p>请先登录以查看个人信息</p>
    <el-button type="primary" @click="$router.push('/login')" size="small">
      前往登录
    </el-button>
  </div>
  
  <div v-else class="user-info">
    <!-- 用户信息内容 -->
  </div>
</div>

<script setup>
import { useUserStore } from '@/stores/user';
import { ElMessage } from 'element-plus';

const userStore = useUserStore();

const refreshUserInfo = async () => {
  try {
    await userStore.manualRefreshProfile();
    ElMessage.success('用户信息刷新成功');
  } catch (error) {
    ElMessage.error(`刷新失败: ${error.message || '未知错误'}`);
  }
};
</script>

<style scoped>
.user-panel {
  padding: 15px;
}

.loading-container {
  min-height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.error-container {
  padding: 15px;
  text-align: center;
}

.retry-button {
  margin-top: 15px;
}

.empty-container {
  text-align: center;
  padding: 20px;
}

.user-info {
  /* 用户信息样式 */
}
</style> 