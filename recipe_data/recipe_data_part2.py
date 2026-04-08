def get_more_recipes_part2(current_time):
    """
    返回更多食谱数据来扩充食谱库 - 第二部分
    current_time: 当前时间，用于设置createdAt字段
    """
    additional_recipes = [
        # 西式甜点
        {
            "name": "提拉米苏",
            "description": "意大利经典甜点，口感松软绵密，咖啡与马斯卡彭奶酪的完美结合，甜而不腻。",
            "ingredients": [
                {"name": "马斯卡彭奶酪", "amount": "250克"},
                {"name": "手指饼干", "amount": "150克"},
                {"name": "咖啡", "amount": "100毫升"},
                {"name": "蛋黄", "amount": "3个"},
                {"name": "白糖", "amount": "60克"},
                {"name": "可可粉", "amount": "适量"}
            ],
            "steps": [
                "咖啡煮好放凉",
                "蛋黄加入三分之一的糖打发至浅黄色",
                "马斯卡彭奶酪加入剩余的糖拌匀",
                "将打发的蛋黄和奶酪混合均匀",
                "手指饼干浸入咖啡后迅速取出，铺在容器底部",
                "倒入一半奶酪混合物抹平",
                "再次铺上浸泡过咖啡的手指饼干",
                "倒入剩余奶酪混合物抹平",
                "冷藏4小时以上",
                "食用前撒上可可粉即可"
            ],
            "cookingTime": 240,
            "difficulty": "中级掌勺",
            "categories": ["甜点", "意大利", "下午茶"],
            "tastes": ["甜", "咖啡香"],
            "image": "https://images.unsplash.com/photo-1571877227200-a0d98ea2553d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "法式焦糖布丁",
            "description": "经典法式甜品，口感滑嫩，表面有一层香甜的焦糖，质地细腻，是餐后甜点的不二之选。",
            "ingredients": [
                {"name": "全脂牛奶", "amount": "250毫升"},
                {"name": "淡奶油", "amount": "100毫升"},
                {"name": "香草精", "amount": "1/4茶匙"},
                {"name": "鸡蛋", "amount": "2个"},
                {"name": "蛋黄", "amount": "2个"},
                {"name": "白糖", "amount": "100克（其中50克用于焦糖）"}
            ],
            "steps": [
                "烤箱预热150度",
                "小锅中加入50克糖和1汤匙水，中小火熬至呈深琥珀色",
                "立即倒入模具底部，摇晃均匀",
                "鸡蛋和蛋黄打散，加入剩余的糖搅拌",
                "牛奶和淡奶油微微加热，加入香草精",
                "将奶液慢慢倒入蛋液中，不断搅拌",
                "过滤后倒入已铺好焦糖的模具中",
                "隔水炖约40-45分钟，至布丁中心稍微晃动",
                "取出放凉，冷藏至少2小时",
                "脱模时，用刀沿边缘轻轻划一圈，倒扣在盘中即可"
            ],
            "cookingTime": 180,
            "difficulty": "中级掌勺",
            "categories": ["甜点", "法式", "下午茶"],
            "tastes": ["甜", "奶香"],
            "image": "https://images.unsplash.com/photo-1488477181946-6428a0291777?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 西餐
        {
            "name": "烤牛排",
            "description": "经典西式主菜，外焦里嫩，肉质鲜嫩多汁，香气四溢，简单却不失高级感。",
            "ingredients": [
                {"name": "西冷牛排", "amount": "300克"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "海盐", "amount": "适量"},
                {"name": "迷迭香", "amount": "1小枝"},
                {"name": "蒜瓣", "amount": "2瓣"},
                {"name": "橄榄油", "amount": "1汤匙"},
                {"name": "黄油", "amount": "20克"}
            ],
            "steps": [
                "牛排提前从冰箱取出，回温至室温",
                "用厨房纸吸干表面水分，撒上海盐和黑胡椒",
                "热锅加入橄榄油，油温7成热时放入牛排",
                "每面煎约1-2分钟至表面焦香",
                "加入黄油、蒜瓣和迷迭香，不断舀起锅中油脂浇在牛排上",
                "转小火继续煎至喜欢的熟度（三分熟约煎3分钟，五分熟约煎5分钟）",
                "取出静置5分钟后切片食用"
            ],
            "cookingTime": 20,
            "difficulty": "小试牛刀",
            "categories": ["西餐", "牛肉", "主菜"],
            "tastes": ["香", "鲜", "咸"],
            "image": "https://images.unsplash.com/photo-1558030006-450675393462?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "黑椒蘑菇意面",
            "description": "简单美味的意大利面料理，蘑菇与黑胡椒的香气搭配奶油酱汁，味道浓郁而不腻。",
            "ingredients": [
                {"name": "意大利面", "amount": "200克"},
                {"name": "蘑菇", "amount": "200克"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "大蒜", "amount": "2瓣"},
                {"name": "奶油", "amount": "100毫升"},
                {"name": "帕玛森芝士", "amount": "30克"},
                {"name": "盐", "amount": "适量"},
                {"name": "橄榄油", "amount": "2汤匙"},
                {"name": "欧芹", "amount": "少许（装饰用）"}
            ],
            "steps": [
                "意面根据包装说明煮至八分熟，保留少许煮面水",
                "蘑菇切片，大蒜切末",
                "热锅加入橄榄油，炒香大蒜",
                "加入蘑菇翻炒至金黄",
                "倒入奶油和少许煮面水，加入黑胡椒粉",
                "煮沸后加入意面，翻炒均匀",
                "加入帕玛森芝士拌匀",
                "调整盐和黑胡椒的量",
                "撒上欧芹即可上桌"
            ],
            "cookingTime": 25,
            "difficulty": "小试牛刀",
            "categories": ["意大利", "西餐", "主食"],
            "tastes": ["奶香", "咸", "鲜"],
            "image": "https://images.unsplash.com/photo-1556760544-74068565f05c?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 早餐系列
        {
            "name": "法式吐司",
            "description": "经典的西式早餐，外酥里软，淋上枫糖浆和水果，甜香美味，开启美好一天。",
            "ingredients": [
                {"name": "厚片吐司", "amount": "4片"},
                {"name": "鸡蛋", "amount": "2个"},
                {"name": "牛奶", "amount": "120毫升"},
                {"name": "香草精", "amount": "1/4茶匙"},
                {"name": "肉桂粉", "amount": "少许"},
                {"name": "白糖", "amount": "1汤匙"},
                {"name": "黄油", "amount": "2汤匙"},
                {"name": "枫糖浆", "amount": "适量"},
                {"name": "草莓", "amount": "适量（装饰用）"}
            ],
            "steps": [
                "将鸡蛋、牛奶、香草精、白糖、肉桂粉混合搅拌均匀",
                "吐司片在蛋奶液中浸泡，两面都沾满液体",
                "平底锅热后放入黄油融化",
                "放入浸泡好的吐司，中小火煎至两面金黄",
                "摆盘后淋上枫糖浆，放上切片草莓即可"
            ],
            "cookingTime": 15,
            "difficulty": "初学下厨",
            "categories": ["早餐", "西式", "甜食"],
            "tastes": ["甜", "奶香"],
            "image": "https://images.unsplash.com/photo-1484723091739-30a097e8f929?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "培根蘑菇蛋卷",
            "description": "丰盛的西式早餐，培根的咸香与蘑菇的鲜美完美融合，蛋卷松软可口，营养丰富。",
            "ingredients": [
                {"name": "鸡蛋", "amount": "3个"},
                {"name": "培根", "amount": "3片"},
                {"name": "蘑菇", "amount": "50克"},
                {"name": "洋葱", "amount": "1/4个"},
                {"name": "奶酪碎", "amount": "30克"},
                {"name": "盐", "amount": "适量"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "牛奶", "amount": "30毫升"},
                {"name": "黄油", "amount": "1汤匙"},
                {"name": "香葱", "amount": "少许（装饰用）"}
            ],
            "steps": [
                "培根切小块，蘑菇和洋葱切薄片",
                "鸡蛋打散，加入牛奶、盐和黑胡椒搅拌均匀",
                "平底锅热后放入一半黄油",
                "放入培根煎至微脆，加入蘑菇和洋葱炒软",
                "倒入蛋液，中小火煎至半凝固",
                "撒上奶酪碎，当蛋液几乎凝固时，用铲子将蛋卷对折",
                "再煎30秒左右至奶酪融化",
                "撒上香葱即可"
            ],
            "cookingTime": 15,
            "difficulty": "小试牛刀",
            "categories": ["早餐", "西式", "蛋类料理"],
            "tastes": ["咸", "鲜", "香"],
            "image": "https://images.unsplash.com/photo-1510693206972-df098062cb71?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 健康料理
        {
            "name": "藜麦蔬菜沙拉",
            "description": "健康营养的沙拉，藜麦富含蛋白质和膳食纤维，搭配新鲜蔬菜和果仁，美味又健康。",
            "ingredients": [
                {"name": "藜麦", "amount": "100克"},
                {"name": "黄瓜", "amount": "半根"},
                {"name": "圣女果", "amount": "100克"},
                {"name": "牛油果", "amount": "半个"},
                {"name": "红洋葱", "amount": "四分之一个"},
                {"name": "柠檬汁", "amount": "1汤匙"},
                {"name": "橄榄油", "amount": "2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "核桃碎", "amount": "20克"}
            ],
            "steps": [
                "藜麦冲洗干净，加两倍水煮熟，晾凉",
                "黄瓜切丁，圣女果切半，牛油果切丁，红洋葱切丝",
                "混合橄榄油、柠檬汁、盐和黑胡椒制成调味汁",
                "将所有蔬菜和藜麦放入大碗中",
                "淋上调味汁拌匀",
                "撒上核桃碎即可"
            ],
            "cookingTime": 30,
            "difficulty": "初学下厨",
            "categories": ["沙拉", "健康", "素食"],
            "tastes": ["清爽", "酸", "鲜"],
            "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "烤三文鱼配芦笋",
            "description": "健康低脂的主菜，三文鱼肉质鲜嫩，富含欧米伽3脂肪酸，搭配清脆的芦笋，营养均衡。",
            "ingredients": [
                {"name": "三文鱼排", "amount": "2块（约300克）"},
                {"name": "芦笋", "amount": "200克"},
                {"name": "柠檬", "amount": "1个"},
                {"name": "大蒜", "amount": "2瓣"},
                {"name": "橄榄油", "amount": "2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "迷迭香", "amount": "少许"}
            ],
            "steps": [
                "烤箱预热180度",
                "三文鱼洗净擦干，抹上橄榄油、盐和黑胡椒",
                "芦笋去掉老梗，用余下的橄榄油、盐和黑胡椒调味",
                "柠檬切片，大蒜压扁",
                "烤盘铺上烤纸，放上三文鱼和芦笋",
                "鱼上放柠檬片、大蒜和迷迭香",
                "放入烤箱烤约12-15分钟，至鱼肉熟透且芦笋变软",
                "取出后挤上新鲜柠檬汁即可"
            ],
            "cookingTime": 25,
            "difficulty": "小试牛刀",
            "categories": ["健康", "海鲜", "低脂"],
            "tastes": ["鲜", "咸", "香"],
            "image": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        }
    ]
    
    return additional_recipes 