import api from './axios';
import { transactionsAPI } from './transactions';
import { usersAPI } from './users';
import { eventsAPI } from './events';
import { promotionsAPI } from './promotions';

// Analytics-related API (combining existing APIs)
export const analyticsAPI = {
  // Get all transaction data for analytics
  getAllTransactionsForAnalytics: async (params = {}) => {
    // Get all transactions, no limit
    try {
      const res = await transactionsAPI.getAllTransactions({ ...params, limit: 1000 });
      return res.data;
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      return { count: 0, results: [] };
    }
  },

  // Get all user data
  getAllUsers: async () => {
    const res = await usersAPI.getUsers({ limit: 1000 });
    return res.data;
  },

  // Get all event data
  getAllEvents: async () => {
    const res = await eventsAPI.getEvents({ limit: 1000 });
    return res.data;
  },

  // Get all promotion data
  getAllPromotions: async () => {
    const res = await promotionsAPI.getPromotions({ limit: 1000 });
    return res.data;
  },
};

