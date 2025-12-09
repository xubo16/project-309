import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Grid,
    Button,
    List,
    ListItem,
    ListItemText,
    Chip,
    CircularProgress,
} from '@mui/material';
import {
    TrendingUp as TrendingUpIcon,
    TrendingDown as TrendingDownIcon,
    AccountBalance as BalanceIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { transactionsAPI } from '../../api/transactions';
import { eventsAPI } from '../../api/events';
import { useNavigate } from 'react-router-dom';

export default function RegularDashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [recentTransactions, setRecentTransactions] = useState([]);
    const [upcomingEvents, setUpcomingEvents] = useState([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            // Get recent transactions
            const txRes = await transactionsAPI.getMyTransactions({ limit: 5 });
            setRecentTransactions(txRes.data.results || []);

            // Get upcoming events
            const eventsRes = await eventsAPI.getEvents({ limit: 5, started: false });
            setUpcomingEvents(eventsRes.data.results || []);
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Welcome back, {user?.name}!
            </Typography>

            <Grid container spacing={3}>
                {/* Points card */}
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                                <BalanceIcon color="primary" sx={{ mr: 1 }} />
                                <Typography variant="h6">Current Points</Typography>
                            </Box>
                            <Typography variant="h3" color="primary">
                                {user?.points || 0}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Points
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Earned this month */}
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                                <TrendingUpIcon color="success" sx={{ mr: 1 }} />
                                <Typography variant="h6">Earned This Month</Typography>
                            </Box>
                            <Typography variant="h3" color="success.main">
                                +320
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Points
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Spent this month */}
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                                <TrendingDownIcon color="error" sx={{ mr: 1 }} />
                                <Typography variant="h6">Spent This Month</Typography>
                            </Box>
                            <Typography variant="h3" color="error.main">
                                -100
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Points
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Recent transactions */}
                <Grid item xs={12} md={6}>
                    <Card>
                        <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                <Typography variant="h6">Recent Transactions</Typography>
                                <Button size="small" onClick={() => navigate('/my-transactions')}>
                                    View All
                                </Button>
                            </Box>

                            {recentTransactions.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    No transactions found
                                </Typography>
                            ) : (
                                <List>
                                    {recentTransactions.slice(0, 5).map((tx) => (
                                        <ListItem key={tx.id} divider>
                                            <ListItemText
                                                primary={
                                                    <Box display="flex" alignItems="center">
                                                        <Typography variant="body1">
                                                            {tx.type === 'purchase' && 'Purchase'}
                                                            {tx.type === 'redemption' && 'Redemption'}
                                                            {tx.type === 'transfer' && 'Transfer'}
                                                            {tx.type === 'adjustment' && 'Adjustment'}
                                                            {tx.type === 'event' && 'Event Reward'}
                                                        </Typography>
                                                        <Chip
                                                            label={tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                                                            color={tx.amount > 0 ? 'success' : 'error'}
                                                            size="small"
                                                            sx={{ ml: 1 }}
                                                        />
                                                    </Box>
                                                }
                                                secondary={new Date(tx.createdAt).toLocaleDateString('en-US')}
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Upcoming events */}
                <Grid item xs={12} md={6}>
                    <Card>
                        <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                <Typography variant="h6">Upcoming Events</Typography>
                                <Button size="small" onClick={() => navigate('/events')}>
                                    View All
                                </Button>
                            </Box>

                            {upcomingEvents.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    No upcoming events
                                </Typography>
                            ) : (
                                <List>
                                    {upcomingEvents.slice(0, 5).map((event) => (
                                        <ListItem key={event.id} divider>
                                            <ListItemText
                                                primary={event.name}
                                                secondary={
                                                    <>
                                                        <Typography variant="caption" display="block">
                                                            {new Date(event.startTime).toLocaleDateString('en-US')}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {event.location}
                                                        </Typography>
                                                    </>
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            )}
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
                            <Box display="flex" gap={2} flexWrap="wrap">
                                <Button
                                    variant="contained"
                                    onClick={() => navigate('/my-transactions')}
                                >
                                    View Transaction History
                                </Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => navigate('/events')}
                                >
                                    Browse Events
                                </Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => navigate('/promotions')}
                                >
                                    View Promotions
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
}

