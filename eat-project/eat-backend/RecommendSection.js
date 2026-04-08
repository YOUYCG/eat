import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RecommendSection.css';

const RecommendSection = () => {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 获取推荐食谱
  useEffect(() => {
    const fetchRecommendedRecipes = async () => {
      try {
        setLoading(true);
        // 调用后端随机推荐API
        const response = await axios.get('/api/recommend');
        
        if (response.data.success) {
          setRecipes(response.data.data.recipes);
        } else {
          setError('获取推荐食谱失败');
        }
      } catch (err) {
        console.error('获取推荐食谱出错:', err);
        setError('获取推荐食谱时出错');
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendedRecipes();

    // 添加定时器，每10分钟刷新一次推荐
    const refreshInterval = setInterval(() => {
      fetchRecommendedRecipes();
    }, 10 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, []);

  // 刷新推荐列表的函数
  const refreshRecommendations = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/recommend');
      
      if (response.data.success) {
        setRecipes(response.data.data.recipes);
      } else {
        setError('刷新推荐食谱失败');
      }
    } catch (err) {
      console.error('刷新推荐食谱出错:', err);
      setError('刷新推荐食谱时出错');
    } finally {
      setLoading(false);
    }
  };

  // 渲染推荐食谱列表
  const renderRecipes = () => {
    if (loading) {
      return <div className="loading">加载中...</div>;
    }

    if (error) {
      return <div className="error">{error}</div>;
    }

    if (recipes.length === 0) {
      return <div className="no-recipes">暂无推荐食谱</div>;
    }

    // 只显示前3个食谱
    return (
      <div className="recipe-container">
        {recipes.slice(0, 3).map((recipe) => (
          <div key={recipe.name} className="recipe-card">
            <div className="recipe-image">
              <img src={recipe.image} alt={recipe.name} />
              <div className="recipe-difficulty">{recipe.difficulty}</div>
              <div className="recipe-time">{recipe.cookingTime}分钟</div>
            </div>
            <div className="recipe-info">
              <h3 className="recipe-name">{recipe.name}</h3>
              <p className="recipe-description">{recipe.description}</p>
              <div className="recipe-categories">
                {recipe.categories && recipe.categories.map((category, index) => (
                  <span key={index} className="category-tag">{category}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="recommend-section">
      <div className="section-header">
        <span className="section-icon">🍳</span>
        <h2 className="section-title">为您推荐</h2>
        <button 
          className="refresh-button" 
          onClick={refreshRecommendations}
          disabled={loading}
        >
          换一批
        </button>
      </div>
      {renderRecipes()}
    </div>
  );
};

export default RecommendSection; 