import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    Chip,
    TextField,
    MenuItem,
    Grid,
    CircularProgress,
    Button,
} from '@mui/material';
import { transactionsAPI } from '../../api/transactions';
import { format, parseISO, isValid } from 'date-fns';
import { enUS } from 'date-fns/locale';

export default function MyTransactions() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [totalCount, setTotalCount] = useState(0);

    // Filter conditions
    const [filters, setFilters] = useState({
        type: '',
        operator: '',
        amount: '',
    });

    useEffect(() => {
        fetchTransactions();
    }, [page, rowsPerPage, filters]);

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            const params = {
                page: page + 1,
                limit: rowsPerPage,
            };

            // Add filter conditions
            if (filters.type) params.type = filters.type;
            if (filters.amount && filters.operator) {
                params.amount = filters.amount;
                params.operator = filters.operator;
            }

            const res = await transactionsAPI.getMyTransactions(params);
            setTransactions(res.data.results || []);
            setTotalCount(res.data.count || 0);
        } catch (error) {
            console.error('Failed to fetch transactions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => ({ ...prev, [field]: value }));
        setPage(0);
    };

    // Safe date formatter that handles invalid dates
    const formatDate = (dateString, formatStr = 'yyyy-MM-dd HH:mm') => {
        if (!dateString) return '-';
        try {
            const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
            if (isValid(date)) {
                return format(date, formatStr, { locale: enUS });
            }
            return 'Invalid Date';
        } catch (error) {
            console.error('Date formatting error:', error, dateString);
            return 'Invalid Date';
        }
    };

    const getTypeLabel = (type) => {
        const labels = {
            purchase: 'Purchase',
            redemption: 'Redemption',
            transfer: 'Transfer',
            adjustment: 'Adjustment',
            event: 'Event Reward',
        };
        return labels[type] || type;
    };

    const getTypeColor = (type) => {
        const colors = {
            purchase: 'success',
            redemption: 'error',
            transfer: 'info',
            adjustment: 'warning',
            event: 'secondary',
        };
        return colors[type] || 'default';
    };

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                My Transactions
            </Typography>

            {/* Filters */}
            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                        Filter Transactions
                    </Typography>
                    <Grid container spacing={3}>
                        <Grid item xs={12} sm={6} md={3}>
                            <TextField
                                select
                                fullWidth
                                label="Transaction Type"
                                value={filters.type}
                                onChange={(e) => handleFilterChange('type', e.target.value)}
                                variant="outlined"
                                size="medium"
                                InputLabelProps={{
                                    shrink: true,
                                }}
                                SelectProps={{
                                    displayEmpty: true,
                                    renderValue: (selected) => {
                                        if (!selected) {
                                            return <span style={{ color: '#666' }}>All Types</span>;
                                        }
                                        const typeMap = {
                                            purchase: 'Purchase',
                                            redemption: 'Redemption',
                                            transfer: 'Transfer',
                                            adjustment: 'Adjustment',
                                            event: 'Event Reward'
                                        };
                                        return typeMap[selected] || selected;
                                    }
                                }}
                                sx={{
                                    minWidth: 200,
                                    '& .MuiInputLabel-root': {
                                        backgroundColor: 'white',
                                        px: 0.5,
                                    }
                                }}
                            >
                                <MenuItem value="">All Types</MenuItem>
                                <MenuItem value="purchase">Purchase</MenuItem>
                                <MenuItem value="redemption">Redemption</MenuItem>
                                <MenuItem value="transfer">Transfer</MenuItem>
                                <MenuItem value="adjustment">Adjustment</MenuItem>
                                <MenuItem value="event">Event Reward</MenuItem>
                            </TextField>
                        </Grid>

                        <Grid item xs={12} sm={6} md={3}>
                            <TextField
                                select
                                fullWidth
                                label="Points Range"
                                value={filters.operator}
                                onChange={(e) => handleFilterChange('operator', e.target.value)}
                                variant="outlined"
                                size="medium"
                                InputLabelProps={{
                                    shrink: true,
                                }}
                                SelectProps={{
                                    displayEmpty: true,
                                    renderValue: (selected) => {
                                        if (!selected) {
                                            return <span style={{ color: '#666' }}>No Limit</span>;
                                        }
                                        return selected === 'gte' ? 'Greater than or equal' : 'Less than or equal';
                                    }
                                }}
                                sx={{
                                    minWidth: 200,
                                    '& .MuiInputLabel-root': {
                                        backgroundColor: 'white',
                                        px: 0.5,
                                    }
                                }}
                            >
                                <MenuItem value="">No Limit</MenuItem>
                                <MenuItem value="gte">Greater than or equal</MenuItem>
                                <MenuItem value="lte">Less than or equal</MenuItem>
                            </TextField>
                        </Grid>

                        <Grid item xs={12} sm={6} md={3}>
                            <TextField
                                fullWidth
                                type="number"
                                label="Points Amount"
                                value={filters.amount}
                                onChange={(e) => handleFilterChange('amount', e.target.value)}
                                disabled={!filters.operator}
                                variant="outlined"
                                size="medium"
                                InputLabelProps={{
                                    shrink: true,
                                }}
                                sx={{
                                    minWidth: 180,
                                    '& .MuiInputLabel-root': {
                                        backgroundColor: 'white',
                                        px: 0.5,
                                    }
                                }}
                                placeholder="Enter amount"
                            />
                        </Grid>
                    </Grid>

                    <Box sx={{ mt: 3 }}>
                        <Button
                            variant="outlined"
                            color="primary"
                            onClick={() => {
                                setFilters({ type: '', operator: '', amount: '' });
                                setPage(0);
                            }}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 600,
                            }}
                        >
                            Clear All Filters
                        </Button>
                    </Box>
                </CardContent>
            </Card>

            {/* Transaction list */}
            <Card>
                <CardContent>
                    {loading ? (
                        <Box display="flex" justifyContent="center" p={3}>
                            <CircularProgress />
                        </Box>
                    ) : (
                        <>
                            <TableContainer>
                                <Table>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>ID</TableCell>
                                            <TableCell>Type</TableCell>
                                            <TableCell>Points Change</TableCell>
                                            <TableCell>Remark</TableCell>
                                            <TableCell>Created By</TableCell>
                                            <TableCell>Date</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {transactions.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} align="center">
                                                    No transactions found
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            transactions.map((tx) => (
                                                <TableRow key={tx.id} hover>
                                                    <TableCell>{tx.id}</TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={getTypeLabel(tx.type)}
                                                            color={getTypeColor(tx.type)}
                                                            size="small"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Typography
                                                            color={tx.amount > 0 ? 'success.main' : 'error.main'}
                                                            fontWeight="bold"
                                                        >
                                                            {tx.amount > 0 ? '+' : ''}{tx.amount}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell>
                                                        {tx.remark || '-'}
                                                        {tx.spent && (
                                                            <Typography variant="caption" display="block" color="text.secondary">
                                                                Spent: ${tx.spent}
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>{tx.createdBy || '-'}</TableCell>
                                                    <TableCell>
                                                        {formatDate(tx.createdAt)}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>

                            <TablePagination
                                component="div"
                                count={totalCount}
                                page={page}
                                onPageChange={handleChangePage}
                                rowsPerPage={rowsPerPage}
                                onRowsPerPageChange={handleChangeRowsPerPage}
                                labelRowsPerPage="Rows per page:"
                                labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
                            />
                        </>
                    )}
                </CardContent>
            </Card>
        </Box>
    );
}

