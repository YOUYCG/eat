import os
import logging
import sys
import pymongo
import datetime
import collections
import random
from dotenv import load_dotenv
from recipe_data import get_more_recipes
from recipe_data_part2 import get_more_recipes_part2
from recipe_data_part3 import get_more_recipes_part3
from recipe_data_part4 import get_more_recipes_part4
from recipe_data_part5 import get_more_recipes_part5
from recipe_data_part6 import get_more_recipes_part6
from recipe_data_part7 import get_more_recipes_part7

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)

def get_mongo_client():
    """
    获取MongoDB客户端连接
    """
    # 加载.env文件中的环境变量
    load_dotenv()
    
    # 从环境变量获取MongoDB连接字符串
    mongo_uri = os.getenv("MONGODB_URI")
    if not mongo_uri:
        logging.error("环境变量中未找到MONGODB_URI")
        raise ValueError("请在.env文件中设置MONGODB_URI环境变量")
    
    # 获取数据库名称和集合名称（可选，默认使用eat-app和recipes）
    db_name = os.getenv("DB_NAME", "eat-app")
    collection_name = os.getenv("COLLECTION_NAME", "recipes")
    
    try:
        # 连接MongoDB
        client = pymongo.MongoClient(mongo_uri)
        # 测试连接
        client.admin.command('ping')
        logging.info("成功连接到MongoDB")
        return client, db_name, collection_name
    except Exception as e:
        logging.error(f"连接MongoDB时出错: {str(e)}")
        raise

def fix_recipe_images(recipes):
    """
    修复食谱图片链接
    """
    # 可靠的Unsplash美食图片集合
    food_images = [
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1534939561126-855b8675edd7?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1498837167922-ddd27525d352?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1499028344343-cd173ffc68a9?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1484980972926-edee96e0960d?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1506354666786-959d6d497f1a?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1447279506476-3faec8071eee?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1432139555190-58524dae6a55?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
    ]
    
    # 特定食品类别的图片
    category_images = {
        "川菜": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "粤菜": "https://images.unsplash.com/photo-1518492104633-130d0cc84637?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "甜点": "https://images.unsplash.com/photo-1514330424849-d8d5252a3091?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "海鲜": "https://images.unsplash.com/photo-1565680018092-d27837cfed56?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
        "面食": "https://images.unsplash.com/photo-1551326844-4df70f78d0e9?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80"
    }
    
    for recipe in recipes:
        # 检查某些类别是否存在于食谱分类中
        found_category = False
        for category, img_url in category_images.items():
            if category in recipe.get("categories", []):
                recipe["image"] = img_url
                found_category = True
                break
        
        # 如果没有找到匹配的类别，使用随机食品图片
        if not found_category:
            recipe["image"] = random.choice(food_images)
    
    return recipes

def load_recipe_data():
    """
    加载食谱数据
    如果您希望从其他来源（如CSV、JSON文件）加载数据，请修改此函数
    """
    current_time = datetime.datetime.now()
    
    # Sample recipe data
    original_recipes = [
        {
            "name": "红烧肉",
            "description": "经典家常菜，肥而不腻，口感醇厚，色泽红亮，是餐桌上的常客。",
            "ingredients": [
                {"name": "五花肉", "amount": "500克"},
                {"name": "生姜", "amount": "3片"},
                {"name": "大葱", "amount": "2段"},
                {"name": "料酒", "amount": "1汤匙"},
                {"name": "老抽", "amount": "1汤匙"},
                {"name": "生抽", "amount": "2汤匙"},
                {"name": "冰糖", "amount": "30克"}
            ],
            "steps": [
                "五花肉切成大块，冷水入锅焯水去血水和杂质",
                "锅中放入少许油，倒入冰糖小火熬至焦糖色",
                "放入焯好水的五花肉翻炒至上色",
                "加入葱姜、料酒、生抽、老抽、清水没过肉",
                "大火烧开后转小火炖1小时至肉烂",
                "大火收汁即可"
            ],
            "cookingTime": 90,
            "difficulty": "中级掌勺",
            "categories": ["家常菜", "肉类", "经典"],
            "tastes": ["甜", "咸", "鲜"],
            "image": "https://images.unsplash.com/photo-1551461646-a61e0bd49e9f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        },
        {
            "name": "芒果布丁",
            "description": "清爽香甜的夏日甜品，口感柔滑，色彩鲜艳，是夏天里的一抹清凉。",
            "ingredients": [
                {"name": "芒果", "amount": "2个"},
                {"name": "吉利丁片", "amount": "10克"},
                {"name": "纯牛奶", "amount": "200毫升"},
                {"name": "淡奶油", "amount": "100毫升"},
                {"name": "白砂糖", "amount": "50克"}
            ],
            "steps": [
                "吉利丁片用冷水泡软",
                "芒果去皮去核切小块，取一部分用搅拌机打成芒果泥",
                "锅中加入牛奶和糖加热至糖融化，不要煮沸",
                "加入泡软的吉利丁片搅拌至完全融化",
                "稍微放凉后加入芒果泥和淡奶油混合均匀",
                "倒入模具，放入冰箱冷藏2小时以上",
                "脱模后表面装饰芒果块即可"
            ],
            "cookingTime": 150,
            "difficulty": "初学下厨",
            "categories": ["甜点", "夏日", "冷藏"],
            "tastes": ["甜", "奶香", "水果香"],
            "image": "https://images.unsplash.com/photo-1514330424849-d8d5252a3091?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80",
            "ratings": [],
            "averageRating": 0,
            "createdAt": current_time
        }
    ]
    
    # Get additional recipes from recipe_data.py and extend the list
    additional_recipes = get_more_recipes(current_time)
    all_recipes = original_recipes.copy()
    all_recipes.extend(additional_recipes)
    
    # Add more recipes from recipe_data_part2.py
    more_recipes_part2 = get_more_recipes_part2(current_time)
    all_recipes.extend(more_recipes_part2)
    
    # Add more recipes from recipe_data_part3.py
    more_recipes_part3 = get_more_recipes_part3(current_time)
    all_recipes.extend(more_recipes_part3)
    
    # Add more recipes from recipe_data_part4.py
    more_recipes_part4 = get_more_recipes_part4(current_time)
    all_recipes.extend(more_recipes_part4)
    
    # Add more recipes from recipe_data_part5.py
    more_recipes_part5 = get_more_recipes_part5(current_time)
    all_recipes.extend(more_recipes_part5)
    
    # Add more recipes from recipe_data_part6.py
    more_recipes_part6 = get_more_recipes_part6(current_time)
    all_recipes.extend(more_recipes_part6)
    
    # Add more recipes from recipe_data_part7.py
    more_recipes_part7 = get_more_recipes_part7(current_time)
    all_recipes.extend(more_recipes_part7)
    
    # 修复食谱图片
    all_recipes = fix_recipe_images(all_recipes)
    
    # Remove duplicates based on recipe name
    unique_recipes = []
    recipe_names = set()
    
    for recipe in all_recipes:
        if recipe["name"] not in recipe_names:
            recipe_names.add(recipe["name"])
            unique_recipes.append(recipe)
        else:
            logging.info(f"发现重复食谱: {recipe['name']}, 已跳过")
    
    logging.info(f"成功加载 {len(unique_recipes)} 个唯一食谱")
    return unique_recipes

def insert_recipes(collection, recipes):
    """
    批量插入食谱数据到MongoDB
    """
    try:
        result = collection.insert_many(recipes)
        logging.info(f"成功插入 {len(result.inserted_ids)} 条食谱数据")
        return result.inserted_ids
    except Exception as e:
        logging.error(f"插入食谱数据时出错: {str(e)}")
        raise

def main():
    """
    主函数
    """
    try:
        # 连接MongoDB
        client, db_name, collection_name = get_mongo_client()
        db = client[db_name]
        collection = db[collection_name]
        
        # 加载食谱数据
        recipes = load_recipe_data()
        
        # 插入食谱数据
        insert_recipes(collection, recipes)
        
        # 生成统计报告
        categories_counter = collections.Counter()
        tastes_counter = collections.Counter()
        difficulty_counter = collections.Counter()
        
        for recipe in recipes:
            for category in recipe.get('categories', []):
                categories_counter[category] += 1
            
            for taste in recipe.get('tastes', []):
                tastes_counter[taste] += 1
            
            difficulty_counter[recipe.get('difficulty', '未知')] += 1
        
        # 打印报告
        print("\n--- 食谱数据添加报告 ---")
        print(f"总共添加了 {len(recipes)} 条食谱数据")
        
        print("\n各菜系的食谱数量统计:")
        for category, count in categories_counter.most_common():
            print(f"  {category}: {count}道菜")
        
        print("\n各口味的食谱数量统计:")
        for taste, count in tastes_counter.most_common():
            print(f"  {taste}: {count}道菜")
        
        print("\n各难度级别的食谱数量统计:")
        for difficulty, count in difficulty_counter.most_common():
            print(f"  {difficulty}: {count}道菜")
        
        print("\n遇到的问题及解决方案提示:")
        print("  无明显问题。如果您发现数据加载或插入问题，请检查MongoDB连接字符串和数据格式。")
        print("--- 报告结束 ---\n")
        
    except Exception as e:
        logging.error(f"执行过程中出错: {str(e)}")
    finally:
        if 'client' in locals():
            client.close()
            logging.info("MongoDB连接已关闭")

if __name__ == "__main__":
    main() 