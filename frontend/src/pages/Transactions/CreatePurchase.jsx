import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
  CircularProgress,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { transactionsAPI } from '../../api/transactions';
import { usersAPI } from '../../api/users';
import { promotionsAPI } from '../../api/promotions';
import { useSnackbar } from 'notistack';

export default function CreatePurchase() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const [loading, setLoading] = useState(false);
  const [searchingUser, setSearchingUser] = useState(false);

  const [formData, setFormData] = useState({
    utorid: '',
    spent: '',
    promotionIds: [],
    remark: '',
  });

  const [customer, setCustomer] = useState(null);
  const [availablePromotions, setAvailablePromotions] = useState([]);

  // Search user (simplified: directly set utorid)
  const handleSearchUser = async () => {
    if (!formData.utorid) return;

    setSearchingUser(true);

    // Simplified: directly set utorid as customer, backend will verify when creating transaction
    setCustomer({ utorid: formData.utorid, name: formData.utorid });

    // Fetch available promotions
    await fetchPromotions();

    enqueueSnackbar(`User set: ${formData.utorid}`, { variant: 'success' });
    setSearchingUser(false);
  };

  // Fetch available promotions
  const fetchPromotions = async () => {
    try {
      const res = await promotionsAPI.getPromotions({ limit: 100 });
      setAvailablePromotions(res.data.results || []);
    } catch (error) {
      console.error('Failed to fetch promotions:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!customer) {
      enqueueSnackbar('Please search for user first', { variant: 'warning' });
      return;
    }

    if (!formData.spent || parseFloat(formData.spent) <= 0) {
      enqueueSnackbar('Please enter a valid spending amount', { variant: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const data = {
        utorid: customer.utorid,
        spent: parseFloat(formData.spent),
        promotionIds: formData.promotionIds,
      };

      if (formData.remark) {
        data.remark = formData.remark;
      }

      await transactionsAPI.createPurchase(data);

      enqueueSnackbar('Purchase transaction created successfully!', { variant: 'success' });

      // Reset form
      setFormData({
        utorid: '',
        spent: '',
        promotionIds: [],
        remark: '',
      });
      setCustomer(null);

      // Optional: navigate to transactions list
      // navigate('/my-transactions');
    } catch (error) {
      console.error('Failed to create purchase:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to create transaction',
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  // Calculate expected points to be earned
  const calculatePoints = () => {
    if (!formData.spent) return 0;
    // Base points: 1 point per $0.25
    const basePoints = Math.round(parseFloat(formData.spent) / 0.25);

    // TODO: Add promotion calculation
    // Need to calculate additional points based on selected promotions

    return basePoints;
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Create Purchase Transaction
      </Typography>

      <Card sx={{ maxWidth: 1200, mx: 'auto' }}>
        <CardContent sx={{ p: 4 }}>
          <Box component="form" onSubmit={handleSubmit}>
            {/* Search user */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  label="Customer UTorID"
                  value={formData.utorid}
                  onChange={(e) => setFormData({ ...formData, utorid: e.target.value })}
                  placeholder="Enter user's UTorID"
                  required
                  variant="outlined"
                  size="medium"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  sx={{
                    '& .MuiInputLabel-root': {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={handleSearchUser}
                  disabled={!formData.utorid || searchingUser}
                  sx={{
                    height: '56px',
                    fontWeight: 600,
                  }}
                >
                  {searchingUser ? <CircularProgress size={24} /> : 'Search User'}
                </Button>
              </Grid>
            </Grid>

            {/* User information display */}
            {customer && (
              <Alert severity="info" sx={{ mt: 3 }}>
                <Typography variant="body1">
                  Ready to create transaction for user <strong>{customer.utorid}</strong>
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  User identity will be verified by backend when submitting
                </Typography>
              </Alert>
            )}

            {/* Transaction information */}
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Spending Amount (USD)"
                  value={formData.spent}
                  onChange={(e) => setFormData({ ...formData, spent: e.target.value })}
                  inputProps={{ step: '0.01', min: '0' }}
                  helperText={`Expected to earn ${calculatePoints()} points`}
                  variant="outlined"
                  size="medium"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  sx={{
                    '& .MuiInputLabel-root': {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined" size="medium">
                  <InputLabel shrink>Apply Promotions (Optional)</InputLabel>
                  <Select
                    multiple
                    value={formData.promotionIds}
                    onChange={(e) => setFormData({ ...formData, promotionIds: e.target.value })}
                    input={<OutlinedInput label="Apply Promotions (Optional)" notched />}
                    displayEmpty
                    renderValue={(selected) => {
                      if (selected.length === 0) {
                        return <span style={{ color: '#999' }}>Select promotions</span>;
                      }
                      return (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {selected.map((value) => {
                            const promo = availablePromotions.find(p => p.id === value);
                            return <Chip key={value} label={promo?.name || value} size="small" />;
                          })}
                        </Box>
                      );
                    }}
                  >
                    {availablePromotions.length === 0 ? (
                      <MenuItem disabled>No promotions available</MenuItem>
                    ) : (
                      availablePromotions.map((promo) => (
                        <MenuItem key={promo.id} value={promo.id}>
                          {promo.name}
                          {promo.minSpending && ` (Min spending: $${promo.minSpending})`}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Remark (Optional)"
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="Add any additional notes here..."
                  variant="outlined"
                  size="medium"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  sx={{
                    '& .MuiInputLabel-root': {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                />
              </Grid>
            </Grid>

            {/* Submit button */}
            <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading || !customer}
                sx={{
                  px: 4,
                  py: 1.5,
                  fontWeight: 600,
                }}
              >
                {loading ? <CircularProgress size={24} /> : 'Create Transaction'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate(-1)}
                sx={{
                  px: 4,
                  py: 1.5,
                  fontWeight: 600,
                }}
              >
                Cancel
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

