/**
 * API Service Client for TaskFlow Pro
 */
const BASE_URL = '/api';

const API = {
  // Get token from local storage
  getToken() {
    return localStorage.getItem('tf_token');
  },

  // Save token and user details to local storage
  setSession(token, user) {
    localStorage.setItem('tf_token', token);
    localStorage.setItem('tf_user', JSON.stringify(user));
  },

  // Clear session
  clearSession() {
    localStorage.removeItem('tf_token');
    localStorage.removeItem('tf_user');
  },

  // Get cached user info
  getUser() {
    try {
      const user = localStorage.getItem('tf_user');
      return user ? JSON.parse(user) : null;
    } catch (e) {
      return null;
    }
  },

  // Generic request handler
  async request(endpoint, options = {}) {
    // 1. Proactive check for offline filesystem (double-clicking index.html)
    if (window.location.protocol === 'file:') {
      throw new Error('TaskFlow Pro is loaded via file://. You must start the backend server with "npm start" and visit http://localhost:3000 to run the application.');
    }

    const url = `${BASE_URL}${endpoint}`;
    
    // Set headers
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      
      // 2. Safe JSON Parsing (avoids crash on blank/empty response body)
      let data = {};
      const text = await response.text();
      if (text && text.trim() !== '') {
        try {
          data = JSON.parse(text);
        } catch (e) {
          throw new Error('Server returned an invalid format (non-JSON response). Please check if server is running.');
        }
      }

      if (!response.ok) {
        // Handle token expiration / unauthorized
        if (response.status === 401 && endpoint !== '/auth/login') {
          this.clearSession();
          window.location.href = 'index.html?error=session_expired';
        }
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  },

  // Auth Operations
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setSession(data.token, data.user);
    return data;
  },

  async register(name, email, password) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
  },

  async verifyEmail(token) {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  },

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(token, password) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password })
    });
  },

  async getMe() {
    const user = await this.request('/auth/me');
    localStorage.setItem('tf_user', JSON.stringify(user));
    return user;
  },

  // User details update
  async updateProfile(name) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify({ name })
    });
  },

  async changePassword(oldPassword, newPassword) {
    return this.request('/users/change-password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword, newPassword })
    });
  },

  // Tasks Operations
  async getTasks(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.search) query.append('search', params.search);
    if (params.status) query.append('status', params.status);
    if (params.priority) query.append('priority', params.priority);
    if (params.sortBy) query.append('sortBy', params.sortBy);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/tasks${queryString}`);
  },

  async getTask(id) {
    return this.request(`/tasks/${id}`);
  },

  async createTask(taskData) {
    return this.request('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  },

  async updateTask(id, taskData) {
    return this.request(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });
  },

  async deleteTask(id) {
    return this.request(`/tasks/${id}`, {
      method: 'DELETE'
    });
  },

  async getTaskStats() {
    return this.request('/tasks/stats/summary');
  },

  // Admin Operations
  async adminGetUsers() {
    return this.request('/users');
  },

  async adminDeleteUser(id) {
    return this.request(`/users/${id}`, {
      method: 'DELETE'
    });
  },

  async adminGetUserTasks(userId) {
    return this.request(`/users/${userId}/tasks`);
  }
};
