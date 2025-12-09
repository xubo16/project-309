import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import { transactionsAPI } from '../../api/transactions';
import { useSnackbar } from 'notistack';

export default function ProcessRedemption() {
  const { enqueueSnackbar } = useSnackbar();

  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [transaction, setTransaction] = useState(null);

  const handleSearch = async () => {
    if (!transactionId) {
      enqueueSnackbar('Please enter transaction ID', { variant: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const res = await transactionsAPI.getTransaction(transactionId);
      setTransaction(res.data);

      if (res.data.type !== 'redemption') {
        enqueueSnackbar('This transaction is not a redemption', { variant: 'error' });
        return;
      }

      if (res.data.processedBy) {
        enqueueSnackbar('This redemption has been processed', { variant: 'info' });
      }
    } catch (error) {
      console.error('Failed to fetch transaction:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to fetch transaction',
        { variant: 'error' }
      );
      setTransaction(null);
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    if (!transaction) return;

    // Additional check
    if (transaction.type !== 'redemption') {
      enqueueSnackbar('This transaction is not a redemption', { variant: 'error' });
      return;
    }

    if (transaction.processedBy) {
      enqueueSnackbar('This redemption has been processed', { variant: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const res = await transactionsAPI.processRedemption(transaction.id);
      enqueueSnackbar('Redemption processed successfully! Points deducted', { variant: 'success' });

      // Refresh transaction information
      await handleSearch();
    } catch (error) {
      console.error('Failed to process redemption:', error);
      const errorMessage = error.response?.data?.error || 'Failed to process redemption';
      enqueueSnackbar(
        `Processing failed: ${errorMessage}`,
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Process Redemption Request
      </Typography>

      <Typography variant="body2" color="text.secondary" paragraph>
        Enter the redemption transaction ID or scan the user's redemption QR code
      </Typography>

      <Card>
        <CardContent>
          {/* Search transaction */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Redemption Transaction ID"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="Enter transaction ID"
            />
            <Button
              variant="outlined"
              onClick={handleSearch}
              disabled={loading || !transactionId}
              sx={{ minWidth: '120px' }}
            >
              {loading ? <CircularProgress size={24} /> : 'Search'}
            </Button>
          </Box>

          {/* Transaction information */}
          {transaction && (
            <Box>
              <Alert
                severity={transaction.processedBy ? 'success' : 'info'}
                sx={{ mb: 2 }}
              >
                {transaction.processedBy ? '✅ This redemption has been processed' : '⏳ Pending redemption'}
              </Alert>

              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Transaction Details
                </Typography>
                <Typography variant="body1">
                  <strong>Transaction ID:</strong> {transaction.id}
                </Typography>
                <Typography variant="body1">
                  <strong>User:</strong> {transaction.utorid}
                </Typography>
                <Typography variant="body1" color="error.main">
                  <strong>Redemption Points:</strong> {Math.abs(transaction.amount)} points
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Redemption Amount:</strong> ${(Math.abs(transaction.amount) / 100).toFixed(2)}
                </Typography>
                {transaction.remark && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Remark:</strong> {transaction.remark}
                  </Typography>
                )}
                {transaction.processedBy && (
                  <Typography variant="body2" color="success.main">
                    <strong>Processed By:</strong> {transaction.processedBy}
                  </Typography>
                )}
              </Box>

              {!transaction.processedBy && (
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  onClick={handleProcess}
                  disabled={loading}
                  fullWidth
                >
                  {loading ? <CircularProgress size={24} /> : 'Confirm Process Redemption'}
                </Button>
              )}
            </Box>
          )}

          {!transaction && !loading && (
            <Alert severity="info">
              Please enter redemption transaction ID to search
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Instructions
          </Typography>
          <Typography variant="body2" component="div">
            <ol>
              <li>Have customer create a redemption request in the App</li>
              <li>Scan the customer's redemption QR code or have customer provide the transaction ID</li>
              <li>Enter transaction ID and search</li>
              <li>Verify information and click "Confirm Process Redemption"</li>
              <li>After successful redemption, customer's points will be deducted</li>
            </ol>
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Note: Redemption rate is 1 point = $0.01, i.e., 100 points can be redeemed for $1
          </Alert>
        </CardContent>
      </Card>
    </Box>
  );
}

