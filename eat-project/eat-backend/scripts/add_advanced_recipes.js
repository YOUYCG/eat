const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Recipe = require('../models/Recipe');

// 加载环境变量
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

// MongoDB连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://youycgchenguang:YC5NkpbTaDm2usZJ@food.uqimqry.mongodb.net/eat-app';

// 连接到MongoDB
const connectToDB = async () => {
  try {
    console.log('正在连接到MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB连接成功');
  } catch (error) {
    console.error('MongoDB连接失败:', error);
    process.exit(1);
  }
};

// 高难度食谱数据
const advancedRecipes = [
  // 大厨之道难度食谱
  {
    name: '北京烤鸭',
    description: '北京烤鸭是具有世界声誉的北京著名菜式，用料为优质肉食鸭，果木炭火烤制，色泽红艳，肉质细嫩，味道醇厚。',
    ingredients: [
      { name: '优质肉食鸭', amount: '1只（约2-2.5kg）' },
      { name: '蜂蜜', amount: '30g' },
      { name: '麦芽糖', amount: '60g' },
      { name: '醋', amount: '30ml' },
      { name: '热水', amount: '2升' },
      { name: '葱', amount: '4根' },
      { name: '姜', amount: '30g' },
      { name: '八角', amount: '3颗' },
      { name: '桂皮', amount: '1小块' },
      { name: '花椒', amount: '10g' },
      { name: '薄饼', amount: '20张' },
      { name: '甜面酱', amount: '100g' },
      { name: '黄瓜', amount: '1根' },
    ],
    steps: [
      { description: '鸭子处理干净，用姜、葱、八角、桂皮、花椒、盐煮一锅开水，将鸭子烫一下后捞出。', image: '' },
      { description: '锅中加入冷水，加入少许白醋，鸭子从颈部气囊位置吹气，使皮肉分离。', image: '' },
      { description: '将蜂蜜和麦芽糖混合加水调匀，均匀涂抹在鸭子表面，挂在通风处晾24小时。', image: '' },
      { description: '将晾干的鸭子挂入预热至约250℃的烤箱中，用果木炭烤约45分钟，期间多次涂抹糖浆。', image: '' },
      { description: '烤至鸭皮金黄酥脆时取出，切成薄片，配以薄饼、甜面酱、葱丝和黄瓜丝食用。', image: '' }
    ],
    cookingTime: 120,
    difficulty: '大厨之道',
    categories: ['鲁菜', '烧烤', '宴客菜'],
    tastes: ['咸鲜', '香甜'],
    tips: '烤鸭需保持皮脆肉嫩，关键在于鸭子处理、糖浆配比和烤制温度的控制。传统做法需要专门的挂炉，家庭可用烤箱代替，但效果会有差异。'
  },
  {
    name: '佛跳墙高级版',
    description: '佛跳墙是福建福州的代表性传统名菜，集多种珍贵食材于一煲，香气诱人，据说连佛闻到香味也会跳墙而来。',
    ingredients: [
      { name: '鲍鱼', amount: '8只（约15头）' },
      { name: '海参', amount: '150g' },
      { name: '花胶（鱼肚）', amount: '100g' },
      { name: '干贝', amount: '100g' },
      { name: '鹌鹑蛋', amount: '12个' },
      { name: '猪蹄筋', amount: '100g' },
      { name: '鸽子', amount: '2只' },
      { name: '鸡', amount: '半只' },
      { name: '火腿', amount: '100g' },
      { name: '冬笋', amount: '2根' },
      { name: '香菇', amount: '8朵' },
      { name: '白芦笋', amount: '6根' },
      { name: '姜', amount: '30g' },
      { name: '葱', amount: '3根' },
      { name: '料酒', amount: '200ml' },
      { name: '高汤', amount: '2升' },
      { name: '花雕酒', amount: '100ml' }
    ],
    steps: [
      { description: '海参、花胶提前浸泡24小时，干贝浸泡12小时，鲍鱼刷洗干净。', image: '' },
      { description: '所有肉类和禽类焯水去血沫，冬笋、香菇和白芦笋切块备用。', image: '' },
      { description: '砂锅底部铺上姜片、葱段，将所有主料分层摆放，肉类在底层，海鲜在上层。', image: '' },
      { description: '倒入高汤没过所有食材，加入料酒，用荷叶封口，再用湿面团密封砂锅边缘。', image: '' },
      { description: '先用大火烧开，再转小火炖3-4小时，起锅前加入花雕酒增香。', image: '' },
      { description: '揭开荷叶，撒上葱花和姜末即可上桌。', image: '' }
    ],
    cookingTime: 300,
    difficulty: '大厨之道',
    categories: ['闽菜', '炖煮', '宴客菜'],
    tastes: ['鲜美', '浓郁'],
    tips: '佛跳墙最重要的是食材的选取和准备，以及炖煮火候的控制。传统做法需要用砂锅密封炖煮，厨师需要掌握食材的处理技巧和炖煮时间。'
  },
  {
    name: '东坡肉',
    description: '东坡肉是中国江南地区的传统名菜，源自宋代诗人苏东坡，色泽红亮，肉质酥烂，肥而不腻。',
    ingredients: [
      { name: '五花肉', amount: '1500g（约5cm见方）' },
      { name: '葱', amount: '3根' },
      { name: '姜', amount: '30g' },
      { name: '料酒', amount: '100ml' },
      { name: '冰糖', amount: '100g' },
      { name: '生抽', amount: '150ml' },
      { name: '老抽', amount: '30ml' },
      { name: '黄酒', amount: '100ml' },
      { name: '八角', amount: '2颗' },
      { name: '桂皮', amount: '1小块' },
      { name: '香叶', amount: '2片' }
    ],
    steps: [
      { description: '五花肉洗净后焯水去血沫，捞出控干水分，切成5cm见方的大块。', image: '' },
      { description: '锅中加少许油，放入冰糖小火熬至棕红色，加入料酒、生抽、老抽、黄酒调成糖色。', image: '' },
      { description: '放入五花肉块，翻炒均匀使每块肉都均匀沾上糖色。', image: '' },
      { description: '加入八角、桂皮、香叶、姜片、葱段和清水没过肉块，大火烧开后改小火焖煮1.5小时。', image: '' },
      { description: '将肉块捞出，装入瓦罐，加入部分煮肉的汤汁，上笼蒸1.5小时。', image: '' },
      { description: '取出瓦罐，倒出多余油脂，将肉块摆盘，以原汤汁收浓浇在肉上即可。', image: '' }
    ],
    cookingTime: 180,
    difficulty: '大厨之道',
    categories: ['苏菜', '红烧', '宴客菜'],
    tastes: ['咸鲜', '甜'],
    tips: '东坡肉的精髓在于肉的处理和糖色的调制，糖色要熬到赤褐色但不能焦，肉要先焖后蒸，这样才能肥而不腻，入口即化。'
  },
  
  // 大展身手难度食谱
  {
    name: '小笼汤包',
    description: '小笼汤包是江南地区的传统名点，以皮薄馅多、汤汁丰富著称，是早餐和点心的上乘之选。',
    ingredients: [
      { name: '中筋面粉', amount: '500g' },
      { name: '酵母', amount: '5g' },
      { name: '温水', amount: '250ml' },
      { name: '猪肉馅', amount: '400g' },
      { name: '猪皮冻', amount: '200g' },
      { name: '葱', amount: '30g' },
      { name: '姜', amount: '20g' },
      { name: '料酒', amount: '30ml' },
      { name: '生抽', amount: '20ml' },
      { name: '香油', amount: '15ml' },
      { name: '白糖', amount: '10g' },
      { name: '盐', amount: '适量' }
    ],
    steps: [
      { description: '面粉中加入酵母和温水，揉成光滑面团，盖上湿布醒发1小时。', image: '' },
      { description: '提前将猪皮煮至软烂，晾凉后冷藏成冻状备用。', image: '' },
      { description: '猪肉馅加入切碎的猪皮冻、葱姜末、料酒、生抽、香油、白糖和盐，朝一个方向搅拌均匀。', image: '' },
      { description: '面团分成小剂子，擀成中间厚四周薄的圆皮，包入适量馅料，捏出18个褶皱封口。', image: '' },
      { description: '笼屉铺上湿布或油纸，放入包子，大火蒸8-10分钟即可。', image: '' }
    ],
    cookingTime: 120,
    difficulty: '大展身手',
    categories: ['点心', '蒸菜', '苏菜'],
    tastes: ['鲜美', '咸鲜'],
    tips: '小笼包的关键在于皮的薄度、褶皱的精细度和馅料中猪皮冻的比例。蒸制时火候要足，蒸后要立即食用，以免汤汁流失。'
  },
  {
    name: '麻婆豆腐高级版',
    description: '麻婆豆腐是四川传统名菜，以麻辣为特色，豆腐鲜嫩，肉末入味，麻辣鲜香、色泽红亮。',
    ingredients: [
      { name: '嫩豆腐', amount: '500g' },
      { name: '牛肉末', amount: '200g' },
      { name: '郫县豆瓣酱', amount: '50g' },
      { name: '花椒', amount: '15g' },
      { name: '干辣椒', amount: '10个' },
      { name: '豆豉', amount: '20g' },
      { name: '姜末', amount: '15g' },
      { name: '蒜末', amount: '15g' },
      { name: '葱花', amount: '30g' },
      { name: '料酒', amount: '15ml' },
      { name: '生抽', amount: '15ml' },
      { name: '花椒油', amount: '10ml' },
      { name: '香油', amount: '5ml' },
      { name: '四川花椒粉', amount: '10g' },
      { name: '淀粉水', amount: '适量' }
    ],
    steps: [
      { description: '豆腐切成2cm见方的块，用盐水浸泡10分钟，捞出沥干水分。', image: '' },
      { description: '锅中加水，水开后放入豆腐焯水，去除豆腥味，捞出沥干水分备用。', image: '' },
      { description: '热锅下油，放入花椒和干辣椒炒出香味，加入牛肉末炒散。', image: '' },
      { description: '加入郫县豆瓣酱、豆豉、姜末、蒜末炒香，倒入适量清水，大火烧开。', image: '' },
      { description: '放入豆腐块，轻轻翻动使豆腐均匀入味，加入料酒、生抽调味。', image: '' },
      { description: '淋入淀粉水勾芡，撒上葱花，淋上花椒油和香油，最后撒上花椒粉即可。', image: '' }
    ],
    cookingTime: 45,
    difficulty: '大展身手',
    categories: ['川菜', '烩菜', '家常菜'],
    tastes: ['麻辣', '咸鲜'],
    tips: '制作麻婆豆腐的关键是豆腐的处理、豆瓣酱的炒香以及麻辣程度的控制。正宗的麻婆豆腐应该麻、辣、烫、香、酥、嫩、鲜、活。'
  },
  {
    name: '松鼠桂鱼',
    description: '松鼠桂鱼是江苏扬州的传统名菜，因鱼形似松鼠而得名，酸甜可口，外酥里嫩，造型独特。',
    ingredients: [
      { name: '桂鱼', amount: '1条（约800g）' },
      { name: '番茄酱', amount: '80g' },
      { name: '白醋', amount: '30ml' },
      { name: '白糖', amount: '50g' },
      { name: '料酒', amount: '15ml' },
      { name: '姜丝', amount: '15g' },
      { name: '葱丝', amount: '20g' },
      { name: '淀粉', amount: '100g' },
      { name: '胡萝卜', amount: '1根' },
      { name: '青豆', amount: '50g' },
      { name: '植物油', amount: '适量（约500ml）' }
    ],
    steps: [
      { description: '桂鱼宰杀后去鳞、去内脏，保留鱼头和鱼尾，鱼身用刀划花纹，使其入味。', image: '' },
      { description: '在鱼的脊背处用刀切下两边鱼肉，但不能切断，保持与鱼骨相连，制成"花刀鱼"。', image: '' },
      { description: '鱼身抹上料酒和少许盐，裹上干淀粉。', image: '' },
      { description: '油温烧至7成热（约180℃），将鱼放入油锅炸至金黄色，鱼肉自然卷曲成松鼠形状，捞出沥油。', image: '' },
      { description: '锅中留少许油，炒香姜丝，加入番茄酱、白醋、白糖和适量水煮沸，勾芡成甜酸汁。', image: '' },
      { description: '胡萝卜切丝，青豆焯水，摆盘装饰。将桂鱼放入盘中，浇上甜酸汁，撒上葱丝即可。', image: '' }
    ],
    cookingTime: 60,
    difficulty: '大展身手',
    categories: ['苏菜', '炸菜', '宴客菜'],
    tastes: ['酸甜', '咸鲜'],
    tips: '松鼠桂鱼的关键在于鱼的处理和炸制技巧，需要对刀工和油温有准确的掌握，鱼炸好后要立即浇汁，避免炸物变软。'
  }
];

// 添加高难度食谱
const addAdvancedRecipes = async () => {
  try {
    console.log('开始添加高难度食谱...');
    
    let addedCount = 0;
    let duplicateCount = 0;
    
    for (const recipe of advancedRecipes) {
      try {
        // 检查食谱是否已存在
        const existingRecipe = await Recipe.findOne({ name: recipe.name });
        
        if (existingRecipe) {
          console.log(`食谱 "${recipe.name}" 已存在，跳过添加`);
          duplicateCount++;
          continue;
        }
        
        // 创建新食谱
        const newRecipe = new Recipe(recipe);
        await newRecipe.save();
        
        console.log(`成功添加食谱: "${recipe.name}"`);
        addedCount++;
      } catch (error) {
        console.error(`添加食谱 "${recipe.name}" 失败:`, error.message);
        
        // 检查是否为重复键错误（唯一性约束冲突）
        if (error.code === 11000) {
          duplicateCount++;
        }
      }
    }
    
    console.log(`\n添加完成! 成功添加 ${addedCount} 个食谱，跳过 ${duplicateCount} 个重复食谱`);
    
    return {
      success: true,
      message: `成功添加 ${addedCount} 个高难度食谱`,
      addedCount,
      duplicateCount
    };
  } catch (error) {
    console.error('添加食谱失败:', error);
    return {
      success: false,
      message: `添加食谱失败: ${error.message}`,
      error
    };
  }
};

// 主函数
const main = async () => {
  try {
    // 连接数据库
    await connectToDB();
    
    // 添加高难度食谱
    const result = await addAdvancedRecipes();
    
    // 输出结果
    console.log('操作结果:', result.message);
    
    // 关闭数据库连接
    await mongoose.connection.close();
    console.log('数据库连接已关闭');
    
    return result;
  } catch (error) {
    console.error('操作失败:', error);
    
    // 确保关闭数据库连接
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('数据库连接已关闭');
    }
    
    return {
      success: false,
      message: `操作失败: ${error.message}`,
      error
    };
  }
};

// 如果直接运行此脚本，执行主函数
if (require.main === module) {
  main()
    .then(result => {
      console.log('脚本执行完毕:', result.message);
      process.exit(0);
    })
    .catch(err => {
      console.error('脚本执行失败:', err);
      process.exit(1);
    });
}

module.exports = main; 