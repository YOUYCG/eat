<template>
  <div class="admin-users">
    <h1 class="page-title">用户管理</h1>

    <!-- 搜索和过滤 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索用户名或邮箱"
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

      <el-select v-model="statusFilter" placeholder="用户状态" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option label="正常" value="active" />
        <el-option label="已禁用" value="disabled" />
      </el-select>

      <el-select v-model="roleFilter" placeholder="用户角色" @change="handleSearch">
        <el-option label="全部" value="" />
        <el-option label="普通用户" value="user" />
        <el-option label="管理员" value="admin" />
      </el-select>
    </div>

    <!-- 用户列表 -->
    <el-card shadow="hover" class="user-list-card">
      <div class="batch-actions" v-if="selectedUsers.length > 0">
        <el-alert
          type="info"
          :closable="false"
          show-icon
        >
          <template #title>
            已选择 {{ selectedUsers.length }} 个用户
          </template>
          <template #default>
            <div class="batch-buttons">
              <el-button
                type="danger"
                size="small"
                @click="handleBatchDisable"
                :disabled="isCurrentUserSelected"
              >
                批量禁用
              </el-button>
              <el-button
                type="success"
                size="small"
                @click="handleBatchEnable"
              >
                批量启用
              </el-button>
              <el-button
                type="warning"
                size="small"
                @click="handleBatchSetAdmin"
              >
                批量设为管理员
              </el-button>
              <el-button
                type="info"
                size="small"
                @click="handleBatchRemoveAdmin"
                :disabled="isCurrentUserSelected"
              >
                批量取消管理员
              </el-button>
            </div>
          </template>
        </el-alert>
      </div>

      <el-table
        :data="users"
        style="width: 100%"
        v-loading="loading"
        border
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="email" label="邮箱" width="200" />
        <el-table-column label="头像" width="100">
          <template #default="scope">
            <div class="user-avatar" v-if="scope.row.avatar">
              <img :src="getUserAvatar(scope.row.avatar)" alt="用户头像" />
            </div>
            <div class="user-avatar" v-else>
              {{ scope.row.username.charAt(0).toUpperCase() }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'admin' ? 'danger' : 'info'">
              {{ scope.row.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'danger'">
              {{ scope.row.status === 'active' ? '正常' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="320">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleEditUser(scope.row)"
            >
              编辑
            </el-button>
            
            <el-button
              v-if="scope.row.status === 'active'"
              type="danger"
              size="small"
              @click="handleDisableUser(scope.row)"
              :disabled="scope.row._id === currentUserId"
            >
              禁用
            </el-button>
            <el-button
              v-else
              type="success"
              size="small"
              @click="handleEnableUser(scope.row)"
            >
              启用
            </el-button>

            <el-button
              v-if="scope.row.role === 'user'"
              type="warning"
              size="small"
              @click="handleSetAdmin(scope.row)"
            >
              设为管理员
            </el-button>
            <el-button
              v-else
              type="info"
              size="small"
              @click="handleRemoveAdmin(scope.row)"
              :disabled="scope.row._id === currentUserId"
            >
              取消管理员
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

    <!-- 重置密码对话框 -->
    <el-dialog
      v-model="resetPasswordDialogVisible"
      title="重置用户密码"
      width="500px"
    >
      <p>您确定要重置用户 <strong>{{ selectedUser?.username }}</strong> 的密码吗？</p>
      
      <div v-if="!manualPasswordReset">
        <p>系统将生成随机密码并通过邮件发送给用户。</p>
        <div class="manual-reset-option">
          <el-checkbox v-model="manualPasswordReset">手动设置密码</el-checkbox>
        </div>
      </div>
      
      <div v-else>
        <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef">
          <el-form-item label="新密码" prop="password">
            <el-input 
              v-model="passwordForm.password" 
              type="password"
              placeholder="请输入新密码"
              show-password
            />
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input 
              v-model="passwordForm.confirmPassword" 
              type="password"
              placeholder="请再次输入新密码"
              show-password
            />
          </el-form-item>
          <el-form-item>
            <el-checkbox v-model="passwordForm.sendEmail">发送密码到用户邮箱</el-checkbox>
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="resetPasswordDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmResetPassword" :loading="submitting">
            确认重置
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 编辑用户信息对话框 -->
    <el-dialog
      v-model="editUserDialogVisible"
      title="编辑用户信息"
      width="600px"
    >
      <el-form 
        :model="editUserForm" 
        :rules="editUserRules" 
        ref="editUserFormRef" 
        label-width="100px"
        v-if="selectedUser"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="editUserForm.username" placeholder="请输入用户名" />
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="editUserForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        
        <el-form-item label="手机号码" prop="phone">
          <el-input v-model="editUserForm.phone" placeholder="请输入手机号码" />
        </el-form-item>
        
        <el-form-item label="个人简介">
          <el-input 
            v-model="editUserForm.bio" 
            type="textarea" 
            :rows="3" 
            placeholder="用户个人简介"
          />
        </el-form-item>
        
        <el-form-item label="重置密码">
          <el-button 
            type="primary" 
            @click="openResetPassword"
          >
            重置用户密码
          </el-button>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editUserDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitUserEdit" :loading="submitting">
            保存修改
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, computed, onMounted, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { useUserStore } from '../../stores/user';
import api from '../../utils/axios';
import { API_URL } from '../../config';

export default defineComponent({
  name: 'AdminUsers',
  components: {
    Search
  },
  setup() {
    const userStore = useUserStore();

    // 状态
    const loading = ref(false);
    const submitting = ref(false);
    const users = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const searchQuery = ref('');
    const statusFilter = ref('');
    const roleFilter = ref('');
    const resetPasswordDialogVisible = ref(false);
    const editUserDialogVisible = ref(false);
    const selectedUser = ref(null);
    const selectedUsers = ref([]);
    const editUserFormRef = ref(null);
    const passwordFormRef = ref(null);
    const manualPasswordReset = ref(false);

    // 编辑用户表单
    const editUserForm = reactive({
      username: '',
      email: '',
      phone: '',
      bio: ''
    });

    // 密码重置表单
    const passwordForm = reactive({
      password: '',
      confirmPassword: '',
      sendEmail: true
    });

    // 编辑用户表单验证规则
    const editUserRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 3, max: 20, message: '用户名长度应为3-20个字符', trigger: 'blur' }
      ],
      email: [
        { required: true, message: '请输入邮箱', trigger: 'blur' },
        { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
      ],
      phone: [
        { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号码', trigger: 'blur' }
      ]
    };

    // 密码表单验证规则
    const passwordRules = {
      password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请再次输入新密码', trigger: 'blur' },
        {
          validator: (rule, value, callback) => {
            if (value !== passwordForm.password) {
              callback(new Error('两次输入的密码不一致'));
            } else {
              callback();
            }
          },
          trigger: 'blur'
        }
      ]
    };

    // 计算当前用户ID
    const currentUserId = computed(() => userStore.user?._id);

    // 获取用户列表
    const fetchUsers = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          search: searchQuery.value,
          status: statusFilter.value,
          role: roleFilter.value
        };

        const response = await api.get('/admin/users', { params });

        users.value = response.data.users;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取用户列表失败:', error);
        ElMessage.error('获取用户列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchUsers();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchUsers();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchUsers();
    };

    // 禁用用户
    const handleDisableUser = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要禁用用户 ${user.username} 吗？禁用后该用户将无法登录。`,
          '禁用用户',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.put(`/admin/users/${user._id}/status`, {
          status: 'disabled'
        });

        // 更新本地用户数据
        const index = users.value.findIndex(u => u._id === user._id);
        if (index !== -1) {
          users.value[index].status = 'disabled';
        }

        ElMessage.success(response.data.message || '用户已禁用');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('禁用用户失败:', error);
          ElMessage.error('禁用用户失败，请稍后再试');
        }
      }
    };

    // 启用用户
    const handleEnableUser = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要启用用户 ${user.username} 吗？启用后该用户将可以正常登录。`,
          '启用用户',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'info'
          }
        );

        const response = await api.put(`/admin/users/${user._id}/status`, {
          status: 'active'
        });

        // 更新本地用户数据
        const index = users.value.findIndex(u => u._id === user._id);
        if (index !== -1) {
          users.value[index].status = 'active';
        }

        ElMessage.success(response.data.message || '用户已启用');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('启用用户失败:', error);
          ElMessage.error('启用用户失败，请稍后再试');
        }
      }
    };

    // 设置为管理员
    const handleSetAdmin = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要将用户 ${user.username} 设置为管理员吗？管理员将拥有所有管理权限。`,
          '设置管理员',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.put(`/admin/users/${user._id}/role`, {
          role: 'admin'
        });

        // 更新本地用户数据
        const index = users.value.findIndex(u => u._id === user._id);
        if (index !== -1) {
          users.value[index].role = 'admin';
        }

        ElMessage.success(response.data.message || '用户已设置为管理员');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('设置管理员失败:', error);
          ElMessage.error('设置管理员失败，请稍后再试');
        }
      }
    };

    // 取消管理员
    const handleRemoveAdmin = async (user) => {
      try {
        await ElMessageBox.confirm(
          `确定要取消用户 ${user.username} 的管理员权限吗？`,
          '取消管理员',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.put(`/admin/users/${user._id}/role`, {
          role: 'user'
        });

        // 更新本地用户数据
        const index = users.value.findIndex(u => u._id === user._id);
        if (index !== -1) {
          users.value[index].role = 'user';
        }

        ElMessage.success(response.data.message || '已取消管理员权限');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('取消管理员失败:', error);
          ElMessage.error('取消管理员失败，请稍后再试');
        }
      }
    };

    // 编辑用户信息
    const handleEditUser = (user) => {
      selectedUser.value = user;
      
      // 初始化表单数据
      Object.assign(editUserForm, {
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || ''
      });
      
      editUserDialogVisible.value = true;
    };

    // 提交用户编辑
    const submitUserEdit = async () => {
      if (!selectedUser.value) return;
      
      try {
        await editUserFormRef.value?.validate();
        
        submitting.value = true;
        
        const userData = {
          username: editUserForm.username,
          email: editUserForm.email,
          phone: editUserForm.phone,
          bio: editUserForm.bio
        };
        
        const response = await api.put(`/admin/users/${selectedUser.value._id}`, userData);
        
        // 更新本地用户数据
        const index = users.value.findIndex(u => u._id === selectedUser.value._id);
        if (index !== -1) {
          users.value[index] = { ...users.value[index], ...userData };
        }
        
        ElMessage.success(response.data.message || '用户信息已更新');
        editUserDialogVisible.value = false;
      } catch (error) {
        console.error('更新用户信息失败:', error);
        if (error?.response?.data?.message) {
          ElMessage.error(error.response.data.message);
        } else {
          ElMessage.error('更新用户信息失败，请稍后再试');
        }
      } finally {
        submitting.value = false;
      }
    };
    
    // 从编辑用户对话框打开重置密码对话框
    const openResetPassword = () => {
      manualPasswordReset.value = false;
      passwordForm.password = '';
      passwordForm.confirmPassword = '';
      passwordForm.sendEmail = true;
      
      // 关闭编辑对话框，打开重置密码对话框
      editUserDialogVisible.value = false;
      resetPasswordDialogVisible.value = true;
    };

    // 重置密码
    const handleResetPassword = (user) => {
      selectedUser.value = user;
      manualPasswordReset.value = false;
      passwordForm.password = '';
      passwordForm.confirmPassword = '';
      passwordForm.sendEmail = true;
      resetPasswordDialogVisible.value = true;
    };

    // 确认重置密码
    const confirmResetPassword = async () => {
      if (!selectedUser.value) return;
      
      // 如果选择手动设置密码，需要验证表单
      if (manualPasswordReset.value) {
        try {
          await passwordFormRef.value?.validate();
        } catch (error) {
          return; // 表单验证失败，不继续执行
        }
      }

      submitting.value = true;

      try {
        const data = manualPasswordReset.value 
          ? { 
              password: passwordForm.password,
              sendEmail: passwordForm.sendEmail
            }
          : {}; // 使用随机生成的密码
          
        const response = await api.put(`/admin/users/${selectedUser.value._id}/reset-password`, data);

        let successMessage = manualPasswordReset.value
          ? (passwordForm.sendEmail 
              ? '密码已重置，新密码已发送到用户邮箱' 
              : '密码已重置')
          : '密码已重置，随机生成的新密码已发送到用户邮箱';
          
        ElMessage.success(response.data.message || successMessage);
        resetPasswordDialogVisible.value = false;
      } catch (error) {
        console.error('重置密码失败:', error);
        ElMessage.error('重置密码失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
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
        minute: '2-digit'
      });
    };

    // 获取用户头像
    const getUserAvatar = (avatar) => {
      if (!avatar) return '';
      
      // 如果已经是完整URL
      if (avatar.startsWith('http')) {
        return avatar;
      }
      
      // 否则拼接API基础URL - 移除/api部分，因为头像路径可能已经包含
      const baseUrl = API_URL.replace('/api', '');
      
      // 确保路径正确
      let path = avatar;
      if (path.startsWith('/')) {
        path = path.substring(1);
      }
      
      return `${baseUrl}/${path}`;
    };

    // 处理选择变化
    const handleSelectionChange = (selection) => {
      selectedUsers.value = selection.map(user => user._id);
    };

    // 批量禁用
    const handleBatchDisable = async () => {
      try {
        await ElMessageBox.confirm(
          `确定要批量禁用选中的 ${selectedUsers.value.length} 个用户吗？禁用后这些用户将无法登录。`,
          '批量禁用用户',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.post('/admin/users/batch-status', {
          userIds: selectedUsers.value,
          status: 'disabled'
        });

        // 刷新用户列表
        fetchUsers();
        
        // 清空选择
        selectedUsers.value = [];

        ElMessage.success(response.data.message || '已批量禁用用户');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量禁用用户失败:', error);
          ElMessage.error('批量禁用用户失败，请稍后再试');
        }
      }
    };

    // 批量启用
    const handleBatchEnable = async () => {
      try {
        await ElMessageBox.confirm(
          `确定要批量启用选中的 ${selectedUsers.value.length} 个用户吗？启用后这些用户将可以正常登录。`,
          '批量启用用户',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'info'
          }
        );

        const response = await api.post('/admin/users/batch-status', {
          userIds: selectedUsers.value,
          status: 'active'
        });

        // 刷新用户列表
        fetchUsers();
        
        // 清空选择
        selectedUsers.value = [];

        ElMessage.success(response.data.message || '已批量启用用户');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量启用用户失败:', error);
          ElMessage.error('批量启用用户失败，请稍后再试');
        }
      }
    };

    // 批量设置为管理员
    const handleBatchSetAdmin = async () => {
      try {
        await ElMessageBox.confirm(
          `确定要将选中的 ${selectedUsers.value.length} 个用户设置为管理员吗？管理员将拥有所有管理权限。`,
          '批量设置管理员',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.post('/admin/users/batch-role', {
          userIds: selectedUsers.value,
          role: 'admin'
        });

        // 刷新用户列表
        fetchUsers();
        
        // 清空选择
        selectedUsers.value = [];

        ElMessage.success(response.data.message || '已批量设置管理员');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量设置管理员失败:', error);
          ElMessage.error('批量设置管理员失败，请稍后再试');
        }
      }
    };

    // 批量取消管理员
    const handleBatchRemoveAdmin = async () => {
      try {
        await ElMessageBox.confirm(
          `确定要取消选中的 ${selectedUsers.value.length} 个用户的管理员权限吗？`,
          '批量取消管理员',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.post('/admin/users/batch-role', {
          userIds: selectedUsers.value,
          role: 'user'
        });

        // 刷新用户列表
        fetchUsers();
        
        // 清空选择
        selectedUsers.value = [];

        ElMessage.success(response.data.message || '已批量取消管理员权限');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量取消管理员失败:', error);
          ElMessage.error('批量取消管理员失败，请稍后再试');
        }
      }
    };

    // 判断当前用户是否被选中
    const isCurrentUserSelected = computed(() => selectedUsers.value.includes(currentUserId.value));

    onMounted(() => {
      fetchUsers();
    });

    return {
      loading,
      submitting,
      users,
      total,
      currentPage,
      pageSize,
      searchQuery,
      statusFilter,
      roleFilter,
      resetPasswordDialogVisible,
      editUserDialogVisible,
      selectedUser,
      selectedUsers,
      currentUserId,
      editUserForm,
      editUserRules,
      editUserFormRef,
      passwordForm,
      passwordRules,
      passwordFormRef,
      manualPasswordReset,
      handleSearch,
      handleSizeChange,
      handleCurrentChange,
      handleDisableUser,
      handleEnableUser,
      handleSetAdmin,
      handleRemoveAdmin,
      handleEditUser,
      submitUserEdit,
      openResetPassword,
      handleResetPassword,
      confirmResetPassword,
      formatDate,
      getUserAvatar,
      handleSelectionChange,
      handleBatchDisable,
      handleBatchEnable,
      handleBatchSetAdmin,
      handleBatchRemoveAdmin,
      isCurrentUserSelected
    };
  }
});
</script>

<style scoped>
.admin-users {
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
}

.search-input {
  width: 300px;
}

.user-list-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--el-color-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: bold;
  overflow: hidden;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.batch-actions {
  margin-bottom: 15px;
}

.batch-buttons {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.manual-reset-option {
  margin-top: 15px;
}
</style>