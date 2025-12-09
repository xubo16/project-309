import api from './axios';

// Transaction-related API
export const transactionsAPI = {
  // Create purchase transaction (Cashier)
  createPurchase: (data) => {
    return api.post('/transactions', { ...data, type: 'purchase' });
  },

  // Create adjustment transaction (Manager)
  createAdjustment: (data) => {
    return api.post('/transactions', { ...data, type: 'adjustment' });
  },

  // Create redemption request (Regular)
  createRedemption: (data) => {
    return api.post('/users/me/transactions', { ...data, type: 'redemption' });
  },

  // Create transfer (Regular)
  createTransfer: (userId, data) => {
    return api.post(`/users/${userId}/transactions`, { ...data, type: 'transfer' });
  },

  // Process redemption (Cashier)
  processRedemption: (transactionId) => {
    return api.patch(`/transactions/${transactionId}/processed`, { processed: true });
  },

  // Mark suspicious (Manager)
  markSuspicious: (transactionId, suspicious) => {
    return api.patch(`/transactions/${transactionId}/suspicious`, { suspicious });
  },

  // Get my transactions
  getMyTransactions: (params) => {
    return api.get('/users/me/transactions', { params });
  },

  // Get all transactions (Manager)
  getAllTransactions: (params) => {
    return api.get('/transactions', { params });
  },

  // Get single transaction (Manager)
  getTransaction: (transactionId) => {
    return api.get(`/transactions/${transactionId}`);
  },
};

