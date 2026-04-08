<template>
  <div class="admin-accounts">
    <h1 class="page-title">管理员账号管理</h1>

    <!-- 搜索 -->
    <div class="filter-container">
      <el-input
        v-model="searchQuery"
        placeholder="搜索管理员用户名或邮箱"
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

      <el-button type="primary" @click="handleAddAdmin">
        <el-icon><Plus /></el-icon>
        添加管理员
      </el-button>
    </div>

    <!-- 管理员列表 -->
    <el-card shadow="hover" class="admin-list-card">
      <el-table
        :data="admins"
        style="width: 100%"
        v-loading="loading"
        border
      >
        <el-table-column prop="_id" label="ID" width="220" />
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="email" label="邮箱" width="200" />
        <el-table-column label="头像" width="100">
          <template #default="scope">
            <div class="admin-avatar" v-if="scope.row.avatar">
              <img :src="getAvatarUrl(scope.row.avatar)" alt="管理员头像" />
            </div>
            <div class="admin-avatar" v-else>
              {{ scope.row.username.charAt(0).toUpperCase() }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="120">
          <template #default="scope">
            <el-tag type="danger">
              {{ getAdminRoleName(scope.row.adminRole) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="权限" width="200">
          <template #default="scope">
            <div class="permission-tags">
              <el-tag
                v-for="(perm, index) in getAdminPermissions(scope.row)"
                :key="index"
                size="small"
                class="permission-tag"
              >
                {{ perm }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="lastLogin" label="上次登录" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.lastLogin) || '从未登录' }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="200">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              @click="handleEditAdmin(scope.row)"
              :disabled="scope.row._id === currentUserId"
            >
              编辑权限
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleRemoveAdmin(scope.row)"
              :disabled="scope.row._id === currentUserId"
            >
              移除管理员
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

    <!-- 添加管理员对话框 -->
    <el-dialog
      v-model="addAdminDialogVisible"
      title="添加管理员"
      width="500px"
    >
      <el-form :model="adminForm" :rules="adminRules" ref="adminFormRef" label-width="100px">
        <el-form-item label="添加方式" prop="addMethod">
          <el-radio-group v-model="adminForm.addMethod">
            <el-radio label="existing">提升现有用户</el-radio>
            <el-radio label="new">创建新管理员</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 提升现有用户 -->
        <template v-if="adminForm.addMethod === 'existing'">
          <el-form-item label="用户查找" prop="searchUser">
            <el-input
              v-model="adminForm.searchUser"
              placeholder="输入用户名或邮箱查找用户"
              clearable
            >
              <template #append>
                <el-button @click="searchUsers">查找</el-button>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item label="选择用户" prop="userId" v-if="userSearchResults.length > 0">
            <el-select v-model="adminForm.userId" placeholder="选择要设为管理员的用户" filterable>
              <el-option
                v-for="user in userSearchResults"
                :key="user._id"
                :label="`${user.username} (${user.email})`"
                :value="user._id"
              />
            </el-select>
          </el-form-item>
        </template>

        <!-- 创建新管理员 -->
        <template v-if="adminForm.addMethod === 'new'">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="adminForm.username" placeholder="请输入用户名" />
          </el-form-item>

          <el-form-item label="邮箱" prop="email">
            <el-input v-model="adminForm.email" placeholder="请输入邮箱" />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input v-model="adminForm.password" type="password" placeholder="请输入密码" show-password />
            <div class="password-strength" v-if="adminForm.password">
              <el-progress
                :percentage="passwordStrength"
                :color="passwordStrengthColor"
                :stroke-width="8"
                :show-text="false"
              />
              <small>{{ passwordStrengthLabel }}</small>
            </div>
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input v-model="adminForm.confirmPassword" type="password" placeholder="请再次输入密码" show-password />
          </el-form-item>
        </template>

        <el-form-item label="管理员角色" prop="adminRole">
          <el-select v-model="adminForm.adminRole" placeholder="选择管理员角色">
            <el-option label="超级管理员" value="superadmin" />
            <el-option label="内容管理员" value="content_admin" />
            <el-option label="用户管理员" value="user_admin" />
            <el-option label="自定义权限" value="custom" />
          </el-select>
          <div class="role-description" v-if="adminForm.adminRole">
            <small>{{ getRoleDescription(adminForm.adminRole) }}</small>
          </div>
        </el-form-item>

        <el-form-item label="权限设置" v-if="adminForm.adminRole === 'custom'">
          <el-checkbox-group v-model="adminForm.permissions">
            <el-checkbox label="users">用户管理</el-checkbox>
            <el-checkbox label="posts">帖子管理</el-checkbox>
            <el-checkbox label="recipes">食谱管理</el-checkbox>
            <el-checkbox label="comments">评论管理</el-checkbox>
            <el-checkbox label="settings">网站设置</el-checkbox>
            <el-checkbox label="logs">操作日志</el-checkbox>
            <el-checkbox label="admins">管理员管理</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="备注" prop="note">
          <el-input v-model="adminForm.note" type="textarea" :rows="2" placeholder="可选，添加关于此管理员的备注信息" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="addAdminDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitAddAdmin" :loading="submitting">
            确认添加
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 编辑管理员权限对话框 -->
    <el-dialog
      v-model="editAdminDialogVisible"
      title="编辑管理员权限"
      width="500px"
    >
      <el-form :model="adminForm" :rules="adminRules" ref="editFormRef" label-width="100px" v-if="selectedAdmin">
        <el-form-item label="用户名">
          <span>{{ selectedAdmin.username }}</span>
        </el-form-item>

        <el-form-item label="邮箱">
          <span>{{ selectedAdmin.email }}</span>
        </el-form-item>

        <el-form-item label="管理员角色" prop="adminRole">
          <el-select v-model="adminForm.adminRole" placeholder="选择管理员角色">
            <el-option label="超级管理员" value="superadmin" />
            <el-option label="内容管理员" value="content_admin" />
            <el-option label="用户管理员" value="user_admin" />
            <el-option label="自定义权限" value="custom" />
          </el-select>
          <div class="role-description" v-if="adminForm.adminRole">
            <small>{{ getRoleDescription(adminForm.adminRole) }}</small>
          </div>
        </el-form-item>

        <el-form-item label="权限设置" v-if="adminForm.adminRole === 'custom'">
          <el-checkbox-group v-model="adminForm.permissions">
            <el-checkbox label="users">用户管理</el-checkbox>
            <el-checkbox label="posts">帖子管理</el-checkbox>
            <el-checkbox label="recipes">食谱管理</el-checkbox>
            <el-checkbox label="comments">评论管理</el-checkbox>
            <el-checkbox label="settings">网站设置</el-checkbox>
            <el-checkbox label="logs">操作日志</el-checkbox>
            <el-checkbox label="admins">管理员管理</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="备注" prop="note">
          <el-input v-model="adminForm.note" type="textarea" :rows="2" placeholder="可选，添加关于此管理员的备注信息" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editAdminDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitEditAdmin" :loading="submitting">
            保存修改
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus } from '@element-plus/icons-vue';
import { useUserStore } from '../../stores/user';
import api from '../../utils/axios';
import { API_URL } from '../../config';

export default defineComponent({
  name: 'AdminAccounts',
  components: {
    Search,
    Plus
  },
  setup() {
    const userStore = useUserStore();

    // 状态
    const loading = ref(false);
    const submitting = ref(false);
    const admins = ref([]);
    const total = ref(0);
    const currentPage = ref(1);
    const pageSize = ref(10);
    const searchQuery = ref('');
    const addAdminDialogVisible = ref(false);
    const editAdminDialogVisible = ref(false);
    const adminFormRef = ref(null);
    const editFormRef = ref(null);
    const selectedAdmin = ref(null);
    const userSearchResults = ref([]);

    // 表单数据
    const adminForm = reactive({
      addMethod: 'existing',
      searchUser: '',
      userId: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      adminRole: 'content_admin',
      permissions: [],
      note: ''
    });

    // 密码强度计算
    const passwordStrength = computed(() => {
      if (!adminForm.password) return 0;

      let strength = 0;

      // 长度检查
      if (adminForm.password.length >= 8) strength += 20;

      // 包含数字
      if (/\d/.test(adminForm.password)) strength += 20;

      // 包含小写字母
      if (/[a-z]/.test(adminForm.password)) strength += 20;

      // 包含大写字母
      if (/[A-Z]/.test(adminForm.password)) strength += 20;

      // 包含特殊字符
      if (/[!@#$%^&*(),.?":{}|<>]/.test(adminForm.password)) strength += 20;

      return strength;
    });

    // 密码强度标签
    const passwordStrengthLabel = computed(() => {
      const strength = passwordStrength.value;
      if (strength === 0) return '';
      if (strength < 40) return '弱';
      if (strength < 80) return '中';
      return '强';
    });

    // 密码强度颜色
    const passwordStrengthColor = computed(() => {
      const strength = passwordStrength.value;
      if (strength < 40) return '#F56C6C';
      if (strength < 80) return '#E6A23C';
      return '#67C23A';
    });

    // 表单验证规则
    const adminRules = {
      addMethod: [
        { required: true, message: '请选择添加方式', trigger: 'change' }
      ],
      userId: [
        {
          required: true,
          message: '请选择用户',
          trigger: 'change',
          validator: (rule, value, callback) => {
            if (adminForm.addMethod === 'existing' && !value) {
              callback(new Error('请选择用户'));
            } else {
              callback();
            }
          }
        }
      ],
      username: [
        {
          required: true,
          message: '请输入用户名',
          trigger: 'blur',
          validator: (rule, value, callback) => {
            if (adminForm.addMethod === 'new' && !value) {
              callback(new Error('请输入用户名'));
            } else {
              callback();
            }
          }
        },
        { min: 3, max: 20, message: '用户名长度应为3-20个字符', trigger: 'blur' }
      ],
      email: [
        {
          required: true,
          message: '请输入邮箱',
          trigger: 'blur',
          validator: (rule, value, callback) => {
            if (adminForm.addMethod === 'new' && !value) {
              callback(new Error('请输入邮箱'));
            } else {
              callback();
            }
          }
        },
        { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
      ],
      password: [
        {
          required: true,
          message: '请输入密码',
          trigger: 'blur',
          validator: (rule, value, callback) => {
            if (adminForm.addMethod === 'new' && !value) {
              callback(new Error('请输入密码'));
            } else {
              callback();
            }
          }
        },
        { min: 8, message: '密码长度至少为8个字符', trigger: 'blur' }
      ],
      confirmPassword: [
        {
          required: true,
          message: '请再次输入密码',
          trigger: 'blur',
          validator: (rule, value, callback) => {
            if (adminForm.addMethod === 'new') {
              if (!value) {
                callback(new Error('请再次输入密码'));
              } else if (value !== adminForm.password) {
                callback(new Error('两次输入的密码不一致'));
              } else {
                callback();
              }
            } else {
              callback();
            }
          }
        }
      ],
      adminRole: [
        { required: true, message: '请选择管理员角色', trigger: 'change' }
      ]
    };

    // 计算当前用户ID
    const currentUserId = computed(() => userStore.user?._id);

    // 获取管理员列表
    const fetchAdmins = async () => {
      loading.value = true;

      try {
        const params = {
          page: currentPage.value,
          limit: pageSize.value,
          search: searchQuery.value
        };

        const response = await api.get('/admin/admins', { params });

        admins.value = response.data.admins;
        total.value = response.data.pagination.total;
      } catch (error) {
        console.error('获取管理员列表失败:', error);
        ElMessage.error('获取管理员列表失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 处理搜索
    const handleSearch = () => {
      currentPage.value = 1;
      fetchAdmins();
    };

    // 处理分页大小变化
    const handleSizeChange = (size) => {
      pageSize.value = size;
      fetchAdmins();
    };

    // 处理页码变化
    const handleCurrentChange = (page) => {
      currentPage.value = page;
      fetchAdmins();
    };

    // 添加管理员
    const handleAddAdmin = () => {
      // 重置表单
      Object.assign(adminForm, {
        addMethod: 'existing',
        searchUser: '',
        userId: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        adminRole: 'content_admin',
        permissions: [],
        note: ''
      });

      userSearchResults.value = [];
      addAdminDialogVisible.value = true;

      // 在下一个事件循环中重置表单校验结果
      setTimeout(() => {
        adminFormRef.value?.resetFields();
      });
    };

    // 查找用户
    const searchUsers = async () => {
      if (!adminForm.searchUser) {
        ElMessage.warning('请输入用户名或邮箱');
        return;
      }

      try {
        const response = await api.get('/admin/users', {
          params: {
            search: adminForm.searchUser,
            limit: 20 // 获取更多结果
          }
        });

        userSearchResults.value = response.data.users.filter(user =>
          user.role !== 'admin' || !user.adminRole
        );

        if (userSearchResults.value.length === 0) {
          ElMessage.info('未找到符合条件的普通用户');
        }
      } catch (error) {
        console.error('搜索用户失败:', error);
        ElMessage.error('搜索用户失败，请稍后再试');
      }
    };

    // 提交添加管理员
    const submitAddAdmin = async () => {
      try {
        await adminFormRef.value?.validate();

        // 二次确认
        let confirmMessage = '';

        if (adminForm.addMethod === 'existing') {
          confirmMessage = `确定要将用户添加为${getAdminRoleName(adminForm.adminRole)}吗？`;
        } else {
          confirmMessage = `确定要创建新的${getAdminRoleName(adminForm.adminRole)}账号吗？`;
        }

        // 如果是超级管理员，添加额外警告
        if (adminForm.adminRole === 'superadmin') {
          confirmMessage = `警告：您正在添加一个超级管理员账号，该账号将拥有系统的所有权限！\n\n${confirmMessage}`;
        }

        try {
          await ElMessageBox.confirm(
            confirmMessage,
            '添加管理员确认',
            {
              confirmButtonText: '确定',
              cancelButtonText: '取消',
              type: adminForm.adminRole === 'superadmin' ? 'warning' : 'info'
            }
          );
        } catch (e) {
          return; // 用户取消操作
        }

        submitting.value = true;

        let response;

        if (adminForm.addMethod === 'existing') {
          // 提升现有用户为管理员
          const data = {
            userId: adminForm.userId,
            adminRole: adminForm.adminRole,
            note: adminForm.note
          };

          if (adminForm.adminRole === 'custom') {
            data.permissions = adminForm.permissions;
          }

          response = await api.post('/admin/admins', data);
        } else {
          // 创建新管理员账号
          const data = {
            username: adminForm.username,
            email: adminForm.email,
            password: adminForm.password,
            adminRole: adminForm.adminRole,
            note: adminForm.note,
            createAdmin: true
          };

          if (adminForm.adminRole === 'custom') {
            data.permissions = adminForm.permissions;
          }

          response = await api.post('/admin/admins/create', data);
        }

        ElMessage.success(response.data.message || '管理员添加成功');
        addAdminDialogVisible.value = false;

        // 刷新列表
        fetchAdmins();
      } catch (error) {
        console.error('添加管理员失败:', error);
        if (error?.response?.data?.message) {
          ElMessage.error(error.response.data.message);
        } else if (error !== 'cancel') {
          ElMessage.error('添加管理员失败，请稍后再试');
        }
      } finally {
        submitting.value = false;
      }
    };

    // 编辑管理员权限
    const handleEditAdmin = (admin) => {
      selectedAdmin.value = admin;

      // 初始化表单数据
      Object.assign(adminForm, {
        adminRole: admin.adminRole || 'content_admin',
        permissions: admin.permissions || [],
        note: admin.note || ''
      });

      editAdminDialogVisible.value = true;

      // 在下一个事件循环中重置表单校验结果
      setTimeout(() => {
        editFormRef.value?.resetFields();
      });
    };

    // 提交编辑管理员
    const submitEditAdmin = async () => {
      if (!selectedAdmin.value) return;

      try {
        await editFormRef.value?.validate();

        // 检查是否有权限变更
        const roleChanged = selectedAdmin.value.adminRole !== adminForm.adminRole;
        const permissionsChanged =
          adminForm.adminRole === 'custom' &&
          JSON.stringify(selectedAdmin.value.permissions || []) !== JSON.stringify(adminForm.permissions);

        // 二次确认
        if (roleChanged || permissionsChanged) {
          let confirmMessage = `确定要修改 ${selectedAdmin.value.username} 的管理员权限吗？`;

          // 如果是升级为超级管理员，添加额外警告
          if (adminForm.adminRole === 'superadmin' && selectedAdmin.value.adminRole !== 'superadmin') {
            confirmMessage = `警告：您正在将此账号升级为超级管理员，该账号将拥有系统的所有权限！\n\n${confirmMessage}`;
          }

          try {
            await ElMessageBox.confirm(
              confirmMessage,
              '修改管理员权限确认',
              {
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                type: adminForm.adminRole === 'superadmin' ? 'warning' : 'info'
              }
            );
          } catch (e) {
            return; // 用户取消操作
          }
        }

        submitting.value = true;

        const data = {
          adminRole: adminForm.adminRole,
          note: adminForm.note
        };

        if (adminForm.adminRole === 'custom') {
          data.permissions = adminForm.permissions;
        }

        const response = await api.put(`/admin/admins/${selectedAdmin.value._id}`, data);

        // 更新本地数据
        const index = admins.value.findIndex(a => a._id === selectedAdmin.value._id);
        if (index !== -1) {
          admins.value[index] = {
            ...admins.value[index],
            adminRole: data.adminRole,
            permissions: data.permissions,
            note: data.note
          };
        }

        ElMessage.success(response.data.message || '管理员权限已更新');
        editAdminDialogVisible.value = false;
      } catch (error) {
        console.error('更新管理员权限失败:', error);
        if (error?.response?.data?.message) {
          ElMessage.error(error.response.data.message);
        } else if (error !== 'cancel') {
          ElMessage.error('更新管理员权限失败，请稍后再试');
        }
      } finally {
        submitting.value = false;
      }
    };

    // 移除管理员
    const handleRemoveAdmin = async (admin) => {
      try {
        await ElMessageBox.confirm(
          `确定要移除管理员 ${admin.username} 吗？该用户将变为普通用户。`,
          '移除管理员',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        );

        const response = await api.delete(`/admin/admins/${admin._id}`);

        // 从列表中移除
        admins.value = admins.value.filter(a => a._id !== admin._id);
        total.value -= 1;

        ElMessage.success(response.data.message || '已移除管理员权限');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('移除管理员失败:', error);
          ElMessage.error('移除管理员失败，请稍后再试');
        }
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

    // 获取头像URL
    const getAvatarUrl = (avatar) => {
      if (!avatar) return '';

      // 如果是完整URL，直接返回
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

    // 获取管理员角色名称
    const getAdminRoleName = (role) => {
      switch (role) {
        case 'superadmin':
          return '超级管理员';
        case 'content_admin':
          return '内容管理员';
        case 'user_admin':
          return '用户管理员';
        case 'custom':
          return '自定义权限';
        default:
          return '管理员';
      }
    };

    // 获取角色描述
    const getRoleDescription = (role) => {
      switch (role) {
        case 'superadmin':
          return '拥有所有权限，可以管理其他管理员账号和系统设置';
        case 'content_admin':
          return '可以管理帖子、食谱和评论等内容';
        case 'user_admin':
          return '可以管理用户账号和用户状态';
        case 'custom':
          return '自定义权限组合，可以根据需要选择特定权限';
        default:
          return '';
      }
    };

    // 获取管理员权限列表
    const getAdminPermissions = (admin) => {
      if (admin.adminRole === 'superadmin') {
        return ['全部权限'];
      }

      if (admin.adminRole === 'content_admin') {
        return ['帖子管理', '食谱管理', '评论管理'];
      }

      if (admin.adminRole === 'user_admin') {
        return ['用户管理'];
      }

      if (admin.permissions && admin.permissions.length > 0) {
        return admin.permissions.map(perm => {
          switch (perm) {
            case 'users': return '用户管理';
            case 'posts': return '帖子管理';
            case 'recipes': return '食谱管理';
            case 'comments': return '评论管理';
            case 'settings': return '网站设置';
            case 'logs': return '操作日志';
            case 'admins': return '管理员管理';
            default: return perm;
          }
        });
      }

      return ['基础权限'];
    };

    onMounted(() => {
      fetchAdmins();
    });

    return {
      loading,
      submitting,
      admins,
      total,
      currentPage,
      pageSize,
      searchQuery,
      addAdminDialogVisible,
      editAdminDialogVisible,
      adminFormRef,
      editFormRef,
      adminForm,
      adminRules,
      selectedAdmin,
      userSearchResults,
      currentUserId,
      handleSearch,
      handleSizeChange,
      handleCurrentChange,
      handleAddAdmin,
      searchUsers,
      submitAddAdmin,
      handleEditAdmin,
      submitEditAdmin,
      handleRemoveAdmin,
      formatDate,
      getAvatarUrl,
      getAdminRoleName,
      getAdminPermissions,
      getRoleDescription,
      passwordStrength,
      passwordStrengthLabel,
      passwordStrengthColor
    };
  }
});
</script>

<style scoped>
.admin-accounts {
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
  justify-content: space-between;
}

.search-input {
  width: 300px;
}

.admin-list-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.admin-avatar {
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

.admin-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.permission-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.permission-tag {
  margin: 2px;
}

.role-description {
  margin-top: 5px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.4;
}

.password-strength {
  margin-top: 5px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.password-strength small {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-align: right;
}
</style>