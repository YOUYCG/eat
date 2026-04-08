import { defineStore } from 'pinia';
import axiosInstance from '../utils/axios';

export const useCommunityStore = defineStore('community', {
  state: () => ({
    posts: [],
    userPosts: [],
    currentPost: null,
    comments: [],
    loading: false,
    error: null,
    totalPosts: 0,
    currentPage: 1,
    pageSize: 10
  }),

  getters: {
    getPostById: (state) => (id) => {
      return state.posts.find(post => post._id === id) || null;
    },

    hasMorePosts: (state) => {
      return state.totalPosts > state.posts.length;
    }
  },

  actions: {
    // 获取社区帖子列表
    async fetchPosts({ page = 1, limit = 10, category = null, sortBy = 'createdAt', order = 'desc' } = {}) {
      this.loading = true;
      this.error = null;

      try {
        let url = `/posts?page=${page}&limit=${limit}&sortBy=${sortBy}&order=${order}`;

        if (category) {
          url += `&category=${category}`;
        }

        const response = await axiosInstance.get(url);

        if (page === 1) {
          this.posts = response.data.posts;
        } else {
          this.posts = [...this.posts, ...response.data.posts];
        }

        this.totalPosts = response.data.total;
        this.currentPage = page;
        this.pageSize = limit;

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '获取帖子失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 获取单个帖子详情
    async fetchPostById(postId) {
      this.loading = true;
      this.error = null;

      try {
        console.log('开始获取帖子详情，ID:', postId);

        if (!postId) {
          console.error('帖子ID为空');
          throw new Error('帖子ID不能为空');
        }

        const response = await axiosInstance.get(`/posts/${postId}`);
        console.log('获取帖子详情成功，响应数据:', response.data);

        if (!response.data) {
          console.error('帖子数据为空');
          throw new Error('帖子数据为空');
        }

        this.currentPost = response.data;
        return response.data;
      } catch (error) {
        console.error('获取帖子详情失败:', error);

        // 详细记录错误信息
        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        this.error = error.response?.data?.message || '获取帖子详情失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 获取帖子评论
    async fetchComments(postId) {
      this.loading = true;
      this.error = null;

      try {
        const response = await axiosInstance.get(`/posts/${postId}/comments`);
        this.comments = response.data;
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '获取评论失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 创建新帖子
    async createPost(postData) {
      this.loading = true;
      this.error = null;

      try {
        console.log('开始创建帖子，请求URL:', `/posts`);

        // 如果是FormData对象，记录一些调试信息
        if (postData instanceof FormData) {
          console.log('发送FormData数据，包含的字段:', [...postData.keys()]);

          // 检查图片文件
          if (postData.has('images')) {
            const imageFiles = postData.getAll('images');
            console.log('包含图片文件，数量:', imageFiles.length);

            // 输出每个图片文件的信息
            imageFiles.forEach((file, index) => {
              console.log(`图片 ${index + 1}:`, {
                name: file.name,
                type: file.type,
                size: file.size,
                lastModified: new Date(file.lastModified).toISOString()
              });
            });
          } else {
            console.warn('FormData中没有找到images字段');
          }

          // 检查其他字段
          console.log('FormData中的文本字段:');
          for (const key of postData.keys()) {
            if (key !== 'images') {
              console.log(`- ${key}:`, postData.get(key));
            }
          }
        } else {
          console.log('发送JSON数据:', postData);
        }

        console.log('发送请求...');
        const response = await axiosInstance.post(`/posts`, postData);
        console.log('创建帖子成功，响应数据:', response.data);

        // 检查响应中的图片字段
        if (response.data.images) {
          console.log('响应中的图片数据:', response.data.images);
        } else {
          console.warn('响应中没有图片数据或图片数组为空');
        }

        // 将新帖子添加到列表开头
        this.posts.unshift(response.data);
        this.totalPosts += 1;
        return response.data;
      } catch (error) {
        console.error('创建帖子失败:', error);

        if (error.response) {
          console.error('错误状态码:', error.response.status);
          console.error('错误数据:', error.response.data);
        } else if (error.request) {
          console.error('未收到响应，请求:', error.request);
        } else {
          console.error('请求配置错误:', error.message);
        }

        this.error = error.response?.data?.message || '创建帖子失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 更新帖子
    async updatePost(postId, postData) {
      this.loading = true;
      this.error = null;

      try {
        const response = await axiosInstance.put(`/posts/${postId}`, postData);

        // 更新状态中的帖子
        const index = this.posts.findIndex(post => post._id === postId);
        if (index !== -1) {
          this.posts[index] = response.data;
        }

        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost = response.data;
        }

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '更新帖子失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 删除帖子
    async deletePost(postId) {
      this.loading = true;
      this.error = null;

      try {
        await axiosInstance.delete(`/posts/${postId}`);

        // 从状态中移除帖子
        this.posts = this.posts.filter(post => post._id !== postId);
        this.totalPosts -= 1;

        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost = null;
        }

        return true;
      } catch (error) {
        this.error = error.response?.data?.message || '删除帖子失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 添加评论
    async addComment(postId, commentData) {
      this.loading = true;
      this.error = null;

      try {
        console.log('添加评论，数据:', commentData);
        const response = await axiosInstance.post(`/posts/${postId}/comments`, commentData);
        const newComment = response.data;
        console.log('服务器返回的新评论:', newComment);

        // 处理评论添加到状态
        if (newComment.parentId) {
          // 如果是回复，找到父评论并添加到其children中
          const parentComment = this.comments.find(c => 
            c._id === newComment.parentId || c.id === newComment.parentId
          );
          
          if (parentComment) {
            // 确保父评论有children数组
            if (!parentComment.children) {
              parentComment.children = [];
            }
            // 添加到父评论的子评论中
            parentComment.children.push(newComment);
            console.log('将回复添加到父评论的children中');
          } else {
            // 如果找不到父评论（可能是新加载的评论），添加到顶层
            console.log('未找到父评论，将回复添加到顶层');
            this.comments.unshift(newComment);
          }
        } else {
          // 如果是顶级评论，添加到评论列表开头
          console.log('添加顶级评论到列表开头');
          this.comments.unshift(newComment);
        }

        // 更新帖子的评论计数
        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost.commentCount = (this.currentPost.commentCount || 0) + 1;
        }

        const postIndex = this.posts.findIndex(post => post._id === postId);
        if (postIndex !== -1) {
          this.posts[postIndex].commentCount = (this.posts[postIndex].commentCount || 0) + 1;
        }

        return newComment;
      } catch (error) {
        console.error('添加评论失败:', error);
        this.error = error.response?.data?.message || '添加评论失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 删除评论
    async deleteComment(postId, commentId) {
      this.loading = true;
      this.error = null;

      try {
        console.log('删除评论，ID:', commentId);
        const response = await axiosInstance.delete(`/posts/${postId}/comments/${commentId}`);
        const result = response.data;
        console.log('删除评论结果:', result);

        // 从状态中移除评论
        // 首先检查是否为顶级评论
        const topLevelIndex = this.comments.findIndex(c => c._id === commentId || c.id === commentId);
        
        if (topLevelIndex > -1) {
          // 直接从评论列表中删除
          this.comments.splice(topLevelIndex, 1);
          console.log('从顶级评论中删除');
        } else {
          // 从子评论中查找并删除
          for (let parentComment of this.comments) {
            if (parentComment.children && parentComment.children.length > 0) {
              const childIndex = parentComment.children.findIndex(c => c._id === commentId || c.id === commentId);
              
              if (childIndex > -1) {
                // 从子评论列表中删除
                parentComment.children.splice(childIndex, 1);
                console.log('从子评论中删除');
                break;
              }
            }
          }
        }

        // 更新帖子的评论计数
        const deletedCount = result.deletedCount || 1;
        
        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost.commentCount = Math.max(0, (this.currentPost.commentCount || 0) - deletedCount);
        }

        const postIndex = this.posts.findIndex(post => post._id === postId);
        if (postIndex !== -1) {
          this.posts[postIndex].commentCount = Math.max(0, (this.posts[postIndex].commentCount || 0) - deletedCount);
        }

        return true;
      } catch (error) {
        console.error('删除评论失败:', error);
        this.error = error.response?.data?.message || '删除评论失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 获取用户的帖子
    async fetchUserPosts(userId) {
      this.loading = true;
      this.error = null;

      try {
        const response = await axiosInstance.get(`/users/${userId}/posts`);
        this.userPosts = response.data;
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '获取用户帖子失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    // 点赞帖子
    async likePost(postId) {
      this.error = null;

      try {
        const response = await axiosInstance.post(`/posts/${postId}/like`);

        // 更新帖子的点赞状态
        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost.likes = response.data.likes;
          this.currentPost.isLiked = true;
        }

        const postIndex = this.posts.findIndex(post => post._id === postId);
        if (postIndex !== -1) {
          this.posts[postIndex].likes = response.data.likes;
          this.posts[postIndex].isLiked = true;
        }

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '点赞失败';
        throw error;
      }
    },

    // 取消点赞帖子
    async unlikePost(postId) {
      this.error = null;

      try {
        const response = await axiosInstance.post(`/posts/${postId}/unlike`);

        // 更新帖子的点赞状态
        if (this.currentPost && this.currentPost._id === postId) {
          this.currentPost.likes = response.data.likes;
          this.currentPost.isLiked = false;
        }

        const postIndex = this.posts.findIndex(post => post._id === postId);
        if (postIndex !== -1) {
          this.posts[postIndex].likes = response.data.likes;
          this.posts[postIndex].isLiked = false;
        }

        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || '取消点赞失败';
        throw error;
      }
    },

    // 清除当前帖子和评论
    clearCurrentPost() {
      this.currentPost = null;
      this.comments = [];
    },

    // 重置状态
    resetState() {
      this.posts = [];
      this.userPosts = [];
      this.currentPost = null;
      this.comments = [];
      this.loading = false;
      this.error = null;
      this.totalPosts = 0;
      this.currentPage = 1;
    }
  }
});