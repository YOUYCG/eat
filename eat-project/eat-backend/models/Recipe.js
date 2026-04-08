const mongoose = require('mongoose');

const RecipeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true // 添加唯一性约束，确保不会有重复名称的食谱
  },
  description: {
    type: String,
    required: true
  },
  ingredients: [{
    name: {
      type: String,
      required: true
    },
    amount: {
      type: String,
      required: true
    }
  }],
  steps: [{
    description: {
      type: String,
      required: true
    },
    image: {
      type: String,
      default: ''
    }
  }],
  image: {
    type: String,
    default: 'default-recipe.jpg'
  },
  cookingTime: {
    type: Number,
    required: true,
    min: 1
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['轻松上手', '小试牛刀', '得心应手', '大展身手', '大厨之道']
  },
  categories: {
    type: [String],
    required: true,
    validate: {
      validator: function(v) {
        return v.length > 0;
      },
      message: '请提供至少一个分类'
    }
  },
  tastes: {
    type: [String],
    required: true,
    validate: {
      validator: function(v) {
        return v.length > 0;
      },
      message: '请提供至少一种口味'
    }
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  tips: {
    type: String,
    default: ''
  },
  ratings: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    comment: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  averageRating: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// 计算平均评分
RecipeSchema.methods.calculateAverageRating = function() {
  if (this.ratings.length === 0) {
    this.averageRating = 0;
    return;
  }

  const sum = this.ratings.reduce((total, rating) => total + rating.rating, 0);
  this.averageRating = sum / this.ratings.length;
};

module.exports = mongoose.model('Recipe', RecipeSchema);