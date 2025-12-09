import api from './axios';

// User-related API
export const usersAPI = {
  // Get current user info
  getMe: () => {
    return api.get('/users/me');
  },

  // Update current user info (supports FormData for avatar upload)
  updateMe: (data) => {
    const config = data instanceof FormData 
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : {};
    return api.patch('/users/me', data, config);
  },

  // Update password
  updatePassword: (oldPassword, newPassword) => {
    return api.patch('/users/me/password', { 
      old: oldPassword, 
      new: newPassword 
    });
  },

  // Get user list (Manager)
  getUsers: (params) => {
    return api.get('/users', { params });
  },

  // Get single user (Cashier+)
  getUser: (userId) => {
    return api.get(`/users/${userId}`);
  },

  // Update user (Manager)
  updateUser: (userId, data) => {
    return api.patch(`/users/${userId}`, data);
  },

  // Create user (Cashier+)
  createUser: (data) => {
    return api.post('/users', data);
  },
};

