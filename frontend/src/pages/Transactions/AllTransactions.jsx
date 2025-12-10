import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Pagination,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Button,
  Chip,
  Grid,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Visibility as VisibilityIcon, Flag as FlagIcon } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { transactionsAPI } from '../../api/transactions';
import { format } from 'date-fns';
import { useSnackbar } from 'notistack';
import { useNavigate } from 'react-router-dom';

export default function AllTransactions() {
  const { user, loading: authLoading, hasRole } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState({
    name: '',
    createdBy: '',
    type: '',
    suspicious: '',
  });
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  useEffect(() => {
    if (hasRole('manager')) {
      fetchTransactions();
    }
  }, [hasRole, page, limit, filters]);

  const fetchTransactions = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit,
        type: filters.type || undefined,
        suspicious: filters.suspicious || undefined,
        createdBy: filters.createdBy || undefined,
        name: filters.name || undefined,
      };
      const res = await transactionsAPI.getAllTransactions(params);
      setTransactions(res.data.results);
      setTotalCount(res.data.count);
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
      setError('Failed to load transactions');
      enqueueSnackbar('Failed to load transactions', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const handleLimitChange = (event) => {
    setLimit(event.target.value);
    setPage(1);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      name: '',
      createdBy: '',
      type: '',
      suspicious: '',
    });
    setPage(1);
  };

  const handleViewDetail = async (transactionId) => {
    try {
      const res = await transactionsAPI.getTransaction(transactionId);
      setSelectedTransaction(res.data);
      setDetailDialogOpen(true);
    } catch (err) {
      console.error('Failed to fetch transaction detail:', err);
      enqueueSnackbar('Failed to load transaction details', { variant: 'error' });
    }
  };

  const handleMarkSuspicious = async (transactionId, suspicious) => {
    try {
      await transactionsAPI.markSuspicious(transactionId, suspicious);
      enqueueSnackbar(`Transaction ${suspicious ? 'marked as' : 'unmarked from'} suspicious`, { variant: 'success' });
      fetchTransactions(); // Refresh list
    } catch (err) {
      console.error('Failed to mark suspicious:', err);
      enqueueSnackbar(err.response?.data?.error || 'Operation failed', { variant: 'error' });
    }
  };

  const getChipColor = (type) => {
    switch (type) {
      case 'purchase': return 'primary';
      case 'redemption': return 'secondary';
      case 'transfer': return 'info';
      case 'adjustment': return 'warning';
      case 'event': return 'success';
      default: return 'default';
    }
  };

  if (!hasRole('manager')) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You do not have permission to access this page.</Alert>
      </Box>
    );
  }

  if (authLoading || loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        All Transactions
      </Typography>

      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
          Filter Transactions
        </Typography>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              name="name"
              label="User (UTorID/Name)"
              fullWidth
              size="medium"
              value={filters.name}
              onChange={handleFilterChange}
              variant="outlined"
              InputLabelProps={{
                shrink: true,
              }}
              placeholder="Search by user"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              name="createdBy"
              label="Creator UTorID"
              fullWidth
              size="medium"
              value={filters.createdBy}
              onChange={handleFilterChange}
              variant="outlined"
              InputLabelProps={{
                shrink: true,
              }}
              placeholder="Search by creator"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="medium" variant="outlined">
              <InputLabel shrink>Transaction Type</InputLabel>
              <Select
                name="type"
                value={filters.type}
                label="Transaction Type"
                onChange={handleFilterChange}
                displayEmpty
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="purchase">Purchase</MenuItem>
                <MenuItem value="redemption">Redemption</MenuItem>
                <MenuItem value="transfer">Transfer</MenuItem>
                <MenuItem value="adjustment">Adjustment</MenuItem>
                <MenuItem value="event">Event</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="medium" variant="outlined">
              <InputLabel shrink>Suspicious Status</InputLabel>
              <Select
                name="suspicious"
                value={filters.suspicious}
                label="Suspicious Status"
                onChange={handleFilterChange}
                displayEmpty
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="true">Suspicious</MenuItem>
                <MenuItem value="false">Normal</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={3}>
            <Button variant="outlined" fullWidth onClick={handleClearFilters} size="small">
              Clear Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {transactions.length > 0 ? (
        <TableContainer component={Paper} elevation={3}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Points Change</TableCell>
                <TableCell>Creator</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transactions.map((tx) => (
                <TableRow key={tx.id} hover>
                  <TableCell>{tx.id}</TableCell>
                  <TableCell>{tx.utorid}</TableCell>
                  <TableCell>
                    <Chip label={tx.type} color={getChipColor(tx.type)} size="small" />
                  </TableCell>
                  <TableCell sx={{ color: tx.amount > 0 ? 'success.main' : 'error.main' }}>
                    {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                  </TableCell>
                  <TableCell>{tx.createdBy}</TableCell>
                  <TableCell>
                    {tx.suspicious && (
                      <Chip label="Suspicious" color="error" size="small" />
                    )}
                    {tx.type === 'redemption' && (
                      <Chip
                        label={tx.processed ? 'Processed' : 'Pending'}
                        color={tx.processed ? 'success' : 'warning'}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => handleViewDetail(tx.id)}
                      color="primary"
                    >
                      <VisibilityIcon />
                    </IconButton>
                    {tx.type === 'purchase' || tx.type === 'adjustment' ? (
                      <IconButton
                        size="small"
                        onClick={() => handleMarkSuspicious(tx.id, !tx.suspicious)}
                        color={tx.suspicious ? 'error' : 'default'}
                      >
                        <FlagIcon />
                      </IconButton>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Alert severity="info">No transactions found.</Alert>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
        <Pagination
          count={Math.ceil(totalCount / limit)}
          page={page}
          onChange={handlePageChange}
          color="primary"
        />
        <FormControl variant="outlined" size="small" sx={{ ml: 2 }}>
          <Select value={limit} onChange={handleLimitChange}>
            <MenuItem value={5}>5 / page</MenuItem>
            <MenuItem value={10}>10 / page</MenuItem>
            <MenuItem value={20}>20 / page</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Transaction details dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Transaction Details</DialogTitle>
        <DialogContent>
          {selectedTransaction && (
            <Box>
              <Typography variant="body1" paragraph>
                <strong>Transaction ID:</strong> {selectedTransaction.id}
              </Typography>
              <Typography variant="body1" paragraph>
                <strong>User UTorID:</strong> {selectedTransaction.utorid}
              </Typography>
              <Typography variant="body1" paragraph>
                <strong>Type:</strong>{' '}
                <Chip label={selectedTransaction.type} color={getChipColor(selectedTransaction.type)} size="small" />
              </Typography>
              <Typography variant="body1" paragraph>
                <strong>Points Change:</strong>{' '}
                <span style={{ color: selectedTransaction.amount > 0 ? 'green' : 'red' }}>
                  {selectedTransaction.amount > 0 ? `+${selectedTransaction.amount}` : selectedTransaction.amount}
                </span>
              </Typography>
              {selectedTransaction.spent && (
                <Typography variant="body1" paragraph>
                  <strong>Spending Amount:</strong> ${selectedTransaction.spent.toFixed(2)}
                </Typography>
              )}
              {selectedTransaction.redeemed && (
                <Typography variant="body1" paragraph>
                  <strong>Redemption Points:</strong> {selectedTransaction.redeemed} points
                </Typography>
              )}
              {selectedTransaction.processedBy && (
                <Typography variant="body1" paragraph>
                  <strong>Processed By:</strong> {selectedTransaction.processedBy}
                </Typography>
              )}
              {selectedTransaction.remark && (
                <Typography variant="body1" paragraph>
                  <strong>Remark:</strong> {selectedTransaction.remark}
                </Typography>
              )}
              {selectedTransaction.suspicious !== undefined && (
                <Typography variant="body1" paragraph>
                  <strong>Suspicious Status:</strong>{' '}
                  <Chip
                    label={selectedTransaction.suspicious ? 'Suspicious' : 'Normal'}
                    color={selectedTransaction.suspicious ? 'error' : 'success'}
                    size="small"
                  />
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedTransaction && (selectedTransaction.type === 'purchase' || selectedTransaction.type === 'adjustment') && (
            <Button
              onClick={() => {
                handleMarkSuspicious(selectedTransaction.id, !selectedTransaction.suspicious);
                setDetailDialogOpen(false);
              }}
              color={selectedTransaction.suspicious ? 'success' : 'error'}
            >
              {selectedTransaction.suspicious ? 'Unmark as Suspicious' : 'Mark as Suspicious'}
            </Button>
          )}
          <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

