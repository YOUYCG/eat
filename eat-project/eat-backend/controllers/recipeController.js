const Recipe = require('../models/Recipe');
const mongoose = require('mongoose');

// 添加全局变量存储最近推荐的菜品ID（按用户区分）
const recentRecommendations = new Map();
// 设置记住的推荐数量（增加到20个，确保有足够的历史记录）
const MAX_RECENT_RECOMMENDATIONS = 20;

// @desc    获取所有食谱
// @route   GET /api/recipes
// @access  Public
const getRecipes = async (req, res) => {
  try {
    console.log('获取食谱列表请求');
    console.log('请求参数:', req.query);

    const {
      // 兼容旧参数
      category,
      taste,
      difficulty: difficultyOld,
      maxTime,
      search,

      // 新参数
      query, // 搜索关键词
      categories, // 分类，逗号分隔
      ingredients, // 食材，逗号分隔
      difficulty, // 难度，逗号分隔
      tastes, // 口味，逗号分隔
      cookingTimeMin, // 最小烹饪时间
      cookingTimeMax, // 最大烹饪时间
      sortBy = 'createdAt', // 排序字段
      sortOrder = 'desc', // 排序方向

      page = 1,
      limit = 10
    } = req.query;

    // 验证参数
    const validatedPage = Math.max(1, parseInt(page) || 1);
    const validatedLimit = Math.min(50, Math.max(1, parseInt(limit) || 10));

    // 构建查询条件
    const queryObj = {};
    let hasFilters = false; // 标记是否有过滤条件

    // 处理搜索关键词 (优先使用 query，兼容 search)
    if (query || search) {
      const searchTerm = query || search;
      queryObj.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } }
      ];
      hasFilters = true;
      console.log('使用搜索关键词过滤:', searchTerm);
    }

    // 处理分类 (优先使用 categories，兼容 category)
    if (categories || category) {
      if (categories) {
        const categoryArray = categories.split(',').filter(c => c.trim());
        if (categoryArray.length > 0) {
          queryObj.categories = { $in: categoryArray };
          hasFilters = true;
          console.log('使用分类过滤:', categoryArray);
        }
      } else if (category) {
        queryObj.categories = { $in: [category] };
        hasFilters = true;
        console.log('使用单个分类过滤:', category);
      }
    }

    // 处理食材
    if (ingredients) {
      const ingredientArray = ingredients.split(',').filter(i => i.trim());
      if (ingredientArray.length > 0) {
        // 使用 $elemMatch 操作符进行更精确的匹配
        queryObj.ingredients = {
          $elemMatch: {
            name: { $in: ingredientArray }
          }
        };
        hasFilters = true;
        console.log('使用食材过滤:', ingredientArray);
      }
    }

    // 处理难度 (优先使用 difficulty，兼容 difficultyOld)
    if (difficulty || difficultyOld) {
      if (difficulty) {
        const difficultyArray = difficulty.split(',').filter(d => d.trim());
        if (difficultyArray.length > 0) {
          queryObj.difficulty = { $in: difficultyArray };
          hasFilters = true;
          console.log('使用难度过滤:', difficultyArray);
        }
      } else if (difficultyOld) {
        queryObj.difficulty = difficultyOld;
        hasFilters = true;
        console.log('使用单个难度过滤:', difficultyOld);
      }
    }

    // 处理口味 (优先使用 tastes，兼容 taste)
    if (tastes || taste) {
      if (tastes) {
        const tasteArray = tastes.split(',').filter(t => t.trim());
        if (tasteArray.length > 0) {
          queryObj.tastes = { $in: tasteArray };
          hasFilters = true;
          console.log('使用口味过滤:', tasteArray);
        }
      } else if (taste) {
        queryObj.tastes = { $in: [taste] };
        hasFilters = true;
        console.log('使用单个口味过滤:', taste);
      }
    }

    // 处理烹饪时间 (优先使用 cookingTimeMin/Max，兼容 maxTime)
    if (cookingTimeMin || cookingTimeMax || maxTime) {
      queryObj.cookingTime = {};
      hasFilters = true;

      if (cookingTimeMin) {
        queryObj.cookingTime.$gte = parseInt(cookingTimeMin);
        console.log('使用最小烹饪时间过滤:', cookingTimeMin);
      }

      if (cookingTimeMax) {
        queryObj.cookingTime.$lte = parseInt(cookingTimeMax);
        console.log('使用最大烹饪时间过滤:', cookingTimeMax);
      } else if (maxTime) {
        queryObj.cookingTime.$lte = parseInt(maxTime);
        console.log('使用最大烹饪时间过滤(旧):', maxTime);
      }
    }

    console.log('最终查询条件:', JSON.stringify(queryObj));
    console.log('是否有过滤条件:', hasFilters);

    // 构建排序条件
    const sort = {};
    // 支持的排序字段
    const validSortFields = ['createdAt', 'averageRating', 'cookingTime', 'name'];

    // 如果提供了有效的排序字段，则使用它，否则默认使用 createdAt
    const finalSortBy = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    sort[finalSortBy] = sortOrder === 'asc' ? 1 : -1;

    console.log('排序条件:', JSON.stringify(sort));

    // 计算分页
    const skip = (validatedPage - 1) * validatedLimit;

    // 执行查询
    const recipes = await Recipe.find(queryObj)
      .sort(sort)
      .skip(skip)
      .limit(validatedLimit);

    console.log(`找到 ${recipes.length} 个食谱`);

    // 记录查询结果的详细信息（仅在开发环境中）
    if (recipes.length > 0) {
      console.log('查询结果示例（第一个食谱）:');
      console.log(`- ID: ${recipes[0]._id}`);
      console.log(`- 名称: ${recipes[0].name}`);
      console.log(`- 分类: ${recipes[0].categories.join(', ')}`);
      console.log(`- 难度: ${recipes[0].difficulty}`);
      console.log(`- 口味: ${recipes[0].tastes.join(', ')}`);
      console.log(`- 烹饪时间: ${recipes[0].cookingTime}分钟`);

      // 记录食材信息
      if (recipes[0].ingredients && recipes[0].ingredients.length > 0) {
        console.log('- 食材:');
        recipes[0].ingredients.forEach(ing => {
          console.log(`  * ${ing.name}: ${ing.amount}`);
        });
      }
    }

    // 获取总数
    const total = await Recipe.countDocuments(queryObj);

    console.log(`总共 ${total} 个食谱`);

    res.json({
      recipes,
      page: validatedPage,
      pages: Math.ceil(total / validatedLimit),
      total
    });
  } catch (error) {
    console.error('获取食谱列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    获取单个食谱
// @route   GET /api/recipes/:id
// @access  Public
const getRecipeById = async (req, res) => {
  try {
    console.log(`获取食谱详情请求, ID: ${req.params.id}`);

    // 使用populate填充评价中的用户信息，只获取username字段
    const recipe = await Recipe.findById(req.params.id)
      .populate('ratings.user', 'username');

    if (recipe) {
      console.log(`找到食谱: ${recipe.name}`);

      // 添加后端步骤数据处理逻辑，确保数据格式正确
      if (recipe.steps && Array.isArray(recipe.steps)) {
        console.log('原始步骤数据类型:', typeof recipe.steps);
        console.log('原始步骤数据:', JSON.stringify(recipe.steps).substring(0, 100) + '...');

        // 确保步骤是字符串或包含description的对象
        recipe.steps = recipe.steps.map((step, index) => {
          // 如果步骤是字符串，直接返回
          if (typeof step === 'string') {
            return step;
          }
          // 如果是对象且有description字段，检查description是否有值
          else if (typeof step === 'object' && step.description && step.description.trim()) {
            return step;
          }
          // 如果是对象且没有description或description为空
          else if (typeof step === 'object') {
            // 特殊情况：检查是否有特殊的object格式（每个字符一个键）
            if (typeof step === 'object' && step.hasOwnProperty('0')) {
              // 尝试将数字索引的字符重组为字符串
              let reconstructedStep = '';
              let i = 0;
              while (step.hasOwnProperty(i.toString())) {
                reconstructedStep += step[i.toString()];
                i++;
              }

              // 如果重建成功，使用重建的字符串
              if (reconstructedStep) {
                console.log(`步骤${index + 1}重建成功:`, reconstructedStep);
                return reconstructedStep;
              }
            }

            // 检查step中是否有原始数据
            if (step.original && typeof step.original === 'object' && step.original.hasOwnProperty('0')) {
              // 尝试从原始数据重建字符串
              let reconstructedStep = '';
              let i = 0;
              while (step.original.hasOwnProperty(i.toString())) {
                reconstructedStep += step.original[i.toString()];
                i++;
              }

              // 如果重建成功，使用重建的字符串
              if (reconstructedStep) {
                console.log(`步骤${index + 1}从original字段重建成功:`, reconstructedStep);
                return reconstructedStep;
              }
            }

            // 如果是空对象 {} 或者无法重建，使用默认文本
            return `步骤${index + 1}内容缺失`;
          }

          // 如果是其他类型，使用默认文本
          return `步骤${index + 1}内容缺失`;
        });

        console.log('处理后的步骤数据:', JSON.stringify(recipe.steps));
      }

      res.json(recipe);
    } else {
      console.log(`未找到食谱, ID: ${req.params.id}`);
      res.status(404).json({ message: '食谱不存在' });
    }
  } catch (error) {
    console.error(`获取食谱详情失败, ID: ${req.params.id}:`, error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    推荐食谱
// @route   GET /api/recipes/recommend
// @access  Public
const recommendRecipes = async (req, res) => {
  try {
    console.log('获取推荐食谱请求');
    console.log('请求参数:', req.query);

    const {
      dietaryPreferences,
      tastePreferences,
      cookingDifficulty,
      cookingTime,
      limit = 5
    } = req.query;

    // 改进用户标识逻辑
    // 1. 对于已登录用户，使用用户ID
    // 2. 对于未登录用户，使用IP地址或会话ID
    // 3. 如果都没有，使用一个随机生成的ID并存储在会话中
    let userId = 'anonymous';
    if (req.user) {
      userId = `user_${req.user._id.toString()}`;
    } else if (req.ip) {
      userId = `ip_${req.ip.replace(/:/g, '_')}`;
    } else if (req.headers['user-agent']) {
      // 使用用户代理作为备用标识
      userId = `ua_${req.headers['user-agent'].substring(0, 50)}`;
    }

    console.log('用户标识:', userId);

    // 获取该用户的最近推荐历史
    let userRecentRecommendations = recentRecommendations.get(userId) || [];
    console.log('用户当前推荐历史:', userRecentRecommendations);

    // 构建查询条件
    const query = {};

    if (dietaryPreferences) {
      const preferences = Array.isArray(dietaryPreferences)
        ? dietaryPreferences
        : [dietaryPreferences];
      query.categories = { $in: preferences };
    }

    if (tastePreferences) {
      const tastes = Array.isArray(tastePreferences)
        ? tastePreferences
        : [tastePreferences];
      query.tastes = { $in: tastes };
    }

    if (cookingDifficulty) {
      query.difficulty = cookingDifficulty;
    }

    if (cookingTime) {
      query.cookingTime = { $lte: parseInt(cookingTime) };
    }

    // 添加排除最近推荐的逻辑
    // 确保userRecentRecommendations是一个有效的数组，并且包含有效的ID
    const validRecentIds = userRecentRecommendations.filter(id => id && typeof id === 'string');

    if (validRecentIds.length > 0) {
      console.log('排除最近推荐的食谱:', validRecentIds);
      // 使用字符串ID而不是ObjectId，MongoDB会自动转换
      query._id = { $nin: validRecentIds };
    }

    console.log('推荐查询条件:', JSON.stringify(query));

    // 如果没有任何过滤条件（除了排除历史记录），随机推荐
    let recipes;
    const hasFilterConditions = Object.keys(query).filter(key => key !== '_id').length > 0;

    if (!hasFilterConditions) {
      // 随机获取食谱，排除最近推荐的
      console.log('使用随机推荐（排除历史记录）');

      // 使用聚合管道进行随机排序
      const pipeline = [];

      // 如果有排除条件，添加匹配阶段
      if (validRecentIds.length > 0) {
        pipeline.push({
          $match: {
            _id: { $nin: validRecentIds }
          }
        });
      }

      // 添加随机排序阶段
      pipeline.push({ $sample: { size: parseInt(limit) } });

      recipes = await Recipe.aggregate(pipeline);

      // 如果没有足够的新菜品，重置历史并重新推荐
      if (recipes.length < parseInt(limit)) {
        console.log('没有足够的新菜品，重置推荐历史');
        userRecentRecommendations = [];
        recipes = await Recipe.aggregate([
          { $sample: { size: parseInt(limit) } }
        ]);
      }
    } else {
      // 根据条件查询并随机排序，排除最近推荐的
      console.log('使用条件推荐（排除历史记录）');

      // 首先尝试使用排除条件查询
      recipes = await Recipe.find(query)
        .sort({ averageRating: -1 })
        .limit(parseInt(limit));

      // 如果没有足够的新菜品，重置历史并重新推荐
      if (recipes.length < parseInt(limit)) {
        console.log('没有足够的新菜品，重置推荐历史');
        // 移除排除条件
        if (query._id) {
          delete query._id;
        }
        userRecentRecommendations = [];
        recipes = await Recipe.find(query)
          .sort({ averageRating: -1 })
          .limit(parseInt(limit));
      }
    }

    // 更新推荐历史
    if (recipes && recipes.length > 0) {
      const newRecommendationIds = recipes.map(recipe => recipe._id.toString());
      console.log('新推荐的食谱IDs:', newRecommendationIds);

      // 合并新旧推荐历史，并限制大小
      userRecentRecommendations = [...newRecommendationIds, ...userRecentRecommendations]
        .filter((id, index, self) => self.indexOf(id) === index) // 去重
        .slice(0, MAX_RECENT_RECOMMENDATIONS); // 只保留最近的N个推荐

      // 更新全局Map
      recentRecommendations.set(userId, userRecentRecommendations);

      console.log(`推荐了 ${recipes.length} 个食谱`);
      console.log('更新后的用户推荐历史:', userRecentRecommendations);

      // 记录推荐的菜品名称，方便调试
      console.log('推荐的菜品:', recipes.map(r => r.name).join(', '));
    } else {
      console.log('没有找到符合条件的食谱');
    }

    res.json(recipes);
  } catch (error) {
    console.error('获取推荐食谱失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    评价食谱
// @route   POST /api/recipes/:id/rate
// @access  Private
const rateRecipe = async (req, res) => {
  // 生成请求ID，用于跟踪整个评价流程
  const requestId = Math.random().toString(36).substring(2, 15);

  try {
    console.log(`[${requestId}] 评价食谱请求, ID: ${req.params.id}`);
    console.log(`[${requestId}] 请求头:`, JSON.stringify(req.headers));
    console.log(`[${requestId}] 请求体:`, JSON.stringify(req.body));
    console.log(`[${requestId}] 认证用户:`, req.user ? JSON.stringify({id: req.user.id, _id: req.user._id}) : '未认证');

    // 1. 验证用户是否已登录
    if (!req.user) {
      console.error(`[${requestId}] 评价食谱失败: 用户未认证`);
      return res.status(401).json({
        message: '请先登录后再评价食谱',
        code: 'AUTH_REQUIRED'
      });
    }

    // 2. 验证请求参数
    const { rating, comment } = req.body;

    // 验证评分是否存在且为有效数字
    if (rating === undefined || rating === null) {
      console.error(`[${requestId}] 评价食谱失败: 未提供评分`);
      return res.status(400).json({
        message: '请提供评分',
        code: 'MISSING_RATING'
      });
    }

    // 验证评分是否在有效范围内
    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      console.error(`[${requestId}] 评价食谱失败: 评分无效 - ${rating}`);
      return res.status(400).json({
        message: '评分必须是1到5之间的数字',
        code: 'INVALID_RATING'
      });
    }

    // 3. 验证食谱ID并查找食谱
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.error(`[${requestId}] 评价食谱失败: 无效的食谱ID - ${req.params.id}`);
      return res.status(400).json({
        message: '无效的食谱ID',
        code: 'INVALID_RECIPE_ID'
      });
    }

    // 查找食谱
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      console.log(`[${requestId}] 未找到食谱, ID: ${req.params.id}`);
      return res.status(404).json({
        message: '食谱不存在',
        code: 'RECIPE_NOT_FOUND'
      });
    }

    // 4. 获取并验证用户ID
    // 确保使用正确的用户ID属性，优先使用_id，如果不存在则使用id
    let userId;
    if (req.user._id) {
      // 如果是MongoDB ObjectId，转换为字符串
      userId = req.user._id instanceof mongoose.Types.ObjectId
        ? req.user._id
        : mongoose.Types.ObjectId(req.user._id);
    } else if (req.user.id) {
      // 如果只有id属性，转换为ObjectId
      userId = mongoose.Types.ObjectId(req.user.id);
    } else {
      console.error(`[${requestId}] 评价食谱失败: 无法获取有效的用户ID`);
      return res.status(400).json({
        message: '无法获取有效的用户ID',
        code: 'INVALID_USER_ID'
      });
    }

    console.log(`[${requestId}] 评价用户ID: ${userId}`);

    // 5. 检查用户是否已经评价过
    const alreadyRated = recipe.ratings.find(
      r => r.user && r.user.toString() === userId.toString()
    );

    console.log(`[${requestId}] 用户已评价过: ${!!alreadyRated}`);

    // 6. 更新或添加评价
    if (alreadyRated) {
      // 更新现有评价
      console.log(`[${requestId}] 更新用户评价, 用户ID: ${userId}`);
      alreadyRated.rating = ratingNum; // 使用已验证的数字

      // 只有在提供了评论时才更新评论
      if (comment !== undefined) {
        alreadyRated.comment = comment;
      }

      alreadyRated.createdAt = Date.now(); // 更新评价时间
    } else {
      // 添加新评价
      console.log(`[${requestId}] 添加新评价, 用户ID: ${userId}`);
      recipe.ratings.push({
        user: userId,
        rating: ratingNum, // 使用已验证的数字
        comment: comment || '',
        createdAt: Date.now()
      });
    }

    // 7. 计算平均评分
    try {
      if (typeof recipe.calculateAverageRating === 'function') {
        recipe.calculateAverageRating();
        console.log(`[${requestId}] 使用模型方法计算平均评分: ${recipe.averageRating}`);
      } else {
        // 手动计算平均评分
        if (recipe.ratings.length === 0) {
          recipe.averageRating = 0;
        } else {
          const sum = recipe.ratings.reduce((total, r) => total + r.rating, 0);
          recipe.averageRating = sum / recipe.ratings.length;
        }
        console.log(`[${requestId}] 手动计算平均评分: ${recipe.averageRating}`);
      }
    } catch (calcError) {
      console.error(`[${requestId}] 计算平均评分出错:`, calcError);
      // 出错时设置默认值，但不中断流程
      recipe.averageRating = 0;
    }

    // 8. 更新修改时间
    recipe.updatedAt = Date.now();

    // 9. 保存前记录评价数据
    console.log(`[${requestId}] 保存前的评价数量: ${recipe.ratings.length}`);
    console.log(`[${requestId}] 保存前的平均评分: ${recipe.averageRating}`);

    // 10. 使用updateOne方法直接更新评价和平均分，而不触发完整验证
    console.log(`[${requestId}] 使用updateOne方法更新评价数据，避免触发步骤验证`);
    const updateResult = await Recipe.updateOne(
      { _id: req.params.id },
      {
        $set: {
          ratings: recipe.ratings,
          averageRating: recipe.averageRating,
          updatedAt: Date.now()
        }
      }
    );

    console.log(`[${requestId}] 更新结果:`, updateResult);

    // 重新获取更新后的食谱（不触发验证）
    const savedRecipe = await Recipe.findById(req.params.id).populate('ratings.user', 'username');
    console.log(`[${requestId}] 食谱更新成功, 评价数量: ${savedRecipe.ratings.length}, 平均分: ${savedRecipe.averageRating}`);

    // 11. 返回保存后的食谱数据
    res.status(201).json({
      message: '评价已添加',
      recipe: savedRecipe,
      success: true
    });
  } catch (error) {
    console.error(`[${requestId}] 评价食谱失败, ID: ${req.params.id}:`, error);
    console.error(`[${requestId}] 错误类型: ${error.name}`);
    console.error(`[${requestId}] 错误消息: ${error.message}`);
    console.error(`[${requestId}] 错误堆栈: ${error.stack}`);

    // 根据错误类型返回不同的错误信息
    if (error.name === 'CastError') {
      return res.status(400).json({
        message: '无效的ID格式',
        error: error.message,
        code: 'INVALID_ID_FORMAT'
      });
    } else if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: '数据验证失败',
        error: error.message,
        code: 'VALIDATION_ERROR'
      });
    } else {
      return res.status(500).json({
        message: '服务器错误，评价提交失败',
        error: error.message,
        code: 'SERVER_ERROR'
      });
    }
  }
};

// @desc    获取过滤器选项
// @route   GET /api/recipes/filters
// @access  Public
const getFilters = async (_, res) => {
  try {
    console.log('获取过滤器选项请求');

    // 提供默认的过滤器选项
    const categories = ['主食', '素菜', '肉类', '海鲜', '汤品', '小吃', '甜点', '饮品'];
    const ingredients = ['米饭', '面条', '猪肉', '牛肉', '鸡肉', '鱼', '虾', '蔬菜', '豆腐', '鸡蛋'];
    const difficulties = ['轻松上手', '小试牛刀', '得心应手', '大展身手', '大厨之道'];
    const tastes = ['咸鲜', '麻辣', '酸甜', '清淡', '香辣', '鲜美', '浓郁', '五香'];

    console.log('提供默认过滤器选项');

    res.json({
      categories,
      ingredients,
      difficulties,
      tastes
    });
  } catch (error) {
    console.error('获取过滤器选项失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    创建食谱
// @route   POST /api/recipes
// @access  Private
const createRecipe = async (req, res) => {
  try {
    console.log('创建食谱请求');
    console.log('请求体:', req.body);
    console.log('上传的文件:', req.files);

    // 验证用户是否已登录
    if (!req.user) {
      console.error('创建食谱失败: 用户未认证');
      return res.status(401).json({ message: '请先登录后再创建食谱' });
    }

    // 解析请求数据
    const {
      name,
      description,
      difficulty,
      cookingTime,
      tips
    } = req.body;

    // 验证必填字段
    if (!name || !description || !difficulty || !cookingTime) {
      console.error('创建食谱失败: 缺少必填字段');
      return res.status(400).json({ message: '请提供所有必填字段' });
    }

    // 解析JSON字段
    let categories = [];
    let ingredients = [];
    let steps = [];

    try {
      if (req.body.categories) {
        categories = JSON.parse(req.body.categories);
      }

      if (req.body.ingredients) {
        ingredients = JSON.parse(req.body.ingredients);
      }

      if (req.body.steps) {
        steps = JSON.parse(req.body.steps);
      }
    } catch (error) {
      console.error('解析JSON字段失败:', error);
      return res.status(400).json({ message: '无效的JSON格式' });
    }

    // 验证解析后的字段
    if (!Array.isArray(categories) || categories.length === 0) {
      console.error('创建食谱失败: 缺少分类');
      return res.status(400).json({ message: '请提供至少一个分类' });
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      console.error('创建食谱失败: 缺少食材');
      return res.status(400).json({ message: '请提供至少一种食材' });
    }

    if (!Array.isArray(steps) || steps.length === 0) {
      console.error('创建食谱失败: 缺少步骤');
      return res.status(400).json({ message: '请提供至少一个步骤' });
    }

    // 处理图片路径
    let imagePath = '';
    if (req.files && req.files.image && req.files.image.length > 0) {
      imagePath = req.files.image[0].path.replace(/\\/g, '/');
      console.log('食谱主图片路径:', imagePath);
    } else {
      console.error('创建食谱失败: 缺少主图片');
      return res.status(400).json({ message: '请上传食谱主图片' });
    }

    // 处理步骤图片
    const stepImages = {};
    if (req.files) {
      Object.keys(req.files).forEach(key => {
        if (key.startsWith('stepImages')) {
          const match = key.match(/\[(\d+)\]/);
          if (match && match[1]) {
            const index = parseInt(match[1]);
            stepImages[index] = req.files[key][0].path.replace(/\\/g, '/');
            console.log(`步骤 ${index} 图片路径:`, stepImages[index]);
          }
        }
      });
    }

    // 更新步骤数据，添加图片路径
    steps = steps.map((step, index) => {
      if (stepImages[index]) {
        return {
          ...step,
          image: stepImages[index]
        };
      }
      return step;
    });

    // 创建食谱对象
    const newRecipe = new Recipe({
      name,
      description,
      ingredients,
      steps,
      image: imagePath,
      cookingTime: parseInt(cookingTime),
      difficulty,
      categories,
      tastes: categories, // 暂时使用分类作为口味，可以根据需要修改
      author: req.user._id
    });

    // 添加可选字段
    if (tips) {
      newRecipe.tips = tips;
    }

    // 保存食谱
    const savedRecipe = await newRecipe.save();
    console.log('食谱创建成功:', savedRecipe._id);

    res.status(201).json({
      message: '食谱创建成功',
      recipe: savedRecipe
    });
  } catch (error) {
    console.error('创建食谱失败:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    res.status(500).json({ message: '服务器错误' });
  }
};

// @desc    更新食谱
// @route   PUT /api/recipes/:id
// @access  Private
const updateRecipe = async (req, res) => {
  try {
    console.log(`更新食谱请求, ID: ${req.params.id}`);
    console.log('请求体:', req.body);
    console.log('上传的文件:', req.files);

    // 验证用户是否已登录
    if (!req.user) {
      console.error('更新食谱失败: 用户未认证');
      return res.status(401).json({ message: '请先登录后再更新食谱' });
    }

    // 查找食谱
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      console.error(`更新食谱失败: 食谱不存在, ID: ${req.params.id}`);
      return res.status(404).json({ message: '食谱不存在' });
    }

    // 验证用户是否有权限更新食谱
    if (recipe.author && recipe.author.toString() !== req.user._id.toString()) {
      console.error(`更新食谱失败: 用户无权限, 用户ID: ${req.user._id}, 食谱作者ID: ${recipe.author}`);
      return res.status(403).json({ message: '您没有权限更新此食谱' });
    }

    // 解析请求数据
    const {
      name,
      description,
      difficulty,
      cookingTime,
      tips
    } = req.body;

    // 解析JSON字段
    let categories = [];
    let ingredients = [];
    let steps = [];

    try {
      if (req.body.categories) {
        categories = JSON.parse(req.body.categories);
      }

      if (req.body.ingredients) {
        ingredients = JSON.parse(req.body.ingredients);
      }

      if (req.body.steps) {
        steps = JSON.parse(req.body.steps);
      }
    } catch (error) {
      console.error('解析JSON字段失败:', error);
      return res.status(400).json({ message: '无效的JSON格式' });
    }

    // 处理图片路径
    let imagePath = recipe.image;
    if (req.files && req.files.image && req.files.image.length > 0) {
      imagePath = req.files.image[0].path.replace(/\\/g, '/');
      console.log('更新食谱主图片路径:', imagePath);
    }

    // 处理步骤图片
    const stepImages = {};
    if (req.files) {
      Object.keys(req.files).forEach(key => {
        if (key.startsWith('stepImages')) {
          const match = key.match(/\[(\d+)\]/);
          if (match && match[1]) {
            const index = parseInt(match[1]);
            stepImages[index] = req.files[key][0].path.replace(/\\/g, '/');
            console.log(`更新步骤 ${index} 图片路径:`, stepImages[index]);
          }
        }
      });
    }

    // 更新步骤数据，添加图片路径
    steps = steps.map((step, index) => {
      if (stepImages[index]) {
        return {
          ...step,
          image: stepImages[index]
        };
      }
      return step;
    });

    // 更新食谱字段
    recipe.name = name || recipe.name;
    recipe.description = description || recipe.description;
    recipe.ingredients = ingredients.length > 0 ? ingredients : recipe.ingredients;
    recipe.steps = steps.length > 0 ? steps : recipe.steps;
    recipe.image = imagePath;
    recipe.cookingTime = cookingTime ? parseInt(cookingTime) : recipe.cookingTime;
    recipe.difficulty = difficulty || recipe.difficulty;
    recipe.categories = categories.length > 0 ? categories : recipe.categories;
    recipe.tastes = categories.length > 0 ? categories : recipe.tastes; // 暂时使用分类作为口味，可以根据需要修改
    recipe.tips = tips !== undefined ? tips : recipe.tips;

    // 保存更新后的食谱
    const updatedRecipe = await recipe.save();
    console.log('食谱更新成功:', updatedRecipe._id);

    res.json({
      message: '食谱更新成功',
      recipe: updatedRecipe
    });
  } catch (error) {
    console.error('更新食谱失败:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }

    res.status(500).json({ message: '服务器错误' });
  }
};

module.exports = {
  getRecipes,
  getRecipeById,
  recommendRecipes,
  rateRecipe,
  getFilters,
  createRecipe,
  updateRecipe
};