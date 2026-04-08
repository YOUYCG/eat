<template>
  <div class="recipe-form-container">
    <el-form
      ref="recipeForm"
      :model="recipeData"
      :rules="formRules"
      label-position="top"
      class="recipe-form"
      :disabled="disabled"
    >
      <!-- 基本信息 -->
      <div class="form-section">
        <h3 class="section-title">基本信息</h3>

        <el-form-item label="食谱名称" prop="name">
          <el-input
            v-model="recipeData.name"
            placeholder="请输入食谱名称（2-50个字符）"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="食谱分类" prop="categories">
          <el-select
            v-model="recipeData.categories"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="请选择或输入食谱分类"
            style="width: 100%"
          >
            <el-option-group
              v-for="group in categoryGroups"
              :key="group.label"
              :label="group.label"
            >
              <el-option
                v-for="category in group.options"
                :key="category"
                :label="category"
                :value="category"
              />
            </el-option-group>
          </el-select>
          <div class="form-tip">
            选择或创建适合您食谱的分类，可以多选。如果没有合适的分类，可以输入自定义分类。
          </div>
        </el-form-item>

        <el-form-item label="烹饪难度" prop="difficulty">
          <el-select v-model="recipeData.difficulty" placeholder="请选择烹饪难度" style="width: 100%">
            <el-option
              v-for="item in difficultyOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="烹饪时间（分钟）" prop="cookingTime">
          <el-input-number v-model="recipeData.cookingTime" :min="5" :max="300" style="width: 100%" />
        </el-form-item>

        <el-form-item label="食谱简介" prop="description">
          <el-input
            v-model="recipeData.description"
            type="textarea"
            placeholder="简单描述一下这道美食（10-200个字符）"
            :rows="3"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </div>

      <!-- 食谱图片 -->
      <div class="form-section">
        <h3 class="section-title">食谱图片</h3>
        <el-form-item prop="image">
          <el-upload
            ref="uploadRef"
            class="recipe-image-uploader"
            action="#"
            :auto-upload="false"
            :show-file-list="true"
            :on-change="handleImageChange"
            :before-upload="validateImage"
            :limit="1"
            :file-list="imageList"
            accept="image/jpeg,image/png,image/jpg"
            drag
          >
            <div v-if="!imageList.length" class="upload-area">
              <el-icon class="upload-icon"><upload-filled /></el-icon>
              <div class="upload-text">点击或拖拽上传成品图</div>
              <div class="upload-hint">建议上传清晰、美观的成品图，展示最终效果</div>
            </div>
            <template #tip>
              <div class="upload-tip">
                <el-icon><info-filled /></el-icon>
                请上传一张成品图，清晰展示最终效果 (JPG/PNG格式，最大5MB)
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </div>

      <!-- 食材列表 -->
      <div class="form-section">
        <h3 class="section-title">食材清单</h3>
        <div v-for="(ingredient, index) in recipeData.ingredients" :key="index" class="ingredient-item">
          <el-row :gutter="10">
            <el-col :span="10">
              <el-form-item
                :prop="`ingredients.${index}.name`"
                :rules="[{ required: true, message: '请输入食材名称', trigger: 'blur' }]"
              >
                <el-input
                  v-model="ingredient.name"
                  placeholder="食材名称"
                  maxlength="20"
                />
              </el-form-item>
            </el-col>
            <el-col :span="10">
              <el-form-item
                :prop="`ingredients.${index}.amount`"
                :rules="[{ required: true, message: '请输入食材用量', trigger: 'blur' }]"
              >
                <el-input
                  v-model="ingredient.amount"
                  placeholder="用量（如100克、2个）"
                  maxlength="20"
                />
              </el-form-item>
            </el-col>
            <el-col :span="4" class="action-col">
              <el-button
                type="danger"
                circle
                @click="removeIngredient(index)"
                :disabled="recipeData.ingredients.length <= 1"
              >
                <el-icon><delete /></el-icon>
              </el-button>
            </el-col>
          </el-row>
        </div>

        <el-button type="primary" plain @click="addIngredient" class="add-btn">
          <el-icon><plus /></el-icon>
          添加食材
        </el-button>
      </div>

      <!-- 烹饪步骤 -->
      <div class="form-section">
        <h3 class="section-title">烹饪步骤</h3>
        <div v-for="(step, index) in recipeData.steps" :key="index" class="step-item">
          <div class="step-header">
            <div class="step-number">步骤 {{ index + 1 }}</div>
            <el-button
              type="danger"
              circle
              size="small"
              @click="removeStep(index)"
              :disabled="recipeData.steps.length <= 1"
            >
              <el-icon><delete /></el-icon>
            </el-button>
          </div>

          <el-form-item
            :prop="`steps.${index}.description`"
            :rules="[{ required: true, message: '请输入步骤描述', trigger: 'blur' }]"
          >
            <el-input
              v-model="step.description"
              type="textarea"
              placeholder="详细描述这个步骤..."
              :rows="2"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <el-form-item class="step-image-upload">
            <el-upload
              action="#"
              list-type="picture-card"
              :auto-upload="false"
              :on-change="(file, fileList) => handleStepImageChange(index, file, fileList)"
              :before-upload="validateImage"
              :limit="1"
              :file-list="step.imageFile ? [step.imageFile] : []"
            >
              <div class="step-upload-area">
                <el-icon class="step-upload-icon"><plus /></el-icon>
                <div class="step-upload-text">步骤图片</div>
              </div>
              <template #tip>
                <div class="upload-tip">
                  <el-icon><info-filled /></el-icon>
                  可选：上传此步骤的图片 (JPG/PNG格式，最大5MB)
                </div>
              </template>
            </el-upload>
          </el-form-item>
        </div>

        <el-button type="primary" plain @click="addStep" class="add-btn">
          <el-icon><plus /></el-icon>
          添加步骤
        </el-button>
      </div>

      <!-- 烹饪小贴士 -->
      <div class="form-section">
        <h3 class="section-title">烹饪小贴士 (可选)</h3>
        <el-form-item prop="tips">
          <el-input
            v-model="recipeData.tips"
            type="textarea"
            placeholder="分享一些烹饪技巧或注意事项..."
            :rows="3"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </div>

      <!-- 按钮区域 -->
      <div class="form-actions">
        <slot name="actions"></slot>
      </div>
    </el-form>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, onMounted, watch } from 'vue';
import { Plus, Delete, UploadFilled, InfoFilled } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

export default defineComponent({
  name: 'RecipeForm',
  components: {
    Plus,
    Delete,
    UploadFilled,
    InfoFilled
  },
  props: {
    initialData: {
      type: Object,
      default: () => ({
        name: '',
        description: '',
        categories: [],
        difficulty: '轻松上手',
        cookingTime: 30,
        ingredients: [{ name: '', amount: '' }],
        steps: [{ description: '', image: '', imageFile: null }],
        tips: '',
        image: ''
      })
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  emits: ['form-validate', 'form-reset', 'form-change'],
  setup(props, { emit }) {
    const recipeForm = ref(null);
    const uploadRef = ref(null);
    const imageList = ref([]);

    // 食谱数据
    const recipeData = reactive({
      name: '',
      description: '',
      categories: [],
      difficulty: '轻松上手',
      cookingTime: 30,
      ingredients: [{ name: '', amount: '' }],
      steps: [{ description: '', image: '', imageFile: null }],
      tips: '',
      image: ''
    });

    // 分类选项（分组）
    const categoryGroups = [
      {
        label: '菜品类型',
        options: ['素菜', '荤菜', '水产', '早餐', '主食', '汤与粥', '饮料', '甜品', '酱料']
      },
      {
        label: '烹饪方式',
        options: ['炒菜', '蒸菜', '煮菜', '烤菜', '煎炸', '凉拌', '卤菜', '烘焙']
      },
      {
        label: '菜系',
        options: ['川菜', '粤菜', '湘菜', '鲁菜', '苏菜', '浙菜', '闽菜', '徽菜']
      },
      {
        label: '场合',
        options: ['家常菜', '宴客菜', '下酒菜', '便当', '快手菜', '儿童餐']
      },
      {
        label: '特殊饮食',
        options: ['低脂', '低糖', '高蛋白', '无麸质', '素食', '纯素']
      }
    ];

    // 扁平化分类选项（用于兼容性）
    const categoryOptions = categoryGroups.reduce((acc, group) => {
      return acc.concat(group.options);
    }, []);

    // 难度选项
    const difficultyOptions = [
      { value: '轻松上手', label: '轻松上手' },
      { value: '小试牛刀', label: '小试牛刀' },
      { value: '得心应手', label: '得心应手' },
      { value: '大展身手', label: '大展身手' },
      { value: '大厨之道', label: '大厨之道' }
    ];

    // 监听表单变化，通知父组件
    watch(() => recipeData, () => {
      emit('form-change', recipeData);
    }, { deep: true });

    // 表单验证规则
    const formRules = {
      name: [
        { required: true, message: '请输入食谱名称', trigger: 'blur' },
        { min: 2, max: 50, message: '名称长度应为2-50个字符', trigger: 'blur' }
      ],
      categories: [
        { required: true, message: '请选择至少一个分类', trigger: 'change' },
        { type: 'array', min: 1, message: '请选择至少一个分类', trigger: 'change' }
      ],
      difficulty: [
        { required: true, message: '请选择烹饪难度', trigger: 'change' }
      ],
      cookingTime: [
        { required: true, message: '请输入烹饪时间', trigger: 'blur' },
        { type: 'number', min: 5, max: 300, message: '烹饪时间应为5-300分钟', trigger: 'blur' }
      ],
      description: [
        { required: true, message: '请输入食谱简介', trigger: 'blur' },
        { min: 10, max: 200, message: '简介长度应为10-200个字符', trigger: 'blur' }
      ],
      image: [
        { required: true, message: '请上传食谱成品图', trigger: 'change' }
      ]
    };

    // 初始化数据
    onMounted(() => {
      if (props.initialData) {
        Object.assign(recipeData, props.initialData);

        // 处理现有图片
        if (props.initialData.image) {
          recipeData.image = props.initialData.image;

          // 如果是编辑模式，显示已有图片
          if (typeof props.initialData.image === 'string') {
            imageList.value = [
              {
                name: '现有图片',
                url: props.initialData.image
              }
            ];
          }
        }

        // 确保至少有一个食材和一个步骤
        if (!recipeData.ingredients || recipeData.ingredients.length === 0) {
          recipeData.ingredients = [{ name: '', amount: '' }];
        }

        if (!recipeData.steps || recipeData.steps.length === 0) {
          recipeData.steps = [{ description: '', image: '', imageFile: null }];
        }

        // 处理现有步骤图片
        recipeData.steps.forEach(step => {
          if (step.image && typeof step.image === 'string') {
            step.imageFile = {
              name: '现有步骤图片',
              url: step.image
            };
          }
        });
      }
    });

    // 验证图片
    const validateImage = (file) => {
      const isImage = file.type === 'image/jpeg' ||
                     file.type === 'image/png' ||
                     file.type === 'image/jpg';

      const isLt5M = file.size / 1024 / 1024 < 5;

      if (!isImage) {
        ElMessage.error('只能上传JPG或PNG格式的图片！');
        return false;
      }

      if (!isLt5M) {
        ElMessage.error('图片大小不能超过5MB！');
        return false;
      }

      return true;
    };

    // 处理主图片更改
    const handleImageChange = (file, fileList) => {
      imageList.value = fileList;

      if (fileList.length > 0) {
        recipeData.image = file.raw;
      } else {
        recipeData.image = '';
      }
    };

    // 处理步骤图片更改
    const handleStepImageChange = (stepIndex, file, fileList) => {
      if (fileList.length > 0) {
        recipeData.steps[stepIndex].imageFile = file;
        recipeData.steps[stepIndex].image = file.raw;
      } else {
        recipeData.steps[stepIndex].imageFile = null;
        recipeData.steps[stepIndex].image = '';
      }
    };

    // 添加食材
    const addIngredient = () => {
      recipeData.ingredients.push({ name: '', amount: '' });
    };

    // 移除食材
    const removeIngredient = (index) => {
      if (recipeData.ingredients.length > 1) {
        recipeData.ingredients.splice(index, 1);
      }
    };

    // 添加步骤
    const addStep = () => {
      recipeData.steps.push({ description: '', image: '', imageFile: null });
    };

    // 移除步骤
    const removeStep = (index) => {
      if (recipeData.steps.length > 1) {
        recipeData.steps.splice(index, 1);
      }
    };

    // 验证表单
    const validate = () => {
      return new Promise((resolve, reject) => {
        recipeForm.value.validate((valid) => {
          if (valid) {
            const formData = prepareFormData();
            emit('form-validate', formData);
            resolve(formData);
          } else {
            emit('form-validate', false);
            reject('请完善表单信息');
          }
        });
      });
    };

    // 准备提交的表单数据
    const prepareFormData = () => {
      const formData = new FormData();

      // 添加基本信息
      formData.append('name', recipeData.name);
      formData.append('description', recipeData.description);
      formData.append('difficulty', recipeData.difficulty);
      formData.append('cookingTime', recipeData.cookingTime);

      if (recipeData.tips) {
        formData.append('tips', recipeData.tips);
      }

      // 添加分类（转为JSON字符串）
      formData.append('categories', JSON.stringify(recipeData.categories));

      // 添加食材（转为JSON字符串）
      const ingredientsData = recipeData.ingredients.filter(i => i.name && i.amount);
      formData.append('ingredients', JSON.stringify(ingredientsData));

      // 添加步骤
      const stepsData = recipeData.steps
        .filter(s => s.description)
        .map(s => ({
          description: s.description
        }));
      formData.append('steps', JSON.stringify(stepsData));

      // 添加主图片（如果是新上传的）
      if (recipeData.image && recipeData.image instanceof File) {
        formData.append('image', recipeData.image);
      }

      // 添加步骤图片（如果有）
      recipeData.steps.forEach((step, index) => {
        if (step.image && step.image instanceof File) {
          formData.append(`stepImages[${index}]`, step.image);
        }
      });

      return formData;
    };

    // 重置表单
    const resetForm = () => {
      recipeForm.value.resetFields();
      imageList.value = [];

      Object.assign(recipeData, {
        name: '',
        description: '',
        categories: [],
        difficulty: '轻松上手',
        cookingTime: 30,
        ingredients: [{ name: '', amount: '' }],
        steps: [{ description: '', image: '', imageFile: null }],
        tips: '',
        image: ''
      });

      emit('form-reset');
    };

    // 监听初始数据变化
    watch(() => props.initialData, (newVal) => {
      if (newVal) {
        Object.assign(recipeData, newVal);
      }
    }, { deep: true });

    return {
      recipeForm,
      uploadRef,
      recipeData,
      formRules,
      categoryOptions,
      difficultyOptions,
      imageList,
      validateImage,
      handleImageChange,
      handleStepImageChange,
      addIngredient,
      removeIngredient,
      addStep,
      removeStep,
      validate,
      resetForm
    };
  }
});
</script>

<style scoped>
.recipe-form-container {
  max-width: 900px;
  margin: 0 auto;
}

.recipe-form {
  margin-top: 20px;
}

.form-section {
  margin-bottom: 30px;
  padding: 20px;
  background-color: var(--color-background-soft);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 1.2rem;
  margin-top: 0;
  margin-bottom: 20px;
  color: var(--color-text-primary);
  padding-bottom: 10px;
  border-bottom: 1px solid var(--color-border);
}

.ingredient-item {
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--color-border-light);
}

.step-item {
  margin-bottom: 25px;
  padding: 15px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background-color: var(--color-background-mute);
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.step-number {
  font-weight: bold;
  color: var(--color-text-primary);
}

.action-col {
  display: flex;
  align-items: center;
  justify-content: center;
}

.add-btn {
  margin-top: 10px;
  width: 100%;
}

.recipe-image-uploader {
  width: 100%;
}

.upload-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 0;
  text-align: center;
}

.upload-icon {
  font-size: 48px;
  color: var(--el-color-primary);
  margin-bottom: 10px;
}

.upload-text {
  font-size: 16px;
  color: var(--color-text-primary);
  margin-bottom: 8px;
}

.upload-hint {
  font-size: 14px;
  color: var(--color-text-light);
}

.step-upload-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
}

.step-upload-icon {
  font-size: 24px;
  color: var(--el-color-primary);
  margin-bottom: 5px;
}

.step-upload-text {
  font-size: 12px;
  color: var(--color-text-light);
}

.upload-tip, .form-tip {
  font-size: 0.85rem;
  color: var(--color-text-light);
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.el-select-dropdown__item {
  padding: 0 12px;
}

.el-select-group__title {
  font-weight: bold;
  color: var(--color-text-primary);
  background-color: var(--color-background-soft);
  padding: 8px 12px;
  font-size: 0.9rem;
}

.el-select-group__wrap {
  margin-bottom: 8px;
}

.el-tag {
  margin-right: 4px;
  margin-bottom: 4px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 30px;
}

@media (max-width: 768px) {
  .form-section {
    padding: 15px;
  }

  .step-item {
    padding: 10px;
  }
}
</style>