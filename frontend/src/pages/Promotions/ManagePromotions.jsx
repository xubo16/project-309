import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  TextField,
  Grid,
  MenuItem,
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { promotionsAPI } from '../../api/promotions';
import { format, parseISO, isValid } from 'date-fns';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';

export default function ManagePromotions() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasRole } = useAuth();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [promotionToDelete, setPromotionToDelete] = useState(null);
  const [filters, setFilters] = useState({
    name: '',
    type: '',
  });

  useEffect(() => {
    if (hasRole('manager')) {
      fetchPromotions();
    }
  }, [hasRole, filters]);

  const fetchPromotions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.name) params.name = filters.name;
      if (filters.type) params.type = filters.type;

      const res = await promotionsAPI.getPromotions(params);
      setPromotions(res.data.results || []);
    } catch (error) {
      console.error('Failed to fetch promotions:', error);
      enqueueSnackbar('Failed to load promotions list', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (promotion) => {
    setPromotionToDelete(promotion);
    setDeleteDialogOpen(true);
  };

  // Safe date formatter that handles invalid dates
  const formatDate = (dateString, formatStr = 'yyyy-MM-dd HH:mm') => {
    if (!dateString) return 'N/A';
    try {
      const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      if (isValid(date)) {
        return format(date, formatStr);
      }
      return 'Invalid Date';
    } catch (error) {
      console.error('Date formatting error:', error, dateString);
      return 'Invalid Date';
    }
  };

  const handleDeleteConfirm = async () => {
    if (!promotionToDelete) return;

    setLoading(true);
    try {
      await promotionsAPI.deletePromotion(promotionToDelete.id);
      enqueueSnackbar('Promotion deleted successfully!', { variant: 'success' });
      fetchPromotions();
    } catch (error) {
      console.error('Failed to delete promotion:', error);
      enqueueSnackbar(error.response?.data?.error || 'Failed to delete promotion', { variant: 'error' });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setPromotionToDelete(null);
    }
  };

  const getPromotionStatus = (promo) => {
    const now = new Date();
    const start = new Date(promo.startTime);
    const end = new Date(promo.endTime);
    
    if (start > now) {
      return { label: 'Not Started', color: 'info' };
    } else if (end <= now) {
      return { label: 'Ended', color: 'default' };
    } else {
      return { label: 'Ongoing', color: 'success' };
    }
  };

  if (!hasRole('manager')) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You do not have permission to access this page.</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Promotion Management</Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={() => navigate('/manage-promotions/new')}
        >
          Create New Promotion
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
            Filter Promotions
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={6}>
              <TextField
                fullWidth
                label="Promotion Name"
                value={filters.name}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                placeholder="Search promotion name"
                variant="outlined"
                size="medium"
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                select
                fullWidth
                label="Type"
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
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
                    return selected === 'automatic' ? 'Automatic' : 'One-time';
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
                <MenuItem value="automatic">Automatic</MenuItem>
                <MenuItem value="one-time">One-time</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <Box display="flex" justifyContent="center" p={3}>
          <CircularProgress />
        </Box>
      ) : promotions.length === 0 ? (
        <Alert severity="info">No promotions found</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Start Time</TableCell>
                <TableCell>End Time</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {promotions.map((promo) => (
                <TableRow key={promo.id}>
                  <TableCell>{promo.id}</TableCell>
                  <TableCell>{promo.name}</TableCell>
                  <TableCell>
                    <Chip
                      label={promo.type === 'automatic' ? 'Automatic' : 'One-time'}
                      color={promo.type === 'automatic' ? 'primary' : 'secondary'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const status = getPromotionStatus(promo);
                      return <Chip label={status.label} color={status.color} size="small" />;
                    })()}
                  </TableCell>
                  <TableCell>
                    {formatDate(promo.startTime)}
                  </TableCell>
                  <TableCell>
                    {formatDate(promo.endTime)}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      color="primary"
                      onClick={() => navigate(`/manage-promotions/${promo.id}/edit`)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => handleDeleteClick(promo)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete promotion "{promotionToDelete?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Confirm Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

