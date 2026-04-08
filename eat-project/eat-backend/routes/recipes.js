const express = require('express');
const router = express.Router();
const {
  getRecipes,
  getRecipeById,
  recommendRecipes,
  rateRecipe,
  getFilters,
  createRecipe,
  updateRecipe
} = require('../controllers/recipeController');
const { authenticate } = require('../middleware/auth');
const { recipeUpload } = require('../middleware/uploadMiddleware');

// 公开路由
router.get('/', getRecipes);
// 确保具体路径的路由在参数路由之前
router.get('/filters', getFilters);
router.get('/recommend', recommendRecipes);

// 定义上传中间件
const recipeImagesUpload = recipeUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'stepImages[0]', maxCount: 1 },
  { name: 'stepImages[1]', maxCount: 1 },
  { name: 'stepImages[2]', maxCount: 1 },
  { name: 'stepImages[3]', maxCount: 1 },
  { name: 'stepImages[4]', maxCount: 1 },
  { name: 'stepImages[5]', maxCount: 1 },
  { name: 'stepImages[6]', maxCount: 1 },
  { name: 'stepImages[7]', maxCount: 1 },
  { name: 'stepImages[8]', maxCount: 1 },
  { name: 'stepImages[9]', maxCount: 1 }
]);

// 需要认证的路由
router.post('/', authenticate, recipeImagesUpload, createRecipe);
router.put('/:id', authenticate, recipeImagesUpload, updateRecipe);
router.post('/:id/rate', authenticate, rateRecipe);

// 参数路由放在最后
router.get('/:id', getRecipeById);

module.exports = router;