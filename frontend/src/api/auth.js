import api from './axios';

// Authentication-related API
export const authAPI = {
    // Login
    login: (utorid, password) => {
        return api.post('/auth/tokens', { utorid, password });
    },

    // Request password reset
    requestReset: (utorid) => {
        return api.post('/auth/resets', { utorid });
    },

    // Reset password
    resetPassword: (resetToken, utorid, password) => {
        return api.post(`/auth/resets/${resetToken}`, { utorid, password });
    },
};

