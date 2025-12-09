import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
} from '@mui/material';
import {
  ShoppingCart as PurchaseIcon,
  Redeem as RedeemIcon,
  Receipt as ReceiptIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function CashierDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Cashier Dashboard
      </Typography>

      <Typography variant="body1" color="text.secondary" gutterBottom>
        Welcome, {user?.name}!
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        {/* Today's statistics */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Transactions Processed Today
              </Typography>
              <Typography variant="h3" color="primary">
                23
              </Typography>
              <Typography variant="body2" color="text.secondary">
                transactions
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Points Issued Today
              </Typography>
              <Typography variant="h3" color="success.main">
                1,850
              </Typography>
              <Typography variant="body2" color="text.secondary">
                points
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Redemptions Processed Today
              </Typography>
              <Typography variant="h3" color="info.main">
                5
              </Typography>
              <Typography variant="body2" color="text.secondary">
                redemptions
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick actions */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" gap={2} flexWrap="wrap" sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<PurchaseIcon />}
                  onClick={() => navigate('/create-purchase')}
                >
                  Create Purchase Transaction
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  size="large"
                  startIcon={<RedeemIcon />}
                  onClick={() => navigate('/process-redemption')}
                >
                  Process Redemption Request
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<ReceiptIcon />}
                  onClick={() => navigate('/my-transactions')}
                >
                  View My Transactions
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Pending redemption requests */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending Redemption Requests
              </Typography>
              <Typography variant="body2" color="text.secondary">
                No pending redemption requests
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Note: After users create redemption requests, cashiers need to scan QR codes or enter transaction IDs to process them
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

