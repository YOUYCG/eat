def get_more_recipes_part3(current_time):
    """
    返回更多食谱数据来扩充食谱库 - 第三部分
    current_time: 当前时间，用于设置createdAt字段
    """
    additional_recipes = [
        # 粤菜系列
        {
            "name": "白切鸡",
            "description": "粤菜经典名肴，肉质鲜嫩多汁，皮爽肉滑，配上特制的蘸料，鲜香可口，是广东人餐桌上的必备佳肴。",
            "ingredients": [
                {"name": "三黄鸡", "amount": "1只（约1.5kg）"},
                {"name": "姜", "amount": "50克"},
                {"name": "葱", "amount": "3根"},
                {"name": "盐", "amount": "适量"},
                {"name": "白胡椒", "amount": "少许"},
                {"name": "料酒", "amount": "2汤匙"},
                {"name": "香油", "amount": "1汤匙"},
                {"name": "蒜末", "amount": "适量（蘸料用）"},
                {"name": "葱白", "amount": "适量（蘸料用）"},
                {"name": "生抽", "amount": "适量（蘸料用）"}
            ],
            "steps": [
                "鸡洗净，沥干水分",
                "锅中加入足够的冷水，放入姜片和葱结",
                "水烧开后放入鸡，中火煮10分钟",
                "关火，盖上锅盖焖20分钟",
                "取出鸡，立即放入冰水中浸泡，使皮肉紧致",
                "蘸料：蒜末、葱白、盐、白胡椒粉、生抽和香油混合",
                "待鸡冷却后切块，配上蘸料即可"
            ],
            "cookingTime": 40,
            "difficulty": "中级掌勺",
            "categories": ["粤菜", "鸡肉", "凉菜"],
            "tastes": ["鲜", "香", "咸"],
            "image": "https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "豉汁蒸排骨",
            "description": "经典粤式蒸菜，排骨鲜嫩多汁，豆豉香气扑鼻，咸鲜适口，是家常宴客的好菜色。",
            "ingredients": [
                {"name": "猪小排", "amount": "500克"},
                {"name": "豆豉", "amount": "2汤匙"},
                {"name": "蒜", "amount": "3瓣"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "白糖", "amount": "1/2茶匙"},
                {"name": "淀粉", "amount": "1茶匙"},
                {"name": "食用油", "amount": "1汤匙"},
                {"name": "红辣椒", "amount": "1个（装饰用）"},
                {"name": "葱花", "amount": "适量（装饰用）"}
            ],
            "steps": [
                "排骨剁成小块，用温水洗净血水",
                "豆豉、蒜切碎，红辣椒切圈",
                "排骨加入豆豉、蒜末、生抽、料酒、白糖、淀粉拌匀",
                "腌制30分钟",
                "蒸锅水烧开，排骨放入盘中，撒上辣椒圈",
                "大火蒸15分钟",
                "取出后淋上热油，撒上葱花即可"
            ],
            "cookingTime": 50,
            "difficulty": "小试牛刀",
            "categories": ["粤菜", "蒸菜", "猪肉"],
            "tastes": ["咸", "鲜", "香"],
            "image": "https://images.unsplash.com/photo-1617692855027-33b014dd5f96?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 川菜系列
        {
            "name": "宫保鸡丁",
            "description": "川菜代表菜肴，鸡肉鲜嫩，花生香脆，辣味适中，咸甜酸辣兼备，是下饭的绝佳选择。",
            "ingredients": [
                {"name": "鸡胸肉", "amount": "300克"},
                {"name": "干辣椒", "amount": "8个"},
                {"name": "花生米", "amount": "50克"},
                {"name": "葱", "amount": "3根"},
                {"name": "姜", "amount": "1小块"},
                {"name": "蒜", "amount": "3瓣"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "白糖", "amount": "1汤匙"},
                {"name": "醋", "amount": "1汤匙"},
                {"name": "淀粉", "amount": "1汤匙"},
                {"name": "食用油", "amount": "3汤匙"},
                {"name": "花椒", "amount": "1茶匙"}
            ],
            "steps": [
                "鸡胸肉切成1.5厘米见方的丁",
                "加入少许盐、料酒、淀粉抓匀腌制15分钟",
                "花生米提前炒熟备用",
                "葱姜蒜切末，干辣椒剪成段",
                "锅热倒油，放入花椒和干辣椒炒出香味",
                "放入葱姜蒜末爆香",
                "倒入鸡丁快速翻炒至变色",
                "加入生抽、白糖、醋调味",
                "勾芡后加入花生米翻炒均匀即可"
            ],
            "cookingTime": 30,
            "difficulty": "中级掌勺",
            "categories": ["川菜", "鸡肉", "炒菜"],
            "tastes": ["辣", "香", "甜", "酸"],
            "image": "https://images.unsplash.com/photo-1525755662778-989d0524087e?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "鱼香肉丝",
            "description": "四川传统名菜，肉丝嫩滑，配料丰富，酸甜辣味俱全，回味无穷，深受大众喜爱。",
            "ingredients": [
                {"name": "猪里脊肉", "amount": "300克"},
                {"name": "木耳", "amount": "30克"},
                {"name": "胡萝卜", "amount": "半根"},
                {"name": "青椒", "amount": "1个"},
                {"name": "姜", "amount": "1小块"},
                {"name": "蒜", "amount": "3瓣"},
                {"name": "葱", "amount": "2根"},
                {"name": "郫县豆瓣酱", "amount": "2汤匙"},
                {"name": "白糖", "amount": "1汤匙"},
                {"name": "醋", "amount": "2汤匙"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "淀粉", "amount": "1汤匙"},
                {"name": "食用油", "amount": "3汤匙"}
            ],
            "steps": [
                "猪里脊切细丝，加入少许盐、料酒、淀粉抓匀腌制15分钟",
                "木耳泡发切丝，胡萝卜、青椒切丝，姜蒜葱切末",
                "锅热倒油，爆香姜蒜",
                "放入肉丝快速翻炒至变色",
                "加入木耳、胡萝卜、青椒继续翻炒",
                "加入豆瓣酱炒出红油",
                "加入白糖、醋、生抽调味",
                "水淀粉勾芡，撒上葱花即可"
            ],
            "cookingTime": 25,
            "difficulty": "中级掌勺",
            "categories": ["川菜", "猪肉", "炒菜"],
            "tastes": ["酸", "甜", "辣", "鲜"],
            "image": "https://images.unsplash.com/photo-1563245372-f21724e3856d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 中式面点
        {
            "name": "豆沙包",
            "description": "传统中式面点，皮薄馅多，豆沙馅香甜细腻，口感绵软，早餐或下午茶的理想选择。",
            "ingredients": [
                {"name": "中筋面粉", "amount": "300克"},
                {"name": "酵母", "amount": "4克"},
                {"name": "温水", "amount": "160毫升"},
                {"name": "白糖", "amount": "30克（面皮）"},
                {"name": "食用油", "amount": "20毫升"},
                {"name": "红豆沙馅", "amount": "300克"}
            ],
            "steps": [
                "面粉加入白糖、酵母混合",
                "慢慢加入温水揉成光滑的面团",
                "加入食用油继续揉至表面光滑有弹性",
                "盖上湿布，温暖处发酵至两倍大（约1小时）",
                "面团排气后分成12等份，揉圆后盖布松弛15分钟",
                "取一个面团按扁，包入约25克豆沙馅",
                "收口朝下放在蒸笼纸上",
                "醒发15分钟",
                "冷水上锅，大火蒸15分钟",
                "关火后焖3分钟再开盖"
            ],
            "cookingTime": 120,
            "difficulty": "中级掌勺",
            "categories": ["面点", "蒸食", "甜食"],
            "tastes": ["甜", "香"],
            "image": "https://images.unsplash.com/photo-1563620915-a8e7839ee747?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "煎饺",
            "description": "外酥里嫩的传统面点，皮薄馅多，煎至金黄，底部酥脆，内馅鲜嫩多汁，风味独特。",
            "ingredients": [
                {"name": "面粉", "amount": "250克"},
                {"name": "温水", "amount": "130毫升"},
                {"name": "猪肉馅", "amount": "300克"},
                {"name": "白菜", "amount": "150克"},
                {"name": "葱", "amount": "2根"},
                {"name": "姜", "amount": "1小块"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "生抽", "amount": "1汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "食用油", "amount": "3汤匙"},
                {"name": "胡椒粉", "amount": "少许"},
                {"name": "水", "amount": "100毫升（煎饺用）"}
            ],
            "steps": [
                "面粉加温水揉成光滑面团，盖湿布醒30分钟",
                "白菜切碎挤干水分，葱姜切末",
                "猪肉馅加入葱姜末、料酒、生抽、盐、胡椒粉搅拌均匀",
                "加入白菜继续搅拌至上劲",
                "面团分成小剂子，擀成薄皮",
                "包入适量馅料，捏紧收口",
                "热锅倒油，放入饺子煎至底部金黄",
                "加入清水盖上锅盖焖煮3分钟",
                "待水分蒸发，饺子底部再次变脆即可"
            ],
            "cookingTime": 60,
            "difficulty": "中级掌勺",
            "categories": ["面点", "煎炸", "主食"],
            "tastes": ["鲜", "香", "咸"],
            "image": "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        # 小吃系列
        {
            "name": "酱香饼",
            "description": "北方传统小吃，香酥可口，甜咸适中，酱香浓郁，层次分明，既可作为早餐，也是美味的小吃。",
            "ingredients": [
                {"name": "面粉", "amount": "300克"},
                {"name": "温水", "amount": "160毫升"},
                {"name": "甜面酱", "amount": "3汤匙"},
                {"name": "花生碎", "amount": "30克"},
                {"name": "葱花", "amount": "2汤匙"},
                {"name": "白芝麻", "amount": "1汤匙"},
                {"name": "五香粉", "amount": "1/2茶匙"},
                {"name": "食用油", "amount": "4汤匙"},
                {"name": "盐", "amount": "1/2茶匙"}
            ],
            "steps": [
                "面粉加盐混合，倒入温水揉成光滑面团",
                "醒面30分钟",
                "甜面酱加入少许水调匀",
                "面团分成6等份，擀成薄圆皮",
                "在面皮上刷一层油，撒上五香粉",
                "涂抹稀释的甜面酱，撒上葱花和花生碎",
                "卷起后再卷成螺旋状，压扁",
                "擀成圆饼形状",
                "平底锅加热，刷油，放入饼坯",
                "中小火煎至两面金黄酥脆",
                "出锅撒上白芝麻"
            ],
            "cookingTime": 45,
            "difficulty": "小试牛刀",
            "categories": ["小吃", "面食", "早餐"],
            "tastes": ["咸", "香", "酱香"],
            "image": "https://images.unsplash.com/photo-1515543904379-3d757abe62ea?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "糖醋里脊",
            "description": "经典中式菜肴，外酥里嫩，酸甜可口，色泽红亮，既是家常菜，也是宴客佳品。",
            "ingredients": [
                {"name": "猪里脊肉", "amount": "300克"},
                {"name": "淀粉", "amount": "100克"},
                {"name": "鸡蛋", "amount": "1个"},
                {"name": "白糖", "amount": "3汤匙"},
                {"name": "醋", "amount": "3汤匙"},
                {"name": "番茄酱", "amount": "2汤匙"},
                {"name": "盐", "amount": "适量"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "食用油", "amount": "500毫升（炸用）"},
                {"name": "香菜", "amount": "少许（装饰用）"}
            ],
            "steps": [
                "里脊肉切成4厘米长、1厘米宽的条",
                "加入盐、料酒腌制10分钟",
                "里脊肉加入鸡蛋和淀粉搅拌均匀",
                "油锅烧至七成热，放入肉条炸至金黄",
                "捞出沥油，二次复炸使外表更脆",
                "锅中留少许底油，倒入白糖炒至微微变色",
                "加入醋和番茄酱，煮沸成糖醋汁",
                "倒入炸好的里脊肉，快速翻炒均匀",
                "装盘后撒上香菜末即可"
            ],
            "cookingTime": 30,
            "difficulty": "中级掌勺",
            "categories": ["炒菜", "猪肉", "宴客菜"],
            "tastes": ["酸", "甜", "香"],
            "image": "https://images.unsplash.com/photo-1581184953963-d15972933fa1?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        }
    ]
    
    return additional_recipes 