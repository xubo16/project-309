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
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { promotionsAPI } from '../../api/promotions';
import { format } from 'date-fns';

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

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Promotions
      </Typography>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Promotion Name"
                value={filters.name}
                onChange={(e) => handleFilterChange('name', e.target.value)}
                placeholder="Search promotion name"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Type"
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                SelectProps={{ native: true }}
              >
                <option value="">All</option>
                <option value="automatic">Automatic</option>
                <option value="one-time">One-time</option>
              </TextField>
            </Grid>
          </Grid>

          <Box sx={{ mt: 2 }}>
            <Button
              variant="outlined"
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
                      Valid: {format(new Date(promo.startTime), 'yyyy-MM-dd')} - 
                      {format(new Date(promo.endTime), 'yyyy-MM-dd')}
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

