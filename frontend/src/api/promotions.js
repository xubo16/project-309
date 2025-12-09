import api from './axios';

// Promotion-related API
export const promotionsAPI = {
  // Get promotion list
  getPromotions: (params) => {
    return api.get('/promotions', { params });
  },

  // Get single promotion
  getPromotion: (promotionId) => {
    return api.get(`/promotions/${promotionId}`);
  },
  
  // Get single promotion (alias, same as getPromotion)
  getPromotionDetail: (promotionId) => {
    return api.get(`/promotions/${promotionId}`);
  },

  // Create promotion (Manager)
  createPromotion: (data) => {
    return api.post('/promotions', data);
  },

  // Update promotion (Manager)
  updatePromotion: (promotionId, data) => {
    return api.patch(`/promotions/${promotionId}`, data);
  },

  // Delete promotion (Manager)
  deletePromotion: (promotionId) => {
    return api.delete(`/promotions/${promotionId}`);
  },
};

