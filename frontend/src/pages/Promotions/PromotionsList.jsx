import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  Button,
  Chip,
  TablePagination,
  CircularProgress,
  Alert,
  CardActions,
  MenuItem,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { promotionsAPI } from '../../api/promotions';
import { format, parseISO, isValid } from 'date-fns';

export default function PromotionsList() {
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filter conditions
  const [filters, setFilters] = useState({
    name: '',
    type: '',
  });

  useEffect(() => {
    fetchPromotions();
  }, [page, rowsPerPage, filters]);

  const fetchPromotions = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        limit: rowsPerPage,
      };

      if (filters.name) params.name = filters.name;
      if (filters.type) params.type = filters.type;

      const res = await promotionsAPI.getPromotions(params);
      setPromotions(res.data.results || []);
      setTotalCount(res.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch promotions:', error);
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

  const getPromotionDetails = (promo) => {
    const details = [];
    if (promo.minSpending) {
      details.push(`Min Spending: $${promo.minSpending}`);
    }
    if (promo.rate) {
      details.push(`Extra Rate: ${(promo.rate * 100).toFixed(2)}%`);
    }
    if (promo.points) {
      details.push(`Extra Points: ${promo.points} points`);
    }
    return details.join(' | ');
  };

  // Safe date formatter that handles invalid dates
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      if (isValid(date)) {
        return format(date, 'yyyy-MM-dd');
      }
      return 'Invalid Date';
    } catch (error) {
      console.error('Date formatting error:', error, dateString);
      return 'Invalid Date';
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Promotions
      </Typography>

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
                onChange={(e) => handleFilterChange('name', e.target.value)}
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

          <Box sx={{ mt: 3 }}>
            <Button
              variant="outlined"
              color="primary"
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
              onClick={() => {
                setFilters({ name: '', type: '' });
                setPage(0);
              }}
            >
              Clear Filters
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Promotions list */}
      {loading ? (
        <Box display="flex" justifyContent="center" p={3}>
          <CircularProgress />
        </Box>
      ) : promotions.length === 0 ? (
        <Alert severity="info">No promotions available</Alert>
      ) : (
        <>
          <Grid container spacing={2}>
            {promotions.map((promo) => (
              <Grid item xs={12} md={6} key={promo.id}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                      <Typography variant="h6">{promo.name}</Typography>
                      <Box>
                        <Chip
                          label={promo.type === 'automatic' ? 'Automatic' : 'One-time'}
                          color={promo.type === 'automatic' ? 'primary' : 'secondary'}
                          size="small"
                          sx={{ mr: 1 }}
                        />
                        {(() => {
                          const status = getPromotionStatus(promo);
                          return <Chip label={status.label} color={status.color} size="small" />;
                        })()}
                      </Box>
                    </Box>

                    <Typography variant="body2" color="text.secondary" paragraph>
                      {getPromotionDetails(promo)}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      Valid: {formatDate(promo.startTime)} - {formatDate(promo.endTime)}
                    </Typography>
                  </CardContent>

                  <CardActions>
                    <Button
                      size="small"
                      onClick={() => navigate(`/promotions/${promo.id}`)}
                    >
                      View Details
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Rows per page:"
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
            sx={{ mt: 2 }}
          />
        </>
      )}
    </Box>
  );
}

