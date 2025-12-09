import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Alert,
} from '@mui/material';
import {
  People as PeopleIcon,
  Warning as WarningIcon,
  Event as EventIcon,
  LocalOffer as PromotionIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Manager Control Panel
      </Typography>

      <Typography variant="body1" color="text.secondary" gutterBottom>
        Welcome, {user?.name}!
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        {/* System overview */}
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Total Users
              </Typography>
              <Typography variant="h3" color="primary">
                15
              </Typography>
              <Typography variant="body2" color="text.secondary">
                users
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Active Users
              </Typography>
              <Typography variant="h3" color="success.main">
                13
              </Typography>
              <Typography variant="body2" color="text.secondary">
                verified
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending Verification
              </Typography>
              <Typography variant="h3" color="warning.main">
                2
              </Typography>
              <Typography variant="body2" color="text.secondary">
                need review
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Suspicious Transactions
              </Typography>
              <Typography variant="h3" color="error.main">
                0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                need review
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Alert notification */}
        <Grid item xs={12}>
          <Alert severity="info">
            System is running normally, all services are available.
          </Alert>
        </Grid>

        {/* Event management */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Event Management</Typography>
                <Button
                  size="small"
                  onClick={() => navigate('/manage-events')}
                >
                  View All
                </Button>
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Ongoing
                  </Typography>
                  <Typography variant="h4" color="primary">
                    2
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Upcoming
                  </Typography>
                  <Typography variant="h4" color="info.main">
                    5
                  </Typography>
                </Grid>
              </Grid>

              <Button
                variant="contained"
                fullWidth
                startIcon={<EventIcon />}
                onClick={() => navigate('/manage-events')}
                sx={{ mt: 2 }}
              >
                Manage Events
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Promotion management */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Promotion Management</Typography>
                <Button
                  size="small"
                  onClick={() => navigate('/manage-promotions')}
                >
                  View All
                </Button>
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Active Promotions
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    7
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Expiring Soon
                  </Typography>
                  <Typography variant="h4" color="warning.main">
                    1
                  </Typography>
                </Grid>
              </Grid>

              <Button
                variant="contained"
                fullWidth
                startIcon={<PromotionIcon />}
                onClick={() => navigate('/manage-promotions')}
                sx={{ mt: 2 }}
              >
                Manage Promotions
              </Button>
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
                  startIcon={<PeopleIcon />}
                  onClick={() => navigate('/manage-users')}
                >
                  User Management
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/all-transactions')}
                >
                  View All Transactions
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/analytics')}
                >
                  Data Analytics
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

