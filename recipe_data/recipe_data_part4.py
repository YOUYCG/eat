def get_more_recipes_part4(current_time):
    """
    返回更多食谱数据来扩充食谱库 - 第四部分
    current_time: 当前时间，用于设置createdAt字段
    """
    additional_recipes = [
        # 家常菜系列
        {
            "name": "青椒土豆丝",
            "description": "家常快手菜，清爽可口，爽脆开胃，简单易做又下饭，是餐桌上的常见菜肴。",
            "ingredients": [
                {"name": "土豆", "amount": "2个"},
                {"name": "青椒", "amount": "2个"},
                {"name": "干辣椒", "amount": "2个"},
                {"name": "蒜", "amount": "3瓣"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "醋", "amount": "1/2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "食用油", "amount": "2汤匙"}
            ],
            "steps": [
                "土豆去皮切细丝，放入清水中浸泡去除淀粉",
                "青椒切细丝，蒜切末，干辣椒切段",
                "热锅倒油，放入干辣椒和蒜末爆香",
                "倒入沥干水分的土豆丝翻炒",
                "待土豆丝变软后加入青椒丝继续翻炒",
                "加入生抽、醋、盐调味",
                "翻炒均匀即可出锅"
            ],
            "cookingTime": 15,
            "difficulty": "初学下厨",
            "categories": ["家常菜", "素食", "快手菜"],
            "tastes": ["咸", "微辣", "酸"],
            "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "番茄炒蛋",
            "description": "中式家常经典菜肴，色彩鲜艳，酸甜可口，营养丰富，老少皆宜的美味佳肴。",
            "ingredients": [
                {"name": "番茄", "amount": "3个"},
                {"name": "鸡蛋", "amount": "4个"},
                {"name": "葱", "amount": "1根"},
                {"name": "白糖", "amount": "1/2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "食用油", "amount": "2汤匙"}
            ],
            "steps": [
                "番茄洗净，切小块",
                "鸡蛋打散，加入少许盐搅拌均匀",
                "葱切葱花",
                "热锅倒油，倒入蛋液炒至凝固但不要完全成型",
                "盛出备用",
                "锅中再次加油，放入番茄块炒至软烂",
                "加入白糖和盐调味",
                "倒入炒好的鸡蛋，翻炒均匀",
                "撒上葱花即可"
            ],
            "cookingTime": 10,
            "difficulty": "初学下厨",
            "categories": ["家常菜", "素食", "快手菜"],
            "tastes": ["酸", "甜", "鲜"],
            "image": "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 闽菜系列
        {
            "name": "佛跳墙",
            "description": "福建名菜，汇集各种海鲜和肉类精华，汤汁浓郁，香气扑鼻，被誉为\"一品味极\"。",
            "ingredients": [
                {"name": "鲍鱼", "amount": "2个"},
                {"name": "海参", "amount": "2条"},
                {"name": "鱼翅", "amount": "50克"},
                {"name": "干贝", "amount": "30克"},
                {"name": "猪蹄", "amount": "1只"},
                {"name": "鸡爪", "amount": "4个"},
                {"name": "火腿", "amount": "50克"},
                {"name": "花生", "amount": "30克"},
                {"name": "料酒", "amount": "3汤匙"},
                {"name": "姜", "amount": "3片"},
                {"name": "葱", "amount": "2根"},
                {"name": "盐", "amount": "适量"},
                {"name": "鸡汤", "amount": "500毫升"}
            ],
            "steps": [
                "海参、鱼翅等海味食材提前泡发处理",
                "猪蹄、鸡爪焯水去血水",
                "火腿切片，姜切片，葱切段",
                "砂锅底部铺上姜片和葱段",
                "依次放入所有食材，倒入料酒和鸡汤",
                "大火煮沸后转小火炖2小时",
                "调入适量盐即可"
            ],
            "cookingTime": 150,
            "difficulty": "高级厨师",
            "categories": ["闽菜", "炖品", "宴客菜"],
            "tastes": ["鲜", "香", "咸"],
            "image": "https://images.unsplash.com/photo-1547592180-915c50d5e954?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "荔枝肉",
            "description": "福建传统名菜，外酥里嫩，造型如荔枝，糖醋汁裹满肉块，甜酸可口，风味独特。",
            "ingredients": [
                {"name": "猪里脊肉", "amount": "300克"},
                {"name": "淀粉", "amount": "100克"},
                {"name": "鸡蛋", "amount": "1个"},
                {"name": "白糖", "amount": "3汤匙"},
                {"name": "醋", "amount": "2汤匙"},
                {"name": "酱油", "amount": "1汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "食用油", "amount": "500毫升（炸用）"},
                {"name": "葱姜蒜", "amount": "适量"}
            ],
            "steps": [
                "里脊肉切成2厘米见方的块",
                "加入盐、料酒腌制10分钟",
                "加入鸡蛋和淀粉拌匀",
                "油锅烧热，放入肉块炸至金黄",
                "捞出沥油",
                "锅中留少许底油，爆香葱姜蒜",
                "加入白糖炒至微微变色",
                "倒入醋和酱油，煮沸成糖醋汁",
                "倒入炸好的肉块，快速翻炒均匀即可"
            ],
            "cookingTime": 30,
            "difficulty": "中级掌勺",
            "categories": ["闽菜", "猪肉", "炒菜"],
            "tastes": ["甜", "酸", "咸"],
            "image": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 冷盘系列
        {
            "name": "凉拌黄瓜",
            "description": "清爽开胃的凉菜，口感脆嫩，蒜香四溢，酸辣适中，是夏季餐桌上的理想开胃菜。",
            "ingredients": [
                {"name": "黄瓜", "amount": "2根"},
                {"name": "蒜", "amount": "3瓣"},
                {"name": "红辣椒", "amount": "1个"},
                {"name": "香醋", "amount": "1汤匙"},
                {"name": "生抽", "amount": "1/2汤匙"},
                {"name": "香油", "amount": "1/2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "白糖", "amount": "1/2茶匙"},
                {"name": "芝麻", "amount": "少许"}
            ],
            "steps": [
                "黄瓜洗净，拍碎切段",
                "蒜切末，红辣椒切丝",
                "黄瓜撒上少许盐，腌制10分钟出水",
                "挤干水分，放入碗中",
                "加入蒜末、辣椒丝、香醋、生抽、白糖、香油拌匀",
                "撒上芝麻即可"
            ],
            "cookingTime": 15,
            "difficulty": "初学下厨",
            "categories": ["凉菜", "素食", "开胃菜"],
            "tastes": ["酸", "微辣", "鲜"],
            "image": "https://images.unsplash.com/photo-1552825897-bb5efa86eabf?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "皮蛋豆腐",
            "description": "经典中式凉菜，口感嫩滑，清淡爽口，皮蛋的特有风味与豆腐的细滑完美结合，开胃下饭。",
            "ingredients": [
                {"name": "北豆腐", "amount": "1块"},
                {"name": "皮蛋", "amount": "2个"},
                {"name": "葱", "amount": "1根"},
                {"name": "香油", "amount": "1汤匙"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "香醋", "amount": "1/2汤匙"},
                {"name": "白糖", "amount": "1/2茶匙"},
                {"name": "香菜", "amount": "少许"},
                {"name": "辣椒油", "amount": "少许（可选）"}
            ],
            "steps": [
                "豆腐切成小方块",
                "皮蛋剥壳，切成小丁",
                "葱切葱花，香菜切段",
                "豆腐和皮蛋放入盘中",
                "混合香油、生抽、香醋、白糖调成汁",
                "浇在豆腐和皮蛋上",
                "撒上葱花和香菜",
                "喜欢辣味可以淋上少许辣椒油"
            ],
            "cookingTime": 10,
            "difficulty": "初学下厨",
            "categories": ["凉菜", "素食", "开胃菜"],
            "tastes": ["咸", "鲜", "香"],
            "image": "https://images.unsplash.com/photo-1569562211518-8e048d3a50d4?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 特色小吃
        {
            "name": "麻辣香锅",
            "description": "重庆特色小吃，麻辣鲜香，食材丰富多样，荤素搭配，香气扑鼻，是下酒下饭的绝佳选择。",
            "ingredients": [
                {"name": "肥牛", "amount": "100克"},
                {"name": "鸡翅中", "amount": "4个"},
                {"name": "藕片", "amount": "100克"},
                {"name": "土豆片", "amount": "100克"},
                {"name": "豆腐皮", "amount": "50克"},
                {"name": "豆芽", "amount": "100克"},
                {"name": "干辣椒", "amount": "10个"},
                {"name": "花椒", "amount": "1汤匙"},
                {"name": "姜", "amount": "20克"},
                {"name": "蒜", "amount": "5瓣"},
                {"name": "豆瓣酱", "amount": "2汤匙"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "食用油", "amount": "3汤匙"},
                {"name": "香菜", "amount": "适量"}
            ],
            "steps": [
                "肥牛切片，鸡翅中切段，所有素菜切片或段",
                "姜蒜切末，干辣椒切段",
                "锅中倒油，放入花椒和干辣椒炒出香味",
                "加入姜蒜爆香",
                "放入豆瓣酱炒出红油",
                "依次放入鸡翅中、肥牛、藕片、土豆片翻炒",
                "加入料酒、生抽、盐调味",
                "最后加入豆腐皮和豆芽快速翻炒",
                "撒上香菜即可"
            ],
            "cookingTime": 25,
            "difficulty": "中级掌勺",
            "categories": ["川菜", "炒菜", "下饭菜"],
            "tastes": ["麻", "辣", "香"],
            "image": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "小笼包",
            "description": "传统江南点心，皮薄馅大，鲜肉馅汁水丰富，一口咬下汤汁四溢，香气扑鼻，是早餐和点心的绝佳选择。",
            "ingredients": [
                {"name": "中筋面粉", "amount": "250克"},
                {"name": "温水", "amount": "130毫升"},
                {"name": "猪肉馅", "amount": "300克"},
                {"name": "葱", "amount": "2根"},
                {"name": "姜", "amount": "15克"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "香油", "amount": "1汤匙"},
                {"name": "鸡汤", "amount": "100毫升"},
                {"name": "白糖", "amount": "1/2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "胡椒粉", "amount": "少许"},
                {"name": "猪皮冻", "amount": "50克（可选）"}
            ],
            "steps": [
                "面粉加水揉成光滑面团，盖湿布醒30分钟",
                "猪肉馅加入料酒、生抽、香油、盐、糖、胡椒粉搅拌至上劲",
                "加入切末的葱姜和鸡汤，继续搅拌",
                "如果有猪皮冻，可以切碎加入增加汤汁",
                "面团分成小剂子，擀成中间厚四周薄的小圆皮",
                "包入肉馅，捏出漂亮的褶皱",
                "笼屉铺上湿布或油纸，摆上小笼包",
                "冷水上锅，大火蒸10分钟",
                "关火后稍待片刻再开盖"
            ],
            "cookingTime": 60,
            "difficulty": "中级掌勺",
            "categories": ["点心", "蒸食", "江南菜"],
            "tastes": ["鲜", "香", "咸"],
            "image": "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        }
    ]
    
    return additional_recipes 