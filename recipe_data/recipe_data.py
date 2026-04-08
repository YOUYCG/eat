def get_more_recipes(current_time):
    """
    返回一组食谱数据来扩充食谱库 - 第一部分
    current_time: 当前时间，用于设置createdAt字段
    """
    additional_recipes = [
        {
            "name": "麻婆豆腐",
            "description": "四川传统名菜，麻辣鲜香，豆腐嫩滑，肉末鲜香，一道经典的下饭菜。",
            "ingredients": [
                {"name": "豆腐", "amount": "1块"},
                {"name": "牛肉末", "amount": "50克"},
                {"name": "豆瓣酱", "amount": "2汤匙"},
                {"name": "花椒粉", "amount": "1茶匙"},
                {"name": "蒜末", "amount": "1汤匙"},
                {"name": "姜末", "amount": "1茶匙"}
            ],
            "steps": [
                "豆腐切块，焯水备用。",
                "热锅凉油，下牛肉末炒散。",
                "加入豆瓣酱、蒜末、姜末炒香。",
                "加入适量水，放入豆腐，煮沸后转小火。",
                "勾芡，撒上花椒粉即可。"
            ],
            "cookingTime": 20,
            "difficulty": "小试牛刀",
            "categories": ["川菜", "家常菜", "下饭菜"],
            "tastes": ["麻", "辣", "咸"],
            "image": "https://images.unsplash.com/photo-1582196016295-f8c8bd4b3a99?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "蒜蓉西兰花",
            "description": "营养健康的素食菜肴，西兰花翠绿鲜嫩，蒜香浓郁，清淡可口又营养丰富。",
            "ingredients": [
                {"name": "西兰花", "amount": "1颗"},
                {"name": "大蒜", "amount": "5瓣"},
                {"name": "盐", "amount": "0.5茶匙"},
                {"name": "食用油", "amount": "1汤匙"}
            ],
            "steps": [
                "西兰花切小朵，洗净，焯水备用。",
                "大蒜切末。",
                "热锅凉油，爆香蒜末。",
                "加入西兰花，快速翻炒。",
                "加盐调味即可。"
            ],
            "cookingTime": 15,
            "difficulty": "初学下厨",
            "categories": ["家常菜", "素食", "快手菜"],
            "tastes": ["鲜", "咸", "蒜香"],
            "image": "https://images.unsplash.com/photo-1583773181664-aa397287a0b0?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "意大利肉酱面",
            "description": "经典的意大利面食，肉酱浓郁，番茄的酸甜与肉末的鲜香完美结合，风味独特。",
            "ingredients": [
                {"name": "意大利面", "amount": "200克"},
                {"name": "牛肉末", "amount": "150克"},
                {"name": "番茄", "amount": "2个"},
                {"name": "洋葱", "amount": "半个"},
                {"name": "大蒜", "amount": "2瓣"},
                {"name": "番茄酱", "amount": "2汤匙"},
                {"name": "红酒", "amount": "50毫升 (可选)"},
                {"name": "橄榄油", "amount": "适量"},
                {"name": "盐", "amount": "适量"},
                {"name": "黑胡椒", "amount": "适量"},
                {"name": "芝士粉", "amount": "适量 (可选)"}
            ],
            "steps": [
                "意大利面按照包装说明煮熟，捞出沥干，拌少许橄榄油防止粘连。",
                "番茄去皮切丁，洋葱、大蒜切末。",
                "锅中倒橄榄油烧热，下洋葱末、蒜末炒香。",
                "加入牛肉末炒至变色。",
                "加入番茄丁翻炒至出汁，加入番茄酱和红酒（如果使用）炒匀。",
                "加入适量水或高汤，小火慢炖20-30分钟，期间加盐和黑胡椒调味。",
                "将煮好的肉酱淋在意大利面上，撒上芝士粉即可。"
            ],
            "cookingTime": 45,
            "difficulty": "中级掌勺",
            "categories": ["意大利菜", "西餐", "主食"],
            "tastes": ["酸", "鲜", "咸"],
            "image": "https://images.unsplash.com/photo-1571167366136-b57e07761625?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "日式照烧鸡腿饭",
            "description": "日式经典料理，鸡肉鲜嫩多汁，照烧酱汁甜咸适中，搭配米饭非常美味。",
            "ingredients": [
                {"name": "鸡腿", "amount": "2只"},
                {"name": "米饭", "amount": "2碗"},
                {"name": "西兰花", "amount": "几朵"},
                {"name": "胡萝卜", "amount": "半根"},
                {"name": "照烧汁酱油", "amount": "3汤匙"},
                {"name": "味醂", "amount": "2汤匙"},
                {"name": "清酒（或料酒）", "amount": "1汤匙"},
                {"name": "糖", "amount": "1汤匙"},
                {"name": "姜末", "amount": "少许"}
            ],
            "steps": [
                "鸡腿去骨，用刀背拍松，加入少许盐和黑胡椒腌制15分钟。",
                "调制照烧汁：将酱油、味醂、清酒、糖、姜末混合均匀。",
                "平底锅倒少许油，鸡皮朝下，中小火煎至金黄酥脆，翻面煎熟。",
                "倒出锅中多余的油，倒入照烧汁，小火煮至汤汁浓稠，期间不断将酱汁淋在鸡腿上。",
                "西兰花、胡萝卜片焯水。",
                "米饭盛碗，铺上切好的照烧鸡腿肉，配上蔬菜即可。"
            ],
            "cookingTime": 35,
            "difficulty": "中级掌勺",
            "categories": ["日本料理", "主食", "家常菜"],
            "tastes": ["甜", "咸", "鲜"],
            "image": "https://images.unsplash.com/photo-1600626333520-76c3a677c9bb?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "泰式绿咖喱鸡",
            "description": "泰国经典咖喱，椰奶的浓郁与绿咖喱的辛辣相结合，香味浓郁，口感丰富。",
            "ingredients": [
                {"name": "鸡胸肉", "amount": "250克"},
                {"name": "绿咖喱酱", "amount": "2汤匙"},
                {"name": "椰奶", "amount": "400毫升"},
                {"name": "竹笋", "amount": "100克 (罐头或新鲜)"},
                {"name": "泰国茄子（或小圆茄）", "amount": "5-6个"},
                {"name": "青豆", "amount": "50克"},
                {"name": "红辣椒", "amount": "1个 (装饰用，可选)"},
                {"name": "鱼露", "amount": "1汤匙"},
                {"name": "糖", "amount": "1茶匙"},
                {"name": "罗勒叶", "amount": "一把"}
            ],
            "steps": [
                "鸡胸肉切片或切块。",
                "泰国茄子切块，竹笋切片。",
                "锅中倒入少量椰奶（较浓稠部分），加入绿咖喱酱，小火炒出香味。",
                "加入鸡肉，翻炒至变色。",
                "倒入剩余的椰奶，煮沸。",
                "加入竹笋、茄子、青豆，煮至蔬菜变软。",
                "加入鱼露和糖调味。",
                "出锅前加入罗勒叶和切片的红辣椒即可。搭配米饭食用。"
            ],
            "cookingTime": 30,
            "difficulty": "中级掌勺",
            "categories": ["泰国菜", "咖喱", "异国料理"],
            "tastes": ["辣", "香", "咸", "微甜"],
            "image": "https://images.unsplash.com/photo-1574484284002-952d92456975?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "清炒时蔬",
            "description": "简单清爽的健康素菜，保留蔬菜的鲜嫩口感和营养，适合日常饮食。",
            "ingredients": [
                {"name": "时令蔬菜（如上海青、菜心）", "amount": "300克"},
                {"name": "蒜末", "amount": "1茶匙"},
                {"name": "盐", "amount": "0.5茶匙"},
                {"name": "食用油", "amount": "1汤匙"}
            ],
            "steps": [
                "蔬菜洗净，沥干水分。",
                "热锅凉油，爆香蒜末。",
                "加入蔬菜，大火快速翻炒。",
                "待蔬菜变软，加盐调味即可。"
            ],
            "cookingTime": 8,
            "difficulty": "初学下厨",
            "categories": ["家常菜", "素食", "快手菜"],
            "tastes": ["鲜", "清淡"],
            "image": "https://images.unsplash.com/photo-1589927961257-a9ba450565c2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "香菇滑鸡粥",
            "description": "滋补养胃的粥品，米粒软糯，鸡肉滑嫩，香菇鲜香，营养丰富，适合早餐或夜宵。",
            "ingredients": [
                {"name": "大米", "amount": "1杯"},
                {"name": "鸡胸肉或鸡腿肉", "amount": "100克"},
                {"name": "干香菇", "amount": "5朵"},
                {"name": "姜丝", "amount": "适量"},
                {"name": "葱花", "amount": "适量"},
                {"name": "盐", "amount": "适量"},
                {"name": "白胡椒粉", "amount": "少许"},
                {"name": "生抽", "amount": "1茶匙"},
                {"name": "淀粉", "amount": "1茶匙"}
            ],
            "steps": [
                "大米淘洗干净，加适量水浸泡30分钟。",
                "干香菇用温水泡发，去蒂切片，香菇水留用。",
                "鸡肉切丁或切丝，用生抽、淀粉、少许盐和油腌制15分钟。",
                "将泡好的大米和适量水（可加入部分香菇水）倒入锅中，大火煮沸后转小火。",
                "煮约20分钟至米粒开花，加入香菇片和姜丝继续煮10分钟。",
                "加入腌制好的鸡肉，用勺子搅散，煮至鸡肉变白熟透。",
                "加盐和白胡椒粉调味，撒上葱花即可。"
            ],
            "cookingTime": 50,
            "difficulty": "小试牛刀",
            "categories": ["粤菜", "粥品", "早餐"],
            "tastes": ["鲜", "咸", "清淡"],
            "image": "https://images.unsplash.com/photo-1626231877089-1dee5b2b4c3d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "白灼虾",
            "description": "粤菜经典做法，保留了虾的鲜甜原味，肉质Q弹，蘸料提味，简单却美味。",
            "ingredients": [
                {"name": "新鲜基围虾", "amount": "500克"},
                {"name": "姜片", "amount": "3片"},
                {"name": "葱段", "amount": "2段"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "蘸料：生抽、香醋、姜末、蒜末、小米辣（可选）", "amount": "适量"}
            ],
            "steps": [
                "基围虾洗净，剪去虾须，挑去虾线。",
                "锅中加足量水，放入姜片、葱段、料酒，大火烧开。",
                "水开后放入处理好的虾，煮约2-3分钟，待虾身变红卷曲即可捞出。",
                "立即将焯好的虾放入冰水中浸泡片刻，使虾肉更紧实Q弹（可选）。",
                "制作蘸料：将生抽、香醋、姜末、蒜末、小米辣（如果喜欢辣）混合均匀。",
                "虾沥干水分装盘，搭配蘸料食用。"
            ],
            "cookingTime": 10,
            "difficulty": "小试牛刀",
            "categories": ["粤菜", "海鲜", "家常菜"],
            "tastes": ["鲜", "咸", "微辣"],
            "image": "https://images.unsplash.com/photo-1565680018092-d27837cfed56?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        }
    ]
    
    return additional_recipes 