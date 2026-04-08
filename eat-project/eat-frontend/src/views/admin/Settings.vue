<template>
  <div class="admin-settings">
    <h1 class="page-title">网站设置</h1>

    <el-card shadow="hover" class="settings-card">
      <div v-loading="loading">
        <el-tabs v-model="activeTab">
          <!-- 基本信息设置 -->
          <el-tab-pane label="基本信息" name="basic">
            <el-form
              :model="basicForm"
              :rules="basicRules"
              ref="basicFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="网站名称" prop="siteName">
                <el-input v-model="basicForm.siteName" placeholder="请输入网站名称" />
              </el-form-item>

              <el-form-item label="网站标语" prop="siteSlogan">
                <el-input v-model="basicForm.siteSlogan" placeholder="请输入网站标语" />
              </el-form-item>

              <el-form-item label="网站描述" prop="siteDescription">
                <el-input
                  v-model="basicForm.siteDescription"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入网站描述，将用于SEO"
                />
              </el-form-item>

              <el-form-item label="网站关键词" prop="siteKeywords">
                <el-input
                  v-model="basicForm.siteKeywords"
                  placeholder="请输入网站关键词，用英文逗号分隔，将用于SEO"
                />
              </el-form-item>

              <el-form-item label="网站LOGO" prop="siteLogo">
                <div class="logo-upload">
                  <el-upload
                    class="avatar-uploader"
                    :action="`${apiUrl}/admin/settings/upload-logo`"
                    :headers="uploadHeaders"
                    :show-file-list="false"
                    :on-success="handleLogoSuccess"
                    :before-upload="beforeLogoUpload"
                  >
                    <img v-if="basicForm.siteLogo" :src="getImageUrl(basicForm.siteLogo)" class="logo-image" />
                    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                  </el-upload>
                  <div class="logo-tip" v-if="basicForm.siteLogo">
                    <el-button type="danger" size="small" @click="removeLogo">删除LOGO</el-button>
                    <p class="tip-text">推荐尺寸: 200x60px，PNG格式透明背景</p>
                  </div>
                </div>
              </el-form-item>

              <el-form-item label="网站图标" prop="siteFavicon">
                <div class="favicon-upload">
                  <el-upload
                    class="avatar-uploader"
                    :action="`${apiUrl}/admin/settings/upload-favicon`"
                    :headers="uploadHeaders"
                    :show-file-list="false"
                    :on-success="handleFaviconSuccess"
                    :before-upload="beforeFaviconUpload"
                  >
                    <img v-if="basicForm.siteFavicon" :src="getImageUrl(basicForm.siteFavicon)" class="favicon-image" />
                    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                  </el-upload>
                  <div class="favicon-tip" v-if="basicForm.siteFavicon">
                    <el-button type="danger" size="small" @click="removeFavicon">删除图标</el-button>
                    <p class="tip-text">推荐尺寸: 32x32px，ICO或PNG格式</p>
                  </div>
                </div>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveBasicSettings" :loading="submitting">
                  保存基本信息
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 联系方式设置 -->
          <el-tab-pane label="联系方式" name="contact">
            <el-form
              :model="contactForm"
              :rules="contactRules"
              ref="contactFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="联系邮箱" prop="contactEmail">
                <el-input v-model="contactForm.contactEmail" placeholder="请输入联系邮箱" />
              </el-form-item>

              <el-form-item label="联系电话" prop="contactPhone">
                <el-input v-model="contactForm.contactPhone" placeholder="请输入联系电话" />
              </el-form-item>

              <el-form-item label="联系地址" prop="contactAddress">
                <el-input v-model="contactForm.contactAddress" placeholder="请输入联系地址" />
              </el-form-item>

              <el-form-item label="工作时间" prop="workingHours">
                <el-input v-model="contactForm.workingHours" placeholder="例如：周一至周五 9:00-18:00" />
              </el-form-item>

              <el-form-item label="客服QQ" prop="customerServiceQQ">
                <el-input v-model="contactForm.customerServiceQQ" placeholder="请输入客服QQ" />
              </el-form-item>

              <el-form-item label="微信公众号" prop="wechatPublic">
                <el-input v-model="contactForm.wechatPublic" placeholder="请输入微信公众号" />
              </el-form-item>

              <el-form-item label="微信二维码" prop="wechatQRCode">
                <div class="qrcode-upload">
                  <el-upload
                    class="avatar-uploader"
                    :action="`${apiUrl}/admin/settings/upload-qrcode`"
                    :headers="uploadHeaders"
                    :show-file-list="false"
                    :on-success="handleQRCodeSuccess"
                    :before-upload="beforeQRCodeUpload"
                  >
                    <img v-if="contactForm.wechatQRCode" :src="getImageUrl(contactForm.wechatQRCode)" class="qrcode-image" />
                    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                  </el-upload>
                  <div class="qrcode-tip" v-if="contactForm.wechatQRCode">
                    <el-button type="danger" size="small" @click="removeQRCode">删除二维码</el-button>
                    <p class="tip-text">推荐尺寸: 200x200px</p>
                  </div>
                </div>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveContactSettings" :loading="submitting">
                  保存联系方式
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 社交媒体设置 -->
          <el-tab-pane label="社交媒体" name="social">
            <el-form
              :model="socialForm"
              ref="socialFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="微博链接" prop="weibo">
                <el-input v-model="socialForm.weibo" placeholder="请输入微博链接" />
              </el-form-item>

              <el-form-item label="知乎链接" prop="zhihu">
                <el-input v-model="socialForm.zhihu" placeholder="请输入知乎链接" />
              </el-form-item>

              <el-form-item label="抖音ID" prop="douyin">
                <el-input v-model="socialForm.douyin" placeholder="请输入抖音ID" />
              </el-form-item>

              <el-form-item label="微信小程序码" prop="miniProgramCode">
                <div class="qrcode-upload">
                  <el-upload
                    class="avatar-uploader"
                    :action="`${apiUrl}/admin/settings/upload-miniprogram`"
                    :headers="uploadHeaders"
                    :show-file-list="false"
                    :on-success="handleMiniProgramCodeSuccess"
                    :before-upload="beforeQRCodeUpload"
                  >
                    <img v-if="socialForm.miniProgramCode" :src="getImageUrl(socialForm.miniProgramCode)" class="qrcode-image" />
                    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                  </el-upload>
                  <div class="qrcode-tip" v-if="socialForm.miniProgramCode">
                    <el-button type="danger" size="small" @click="removeMiniProgramCode">删除小程序码</el-button>
                    <p class="tip-text">推荐尺寸: 200x200px</p>
                  </div>
                </div>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveSocialSettings" :loading="submitting">
                  保存社交媒体
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 全局设置 -->
          <el-tab-pane label="全局设置" name="global">
            <el-form
              :model="globalForm"
              :rules="globalRules"
              ref="globalFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="每页显示数量" prop="pageSize">
                <el-input-number v-model="globalForm.pageSize" :min="5" :max="100" />
              </el-form-item>

              <el-form-item label="默认排序方式" prop="defaultSort">
                <el-select v-model="globalForm.defaultSort">
                  <el-option label="最新发布" value="newest" />
                  <el-option label="最多浏览" value="most_viewed" />
                  <el-option label="最多点赞" value="most_liked" />
                  <el-option label="最多评论" value="most_commented" />
                </el-select>
              </el-form-item>

              <el-form-item label="是否开启评论" prop="enableComments">
                <el-switch v-model="globalForm.enableComments" />
              </el-form-item>

              <el-form-item label="评论审核" prop="commentModeration">
                <el-switch v-model="globalForm.commentModeration" />
              </el-form-item>

              <el-form-item label="新用户注册验证邮箱" prop="requireEmailVerification">
                <el-switch v-model="globalForm.requireEmailVerification" />
              </el-form-item>

              <el-form-item label="是否允许注册" prop="allowRegistration">
                <el-switch v-model="globalForm.allowRegistration" />
              </el-form-item>

              <el-form-item label="允许上传的文件类型" prop="allowedFileTypes">
                <el-select
                  v-model="globalForm.allowedFileTypes"
                  multiple
                  placeholder="请选择允许上传的文件类型"
                >
                  <el-option label="图片 (jpg, jpeg, png)" value="image" />
                  <el-option label="文档 (pdf, doc, docx)" value="document" />
                  <el-option label="视频 (mp4, avi)" value="video" />
                  <el-option label="音频 (mp3, wav)" value="audio" />
                </el-select>
              </el-form-item>

              <el-form-item label="最大上传文件大小(MB)" prop="maxFileSize">
                <el-input-number v-model="globalForm.maxFileSize" :min="1" :max="50" />
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveGlobalSettings" :loading="submitting">
                  保存全局设置
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 用户注册设置 -->
          <el-tab-pane label="用户注册" name="registration">
            <el-form
              :model="registrationForm"
              :rules="registrationRules"
              ref="registrationFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="是否开放注册" prop="allowRegistration">
                <el-switch v-model="registrationForm.allowRegistration" />
              </el-form-item>

              <el-form-item label="注册验证方式" prop="registrationVerification">
                <el-select v-model="registrationForm.registrationVerification">
                  <el-option label="无验证" value="none" />
                  <el-option label="邮箱验证" value="email" />
                  <el-option label="验证码" value="captcha" />
                  <el-option label="邮箱和验证码" value="both" />
                </el-select>
              </el-form-item>

              <el-form-item label="启用验证码" prop="captchaEnabled">
                <el-switch v-model="registrationForm.captchaEnabled" />
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveRegistrationSettings" :loading="submitting">
                  保存设置
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 内容审核设置 -->
          <el-tab-pane label="内容审核" name="moderation">
            <el-form
              :model="moderationForm"
              :rules="moderationRules"
              ref="moderationFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="启用内容审核" prop="contentModeration">
                <el-switch v-model="moderationForm.contentModeration" />
              </el-form-item>

              <el-form-item label="自动过滤敏感词" prop="autoModeration">
                <el-switch v-model="moderationForm.autoModeration" />
              </el-form-item>

              <el-form-item label="敏感词列表" prop="sensitiveWords">
                <el-tag
                  v-for="(word, index) in moderationForm.sensitiveWords"
                  :key="index"
                  closable
                  @close="removeSensitiveWord(index)"
                  class="sensitive-word-tag"
                >
                  {{ word }}
                </el-tag>
                <el-input
                  v-if="inputVisible"
                  ref="sensitiveWordInput"
                  v-model="inputValue"
                  class="sensitive-word-input"
                  size="small"
                  @keyup.enter="addSensitiveWord"
                  @blur="addSensitiveWord"
                />
                <el-button v-else class="button-new-tag" size="small" @click="showInput">
                  + 添加敏感词
                </el-button>
              </el-form-item>

              <el-form-item label="审核规则" prop="moderationRules">
                <el-checkbox v-model="moderationForm.moderationRules.postModeration">
                  审核帖子
                </el-checkbox>
                <el-checkbox v-model="moderationForm.moderationRules.commentModeration">
                  审核评论
                </el-checkbox>
                <el-checkbox v-model="moderationForm.moderationRules.recipeModeration">
                  审核食谱
                </el-checkbox>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveModerationSettings" :loading="submitting">
                  保存设置
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 界面设置 -->
          <el-tab-pane label="界面设置" name="interface">
            <el-form
              :model="interfaceForm"
              :rules="interfaceRules"
              ref="interfaceFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="主题颜色" prop="themeColor">
                <el-color-picker v-model="interfaceForm.themeColor" show-alpha />
              </el-form-item>

              <el-form-item label="默认主题" prop="defaultTheme">
                <el-select v-model="interfaceForm.defaultTheme">
                  <el-option label="浅色模式" value="light" />
                  <el-option label="深色模式" value="dark" />
                  <el-option label="跟随系统" value="system" />
                </el-select>
              </el-form-item>

              <el-form-item label="字体大小" prop="fontSize">
                <el-select v-model="interfaceForm.fontSize">
                  <el-option label="小" value="small" />
                  <el-option label="中" value="medium" />
                  <el-option label="大" value="large" />
                </el-select>
              </el-form-item>

              <el-form-item label="自定义CSS" prop="customCss">
                <el-input
                  v-model="interfaceForm.customCss"
                  type="textarea"
                  :rows="6"
                  placeholder="请输入自定义CSS代码"
                />
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveInterfaceSettings" :loading="submitting">
                  保存设置
                </el-button>
                <el-button type="success" @click="previewTheme">
                  预览主题
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <!-- 系统维护设置 -->
          <el-tab-pane label="系统维护" name="maintenance">
            <el-form
              :model="maintenanceForm"
              :rules="maintenanceRules"
              ref="maintenanceFormRef"
              label-position="top"
              class="settings-form"
            >
              <el-form-item label="自动备份" prop="autoBackup">
                <el-switch v-model="maintenanceForm.autoBackup" />
              </el-form-item>

              <el-form-item label="备份频率" prop="backupFrequency">
                <el-select v-model="maintenanceForm.backupFrequency" :disabled="!maintenanceForm.autoBackup">
                  <el-option label="每天" value="daily" />
                  <el-option label="每周" value="weekly" />
                  <el-option label="每月" value="monthly" />
                </el-select>
              </el-form-item>

              <el-form-item label="备份保留天数" prop="backupRetention">
                <el-input-number
                  v-model="maintenanceForm.backupRetention"
                  :min="1"
                  :max="365"
                  :disabled="!maintenanceForm.autoBackup"
                />
              </el-form-item>

              <el-form-item label="上次备份时间">
                <span v-if="maintenanceForm.lastBackupTime">
                  {{ formatDateTime(maintenanceForm.lastBackupTime) }}
                </span>
                <span v-else>从未备份</span>
              </el-form-item>

              <el-form-item>
                <el-button type="primary" @click="saveMaintenanceSettings" :loading="submitting">
                  保存设置
                </el-button>
                <el-button type="success" @click="manualBackup" :loading="backupLoading">
                  立即备份
                </el-button>
              </el-form-item>

              <el-divider />

              <el-form-item label="自动清理缓存" prop="autoCacheClear">
                <el-switch v-model="maintenanceForm.autoCacheClear" />
              </el-form-item>

              <el-form-item label="清理频率" prop="cacheClearFrequency">
                <el-select v-model="maintenanceForm.cacheClearFrequency" :disabled="!maintenanceForm.autoCacheClear">
                  <el-option label="每天" value="daily" />
                  <el-option label="每周" value="weekly" />
                  <el-option label="每月" value="monthly" />
                </el-select>
              </el-form-item>

              <el-form-item label="上次清理时间">
                <span v-if="maintenanceForm.lastCacheClearTime">
                  {{ formatDateTime(maintenanceForm.lastCacheClearTime) }}
                </span>
                <span v-else>从未清理</span>
              </el-form-item>

              <el-form-item>
                <el-button type="warning" @click="clearCache" :loading="cacheClearLoading">
                  立即清理缓存
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-card>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, onMounted, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import api from '../../utils/axios';
import { API_URL } from '../../config';
import { getImageUrl } from '../../utils/imageUtils';
import { applyThemeSettings } from '../../utils/themeUtils';
import { useThemeStore } from '../../stores/theme';

export default defineComponent({
  name: 'AdminSettings',
  components: {
    Plus
  },
  setup() {
    // 状态
    const loading = ref(false);
    const submitting = ref(false);
    const backupLoading = ref(false);
    const cacheClearLoading = ref(false);
    const activeTab = ref('basic');
    const basicFormRef = ref(null);
    const contactFormRef = ref(null);
    const socialFormRef = ref(null);
    const globalFormRef = ref(null);
    const registrationFormRef = ref(null);
    const moderationFormRef = ref(null);
    const interfaceFormRef = ref(null);
    const maintenanceFormRef = ref(null);
    const themeStore = useThemeStore();

    // 敏感词输入状态
    const inputVisible = ref(false);
    const inputValue = ref('');
    const sensitiveWordInput = ref(null);

    // 配置API基础URL
    const apiUrl = computed(() => API_URL);

    // 上传头信息
    const uploadHeaders = computed(() => {
      return {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      };
    });

    // 基本信息表单
    const basicForm = reactive({
      siteName: '',
      siteSlogan: '',
      siteDescription: '',
      siteKeywords: '',
      siteLogo: '',
      siteFavicon: ''
    });

    // 联系方式表单
    const contactForm = reactive({
      contactEmail: '',
      contactPhone: '',
      contactAddress: '',
      workingHours: '',
      customerServiceQQ: '',
      wechatPublic: '',
      wechatQRCode: ''
    });

    // 社交媒体表单
    const socialForm = reactive({
      weibo: '',
      zhihu: '',
      douyin: '',
      miniProgramCode: ''
    });

    // 全局设置表单
    const globalForm = reactive({
      pageSize: 10,
      defaultSort: 'newest',
      enableComments: true,
      commentModeration: false,
      requireEmailVerification: true,
      allowRegistration: true,
      allowedFileTypes: ['image', 'document', 'video'],
      maxFileSize: 10
    });

    // 用户注册表单
    const registrationForm = reactive({
      allowRegistration: true,
      registrationVerification: 'email',
      captchaEnabled: false
    });

    // 内容审核表单
    const moderationForm = reactive({
      contentModeration: false,
      autoModeration: false,
      sensitiveWords: [],
      moderationRules: {
        postModeration: false,
        commentModeration: true,
        recipeModeration: false
      }
    });

    // 界面设置表单
    const interfaceForm = reactive({
      themeColor: '#ff6b6b',
      defaultTheme: 'system',
      fontSize: 'medium',
      customCss: ''
    });

    // 系统维护表单
    const maintenanceForm = reactive({
      autoBackup: false,
      backupFrequency: 'weekly',
      backupRetention: 30,
      lastBackupTime: null,
      autoCacheClear: false,
      cacheClearFrequency: 'weekly',
      lastCacheClearTime: null
    });

    // 表单验证规则
    const basicRules = {
      siteName: [
        { required: true, message: '请输入网站名称', trigger: 'blur' }
      ],
      siteDescription: [
        { required: true, message: '请输入网站描述', trigger: 'blur' }
      ]
    };

    const contactRules = {
      contactEmail: [
        { required: true, message: '请输入联系邮箱', trigger: 'blur' },
        { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
      ]
    };

    const globalRules = {
      pageSize: [
        { required: true, message: '请输入每页显示数量', trigger: 'blur' }
      ],
      maxFileSize: [
        { required: true, message: '请输入最大上传文件大小', trigger: 'blur' }
      ]
    };

    const registrationRules = {
      allowRegistration: [
        { required: true, message: '请选择是否开放注册', trigger: 'change' }
      ],
      registrationVerification: [
        { required: true, message: '请选择注册验证方式', trigger: 'change' }
      ]
    };

    const moderationRules = {
      contentModeration: [
        { required: true, message: '请选择是否启用内容审核', trigger: 'change' }
      ]
    };

    const interfaceRules = {
      themeColor: [
        { required: true, message: '请选择主题颜色', trigger: 'change' }
      ],
      defaultTheme: [
        { required: true, message: '请选择默认主题', trigger: 'change' }
      ],
      fontSize: [
        { required: true, message: '请选择字体大小', trigger: 'change' }
      ]
    };

    const maintenanceRules = {
      backupFrequency: [
        { required: true, message: '请选择备份频率', trigger: 'change' }
      ],
      backupRetention: [
        { required: true, message: '请设置备份保留天数', trigger: 'blur' }
      ],
      cacheClearFrequency: [
        { required: true, message: '请选择缓存清理频率', trigger: 'change' }
      ]
    };

    // 获取网站设置
    const fetchSettings = async () => {
      loading.value = true;

      try {
        const response = await api.get('/admin/settings');
        const settings = response.data.settings;

        // 更新表单数据
        Object.assign(basicForm, {
          siteName: settings.siteName || '',
          siteSlogan: settings.siteSlogan || '',
          siteDescription: settings.siteDescription || '',
          siteKeywords: settings.siteKeywords || '',
          siteLogo: settings.siteLogo || '',
          siteFavicon: settings.siteFavicon || ''
        });

        Object.assign(contactForm, {
          contactEmail: settings.contactEmail || '',
          contactPhone: settings.contactPhone || '',
          contactAddress: settings.contactAddress || '',
          workingHours: settings.workingHours || '',
          customerServiceQQ: settings.customerServiceQQ || '',
          wechatPublic: settings.wechatPublic || '',
          wechatQRCode: settings.wechatQRCode || ''
        });

        Object.assign(socialForm, {
          weibo: settings.weibo || '',
          zhihu: settings.zhihu || '',
          douyin: settings.douyin || '',
          miniProgramCode: settings.miniProgramCode || ''
        });

        Object.assign(globalForm, {
          pageSize: settings.pageSize || 10,
          defaultSort: settings.defaultSort || 'newest',
          enableComments: settings.enableComments !== false,
          commentModeration: settings.commentModeration === true,
          requireEmailVerification: settings.requireEmailVerification !== false,
          allowRegistration: settings.allowRegistration !== false,
          allowedFileTypes: settings.allowedFileTypes || ['image', 'document', 'video'],
          maxFileSize: settings.maxFileSize || 10
        });

        // 更新用户注册表单
        Object.assign(registrationForm, {
          allowRegistration: settings.allowRegistration !== false,
          registrationVerification: settings.registrationVerification || 'email',
          captchaEnabled: settings.captchaEnabled === true
        });

        // 更新内容审核表单
        Object.assign(moderationForm, {
          contentModeration: settings.contentModeration === true,
          autoModeration: settings.autoModeration === true,
          sensitiveWords: settings.sensitiveWords || [],
          moderationRules: settings.moderationRules || {
            postModeration: false,
            commentModeration: true,
            recipeModeration: false
          }
        });

        // 更新界面设置表单
        Object.assign(interfaceForm, {
          themeColor: settings.themeColor || '#ff6b6b',
          defaultTheme: settings.defaultTheme || 'system',
          fontSize: settings.fontSize || 'medium',
          customCss: settings.customCss || ''
        });

        // 更新系统维护表单
        Object.assign(maintenanceForm, {
          autoBackup: settings.autoBackup === true,
          backupFrequency: settings.backupFrequency || 'weekly',
          backupRetention: settings.backupRetention || 30,
          lastBackupTime: settings.lastBackupTime,
          autoCacheClear: settings.autoCacheClear === true,
          cacheClearFrequency: settings.cacheClearFrequency || 'weekly',
          lastCacheClearTime: settings.lastCacheClearTime
        });
      } catch (error) {
        console.error('获取网站设置失败:', error);
        ElMessage.error('获取网站设置失败，请稍后再试');
      } finally {
        loading.value = false;
      }
    };

    // 保存基本信息设置
    const saveBasicSettings = async () => {
      console.log('开始保存基本信息设置');
      console.log('表单数据:', JSON.stringify(basicForm));

      try {
        console.log('开始验证表单');
        if (!basicFormRef.value) {
          console.error('basicFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await basicFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(basicForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '基本信息设置已保存');
      } catch (error) {
        console.error('保存基本信息设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存基本信息设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 保存联系方式设置
    const saveContactSettings = async () => {
      console.log('开始保存联系方式设置');
      console.log('表单数据:', JSON.stringify(contactForm));

      try {
        console.log('开始验证表单');
        if (!contactFormRef.value) {
          console.error('contactFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await contactFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(contactForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '联系方式设置已保存');
      } catch (error) {
        console.error('保存联系方式设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存联系方式设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 保存社交媒体设置
    const saveSocialSettings = async () => {
      console.log('开始保存社交媒体设置');
      console.log('表单数据:', JSON.stringify(socialForm));

      try {
        console.log('开始验证表单');
        if (!socialFormRef.value) {
          console.warn('socialFormRef 未初始化，跳过验证');
        } else {
          const valid = await socialFormRef.value.validate().catch(err => {
            console.error('表单验证失败:', err);
            return false;
          });

          if (!valid) {
            console.error('表单验证失败');
            ElMessage.error('表单验证失败，请检查输入');
            return;
          }

          console.log('表单验证通过');
        }

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(socialForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '社交媒体设置已保存');
      } catch (error) {
        console.error('保存社交媒体设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存社交媒体设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 保存全局设置
    const saveGlobalSettings = async () => {
      console.log('开始保存全局设置');
      console.log('表单数据:', JSON.stringify(globalForm));

      try {
        console.log('开始验证表单');
        if (!globalFormRef.value) {
          console.error('globalFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await globalFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(globalForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '全局设置已保存');
      } catch (error) {
        console.error('保存全局设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存全局设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 获取图片URL - 使用utils/imageUtils中的统一实现
    const getImageUrlHandler = (image) => {
      return getImageUrl(image, false); // 不需要调试日志
    };

    // 上传LOGO前的检查
    const beforeLogoUpload = (file) => {
      const isImage = ['image/png', 'image/jpeg', 'image/gif'].includes(file.type);
      const isLt2M = file.size / 1024 / 1024 < 2;

      if (!isImage) {
        ElMessage.error('上传LOGO只能是图片格式!');
        return false;
      }

      if (!isLt2M) {
        ElMessage.error('上传LOGO大小不能超过2MB!');
        return false;
      }

      return true;
    };

    // 上传LOGO成功回调
    const handleLogoSuccess = (response) => {
      basicForm.siteLogo = response.data.path;
      ElMessage.success('LOGO上传成功');
    };

    // 删除LOGO
    const removeLogo = () => {
      basicForm.siteLogo = '';
    };

    // 上传网站图标前的检查
    const beforeFaviconUpload = (file) => {
      const isImage = ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon'].includes(file.type);
      const isLt1M = file.size / 1024 / 1024 < 1;

      if (!isImage) {
        ElMessage.error('上传图标只能是PNG或ICO格式!');
        return false;
      }

      if (!isLt1M) {
        ElMessage.error('上传图标大小不能超过1MB!');
        return false;
      }

      return true;
    };

    // 上传网站图标成功回调
    const handleFaviconSuccess = (response) => {
      basicForm.siteFavicon = response.data.path;
      ElMessage.success('网站图标上传成功');
    };

    // 删除网站图标
    const removeFavicon = () => {
      basicForm.siteFavicon = '';
    };

    // 上传二维码前的检查
    const beforeQRCodeUpload = (file) => {
      const isImage = ['image/png', 'image/jpeg'].includes(file.type);
      const isLt1M = file.size / 1024 / 1024 < 1;

      if (!isImage) {
        ElMessage.error('上传二维码只能是PNG或JPG格式!');
        return false;
      }

      if (!isLt1M) {
        ElMessage.error('上传二维码大小不能超过1MB!');
        return false;
      }

      return true;
    };

    // 上传微信二维码成功回调
    const handleQRCodeSuccess = (response) => {
      contactForm.wechatQRCode = response.data.path;
      ElMessage.success('微信二维码上传成功');
    };

    // 删除微信二维码
    const removeQRCode = () => {
      contactForm.wechatQRCode = '';
    };

    // 上传小程序码成功回调
    const handleMiniProgramCodeSuccess = (response) => {
      socialForm.miniProgramCode = response.data.path;
      ElMessage.success('小程序码上传成功');
    };

    // 删除小程序码
    const removeMiniProgramCode = () => {
      socialForm.miniProgramCode = '';
    };

    // 保存用户注册设置
    const saveRegistrationSettings = async () => {
      console.log('开始保存用户注册设置');
      console.log('表单数据:', JSON.stringify(registrationForm));

      try {
        console.log('开始验证表单');
        if (!registrationFormRef.value) {
          console.error('registrationFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await registrationFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(registrationForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '用户注册设置已保存');
      } catch (error) {
        console.error('保存用户注册设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存用户注册设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 保存内容审核设置
    const saveModerationSettings = async () => {
      console.log('开始保存内容审核设置');
      console.log('表单数据:', JSON.stringify(moderationForm));

      try {
        console.log('开始验证表单');
        if (!moderationFormRef.value) {
          console.error('moderationFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await moderationFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(moderationForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '内容审核设置已保存');
      } catch (error) {
        console.error('保存内容审核设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存内容审核设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 保存界面设置
    const saveInterfaceSettings = async () => {
      console.log('开始保存界面设置');
      console.log('表单数据:', JSON.stringify(interfaceForm));

      try {
        console.log('开始验证表单');
        if (!interfaceFormRef.value) {
          console.error('interfaceFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await interfaceFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(interfaceForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        // 应用主题设置
        console.log('应用主题设置');
        applyThemeSettings(interfaceForm);

        // 更新主题存储
        if (interfaceForm.defaultTheme !== 'system') {
          console.log('更新主题存储:', interfaceForm.defaultTheme);
          themeStore.setTheme(interfaceForm.defaultTheme);
        }

        ElMessage.success(response.data.message || '界面设置已保存');
      } catch (error) {
        console.error('保存界面设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存界面设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 预览主题
    const previewTheme = () => {
      // 临时应用主题设置，不保存到数据库
      applyThemeSettings(interfaceForm);
      ElMessage.success('主题预览已应用，保存设置后将永久生效');
    };

    // 保存系统维护设置
    const saveMaintenanceSettings = async () => {
      console.log('开始保存系统维护设置');
      console.log('表单数据:', JSON.stringify(maintenanceForm));

      try {
        console.log('开始验证表单');
        if (!maintenanceFormRef.value) {
          console.error('maintenanceFormRef 未初始化');
          ElMessage.error('表单引用未初始化，请刷新页面重试');
          return;
        }

        const valid = await maintenanceFormRef.value.validate().catch(err => {
          console.error('表单验证失败:', err);
          return false;
        });

        if (!valid) {
          console.error('表单验证失败');
          ElMessage.error('表单验证失败，请检查输入');
          return;
        }

        console.log('表单验证通过');

        submitting.value = true;
        console.log('发送请求到:', '/admin/settings');

        // 创建一个新对象，避免引用问题
        const formData = JSON.parse(JSON.stringify(maintenanceForm));
        console.log('发送的数据:', formData);

        const response = await api.put('/admin/settings', formData);
        console.log('请求成功，响应:', response.data);

        ElMessage.success(response.data.message || '系统维护设置已保存');
      } catch (error) {
        console.error('保存系统维护设置失败:', error);
        if (error.response) {
          console.error('错误响应:', error.response.data);
          console.error('状态码:', error.response.status);
        }
        ElMessage.error('保存系统维护设置失败，请稍后再试');
      } finally {
        submitting.value = false;
      }
    };

    // 手动备份
    const manualBackup = async () => {
      try {
        backupLoading.value = true;

        const response = await api.post('/api/admin/backup');

        ElMessage.success(response.data.message || '数据库备份成功');

        // 更新最后备份时间
        maintenanceForm.lastBackupTime = new Date();
      } catch (error) {
        console.error('数据库备份失败:', error);
        ElMessage.error('数据库备份失败，请稍后再试');
      } finally {
        backupLoading.value = false;
      }
    };

    // 清理缓存
    const clearCache = async () => {
      try {
        cacheClearLoading.value = true;

        const response = await api.post('/api/admin/clear-cache');

        ElMessage.success(response.data.message || '缓存清理成功');

        // 更新最后清理时间
        maintenanceForm.lastCacheClearTime = new Date();
      } catch (error) {
        console.error('缓存清理失败:', error);
        ElMessage.error('缓存清理失败，请稍后再试');
      } finally {
        cacheClearLoading.value = false;
      }
    };

    // 敏感词相关方法
    const showInput = () => {
      inputVisible.value = true;
      nextTick(() => {
        sensitiveWordInput.value.focus();
      });
    };

    const addSensitiveWord = () => {
      if (inputValue.value) {
        if (!moderationForm.sensitiveWords.includes(inputValue.value)) {
          moderationForm.sensitiveWords.push(inputValue.value);
        }
        inputVisible.value = false;
        inputValue.value = '';
      }
    };

    const removeSensitiveWord = (index) => {
      moderationForm.sensitiveWords.splice(index, 1);
    };

    // 格式化日期时间
    const formatDateTime = (dateTime) => {
      if (!dateTime) return '';

      const date = new Date(dateTime);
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
      fetchSettings();

      // 确保表单引用初始化
      nextTick(() => {
        console.log('表单引用状态:');
        console.log('basicFormRef:', basicFormRef.value ? '已初始化' : '未初始化');
        console.log('contactFormRef:', contactFormRef.value ? '已初始化' : '未初始化');
        console.log('socialFormRef:', socialFormRef.value ? '已初始化' : '未初始化');
        console.log('globalFormRef:', globalFormRef.value ? '已初始化' : '未初始化');
        console.log('registrationFormRef:', registrationFormRef.value ? '已初始化' : '未初始化');
        console.log('moderationFormRef:', moderationFormRef.value ? '已初始化' : '未初始化');
        console.log('interfaceFormRef:', interfaceFormRef.value ? '已初始化' : '未初始化');
        console.log('maintenanceFormRef:', maintenanceFormRef.value ? '已初始化' : '未初始化');
      });
    });

    return {
      loading,
      submitting,
      backupLoading,
      cacheClearLoading,
      activeTab,
      basicFormRef,
      contactFormRef,
      socialFormRef,
      globalFormRef,
      registrationFormRef,
      moderationFormRef,
      interfaceFormRef,
      maintenanceFormRef,
      basicForm,
      contactForm,
      socialForm,
      globalForm,
      registrationForm,
      moderationForm,
      interfaceForm,
      maintenanceForm,
      basicRules,
      contactRules,
      globalRules,
      registrationRules,
      moderationRules,
      interfaceRules,
      maintenanceRules,
      apiUrl,
      uploadHeaders,
      saveBasicSettings,
      saveContactSettings,
      saveSocialSettings,
      saveGlobalSettings,
      saveRegistrationSettings,
      saveModerationSettings,
      saveInterfaceSettings,
      saveMaintenanceSettings,
      previewTheme,
      manualBackup,
      clearCache,
      getImageUrl: getImageUrlHandler,
      beforeLogoUpload,
      handleLogoSuccess,
      removeLogo,
      beforeFaviconUpload,
      handleFaviconSuccess,
      removeFavicon,
      beforeQRCodeUpload,
      handleQRCodeSuccess,
      removeQRCode,
      handleMiniProgramCodeSuccess,
      removeMiniProgramCode,
      inputVisible,
      inputValue,
      sensitiveWordInput,
      showInput,
      addSensitiveWord,
      removeSensitiveWord,
      formatDateTime
    };
  }
});
</script>

<style scoped>
.admin-settings {
  padding: 20px 0;
}

.page-title {
  margin-bottom: 24px;
  font-size: 24px;
  font-weight: 500;
  color: var(--color-text-primary);
}

.settings-card {
  margin-bottom: 20px;
}

.settings-form {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px 0;
}

.logo-upload,
.favicon-upload,
.qrcode-upload {
  display: flex;
  align-items: flex-start;
  gap: 20px;
}

.avatar-uploader {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  overflow: hidden;
  position: relative;
}

.avatar-uploader:hover {
  border-color: var(--el-color-primary);
}

.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-image {
  width: 200px;
  height: 60px;
  object-fit: contain;
}

.favicon-image {
  width: 32px;
  height: 32px;
  display: block;
}

.qrcode-image {
  width: 150px;
  height: 150px;
  object-fit: contain;
}

.logo-tip,
.favicon-tip,
.qrcode-tip {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tip-text {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.sensitive-word-tag {
  margin-right: 10px;
  margin-bottom: 10px;
}

.sensitive-word-input {
  width: 200px;
  margin-right: 10px;
  vertical-align: bottom;
}

.button-new-tag {
  margin-bottom: 10px;
}

@media (max-width: 768px) {
  .settings-form {
    max-width: 100%;
  }

  .upload-container {
    flex-direction: column;
    align-items: flex-start;
  }

  .image-preview {
    margin-bottom: 10px;
  }
}
</style>