import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { analyticsAPI } from '../../api/analytics';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

export default function AnalyticsDashboard() {
  const { enqueueSnackbar } = useSnackbar();
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    transactions: [],
    users: [],
    events: [],
    promotions: [],
  });
  const [timeRange, setTimeRange] = useState('all'); // 'all', 'week', 'month', 'year'

  useEffect(() => {
    if (hasRole('manager')) {
      fetchAnalyticsData();
    }
  }, [hasRole, timeRange]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const [transactionsRes, usersRes, eventsRes, promotionsRes] = await Promise.all([
        analyticsAPI.getAllTransactionsForAnalytics(),
        analyticsAPI.getAllUsers(),
        analyticsAPI.getAllEvents(),
        analyticsAPI.getAllPromotions(),
      ]);

      setStats({
        transactions: transactionsRes.results || [],
        users: usersRes.results || [],
        events: eventsRes.results || [],
        promotions: promotionsRes.results || [],
      });
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
      enqueueSnackbar('Failed to load analytics data', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const calculateStats = () => {
    const { transactions, users, events, promotions } = stats;
    const now = new Date();

    // Filter time range
    let filteredTransactions = transactions;
    if (timeRange !== 'all') {
      const cutoffDate = new Date();
      if (timeRange === 'week') {
        cutoffDate.setDate(cutoffDate.getDate() - 7);
      } else if (timeRange === 'month') {
        cutoffDate.setMonth(cutoffDate.getMonth() - 1);
      } else if (timeRange === 'year') {
        cutoffDate.setFullYear(cutoffDate.getFullYear() - 1);
      }
      // Note: Backend returned transactions may not have createdAt field, need to get complete data from API
      // Temporarily not filtering by time, showing all data
      // filteredTransactions = transactions.filter(t => {
      //   const createdAt = t.createdAt ? new Date(t.createdAt) : null;
      //   return createdAt && createdAt >= cutoffDate;
      // });
    }

    // Transaction statistics
    const transactionStats = {
      total: filteredTransactions.length,
      byType: {
        purchase: filteredTransactions.filter(t => t.type === 'purchase').length,
        redemption: filteredTransactions.filter(t => t.type === 'redemption').length,
        transfer: filteredTransactions.filter(t => t.type === 'transfer').length,
        adjustment: filteredTransactions.filter(t => t.type === 'adjustment').length,
        event: filteredTransactions.filter(t => t.type === 'event').length,
      },
      totalPointsEarned: filteredTransactions
        .filter(t => t.amount > 0)
        .reduce((sum, t) => sum + t.amount, 0),
      totalPointsSpent: Math.abs(
        filteredTransactions
          .filter(t => t.amount < 0)
          .reduce((sum, t) => sum + t.amount, 0)
      ),
      totalRevenue: filteredTransactions
        .filter(t => t.type === 'purchase' && t.spent)
        .reduce((sum, t) => sum + (t.spent || 0), 0),
      suspicious: filteredTransactions.filter(t => t.suspicious).length,
    };

    // User statistics
    const userStats = {
      total: users.length,
      byRole: {
        regular: users.filter(u => u.role === 'regular').length,
        cashier: users.filter(u => u.role === 'cashier').length,
        manager: users.filter(u => u.role === 'manager').length,
        superuser: users.filter(u => u.role === 'superuser').length,
      },
      verified: users.filter(u => u.verified).length,
      activated: users.filter(u => u.lastLogin).length,
      totalPoints: users.reduce((sum, u) => sum + (u.points || 0), 0),
    };

    // Event statistics
    const eventStats = {
      total: events.length,
      published: events.filter(e => e.published).length,
      upcoming: events.filter(e => new Date(e.startTime) > now).length,
      ongoing: events.filter(
        e => new Date(e.startTime) <= now && new Date(e.endTime) > now
      ).length,
      ended: events.filter(e => new Date(e.endTime) <= now).length,
      totalGuests: events.reduce((sum, e) => sum + (e.numGuests || 0), 0),
      totalPointsAwarded: events.reduce((sum, e) => sum + (e.pointsAwarded || 0), 0),
    };

    // Promotion statistics
    const promotionStats = {
      total: promotions.length,
      active: promotions.filter(
        p => new Date(p.startTime) <= now && new Date(p.endTime) > now
      ).length,
      byType: {
        automatic: promotions.filter(p => p.type === 'automatic').length,
        oneTime: promotions.filter(p => p.type === 'one-time').length,
      },
    };

    return {
      transactions: transactionStats,
      users: userStats,
      events: eventStats,
      promotions: promotionStats,
    };
  };

  if (!hasRole('manager')) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You do not have permission to access this page.</Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  const analytics = calculateStats();

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Analytics Dashboard</Typography>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="week">Last 7 Days</MenuItem>
            <MenuItem value="month">Last 30 Days</MenuItem>
            <MenuItem value="year">Last Year</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Transaction statistics */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Typography variant="h5" gutterBottom>
            Transaction Statistics
          </Typography>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom variant="body2">
                Total Transactions
              </Typography>
              <Typography variant="h4">{analytics.transactions.total}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom variant="body2">
                Total Points Earned
              </Typography>
              <Typography variant="h4" color="success.main">
                {analytics.transactions.totalPointsEarned.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom variant="body2">
                Total Points Spent
              </Typography>
              <Typography variant="h4" color="error.main">
                {analytics.transactions.totalPointsSpent.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom variant="body2">
                Total Revenue ($)
              </Typography>
              <Typography variant="h4" color="primary.main">
                ${analytics.transactions.totalRevenue.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Chart visualizations */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {/* Transaction type distribution pie chart */}
        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Transaction Type Distribution
              </Typography>
              {analytics.transactions.total > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={Object.entries(analytics.transactions.byType)
                        .filter(([_, count]) => count > 0)
                        .map(([type, count]) => ({
                          name:
                            type === 'purchase'
                              ? 'Purchase'
                              : type === 'redemption'
                                ? 'Redemption'
                                : type === 'transfer'
                                  ? 'Transfer'
                                  : type === 'adjustment'
                                    ? 'Adjustment'
                                    : 'Event',
                          value: count,
                        }))}
                      cx="50%"
                      cy="40%"
                      labelLine={false}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={65}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {Object.entries(analytics.transactions.byType)
                        .filter(([_, count]) => count > 0)
                        .map((_, index) => {
                          const colors = ['#1976d2', '#2e7d32', '#ed6c02', '#d32f2f', '#9c27b0'];
                          return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                        })}
                    </Pie>
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{ fontSize: '12px' }}
                    />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography color="text.secondary">No transaction data</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* User role distribution pie chart */}
        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                User Role Distribution
              </Typography>
              {analytics.users.total > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={Object.entries(analytics.users.byRole)
                        .filter(([_, count]) => count > 0)
                        .map(([role, count]) => ({
                          name:
                            role === 'regular'
                              ? 'Regular User'
                              : role === 'cashier'
                                ? 'Cashier'
                                : role === 'manager'
                                  ? 'Manager'
                                  : 'Superuser',
                          value: count,
                        }))}
                      cx="50%"
                      cy="40%"
                      labelLine={false}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={65}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {Object.entries(analytics.users.byRole)
                        .filter(([_, count]) => count > 0)
                        .map((_, index) => {
                          const colors = ['#1976d2', '#2e7d32', '#ed6c02', '#d32f2f'];
                          return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                        })}
                    </Pie>
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      wrapperStyle={{ fontSize: '12px' }}
                    />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography color="text.secondary">No user data</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Points flow bar chart */}
        <Grid item xs={12} sm={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Points Flow Analysis
              </Typography>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={[
                    {
                      name: 'Points Earned',
                      value: analytics.transactions.totalPointsEarned,
                    },
                    {
                      name: 'Points Spent',
                      value: analytics.transactions.totalPointsSpent,
                    },
                  ]}
                  margin={{ top: 20, right: 20, left: 20, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 13 }}
                    interval={0}
                    angle={0}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    width={60}
                  />
                  <Tooltip
                    formatter={(value) => value.toLocaleString()}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}
                  />
                  <Bar dataKey="value" fill="#1976d2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Promotion type distribution */}
        <Grid item xs={12} sm={6} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Promotion Type Distribution
              </Typography>
              {analytics.promotions.total > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={[
                      {
                        name: 'Automatic',
                        value: analytics.promotions.byType.automatic,
                      },
                      {
                        name: 'One-time',
                        value: analytics.promotions.byType.oneTime,
                      },
                    ]}
                    margin={{ top: 20, right: 20, left: 20, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 13 }}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      width={60}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                    <Bar dataKey="value" fill="#2e7d32" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography color="text.secondary">No promotion data</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Event status distribution */}
        <Grid item xs={12} sm={6} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Event Status Distribution
              </Typography>
              {analytics.events.total > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={[
                      {
                        name: 'Published',
                        value: analytics.events.published,
                      },
                      {
                        name: 'Upcoming',
                        value: analytics.events.upcoming,
                      },
                      {
                        name: 'Ongoing',
                        value: analytics.events.ongoing,
                      },
                      {
                        name: 'Ended',
                        value: analytics.events.ended,
                      },
                    ]}
                    margin={{ top: 20, right: 20, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      width={60}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                    <Bar dataKey="value" fill="#ed6c02" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography color="text.secondary">No event data</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Detailed statistics tables */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Transaction Type Details
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Type</TableCell>
                      <TableCell align="right">Count</TableCell>
                      <TableCell align="right">Percentage</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {Object.entries(analytics.transactions.byType).map(([type, count]) => {
                      const percentage =
                        analytics.transactions.total > 0
                          ? ((count / analytics.transactions.total) * 100).toFixed(1)
                          : 0;
                      return (
                        <TableRow key={type} hover>
                          <TableCell>
                            <Chip
                              label={
                                type === 'purchase'
                                  ? 'Purchase'
                                  : type === 'redemption'
                                    ? 'Redemption'
                                    : type === 'transfer'
                                      ? 'Transfer'
                                      : type === 'adjustment'
                                        ? 'Adjustment'
                                        : 'Event'
                              }
                              size="small"
                              color={
                                type === 'purchase'
                                  ? 'primary'
                                  : type === 'redemption'
                                    ? 'secondary'
                                    : type === 'transfer'
                                      ? 'info'
                                      : type === 'adjustment'
                                        ? 'warning'
                                        : 'success'
                              }
                            />
                          </TableCell>
                          <TableCell align="right">{count}</TableCell>
                          <TableCell align="right">{percentage}%</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* User statistics details */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                User Statistics Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Users
                  </Typography>
                  <Typography variant="h5">{analytics.users.total}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Verified Users
                  </Typography>
                  <Typography variant="h5" color="success.main">
                    {analytics.users.verified}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Activated Users
                  </Typography>
                  <Typography variant="h5" color="info.main">
                    {analytics.users.activated}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Points Balance
                  </Typography>
                  <Typography variant="h5" color="primary.main">
                    {analytics.users.totalPoints.toLocaleString()}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Event and promotion statistics */}
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Event Statistics
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Total Events
                  </Typography>
                  <Typography variant="h5">{analytics.events.total}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Published
                  </Typography>
                  <Typography variant="h5" color="success.main">
                    {analytics.events.published}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Upcoming
                  </Typography>
                  <Typography variant="h5" color="info.main">
                    {analytics.events.upcoming}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Ongoing
                  </Typography>
                  <Typography variant="h5" color="warning.main">
                    {analytics.events.ongoing}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Total Participants
                  </Typography>
                  <Typography variant="h5">{analytics.events.totalGuests}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Points Awarded
                  </Typography>
                  <Typography variant="h5" color="primary.main">
                    {analytics.events.totalPointsAwarded.toLocaleString()}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Promotion Statistics
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Total Promotions
                  </Typography>
                  <Typography variant="h5">{analytics.promotions.total}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Active
                  </Typography>
                  <Typography variant="h5" color="success.main">
                    {analytics.promotions.active}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    Automatic
                  </Typography>
                  <Typography variant="h5">{analytics.promotions.byType.automatic}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">
                    One-time
                  </Typography>
                  <Typography variant="h5">{analytics.promotions.byType.oneTime}</Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Suspicious transaction warning */}
      {analytics.transactions.suspicious > 0 && (
        <Alert severity="warning" sx={{ mt: 3 }}>
          Found {analytics.transactions.suspicious} suspicious transactions, please review promptly
        </Alert>
      )}
    </Box>
  );
}

