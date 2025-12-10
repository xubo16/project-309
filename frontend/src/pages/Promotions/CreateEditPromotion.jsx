import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { promotionsAPI } from '../../api/promotions';
import { format, parseISO, isValid } from 'date-fns';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';

export default function CreateEditPromotion() {
  const { promotionId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasRole } = useAuth();
  const isEditMode = Boolean(promotionId);

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'automatic',
    startTime: '',
    endTime: '',
    minSpending: '',
    rate: '',
    points: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hasRole('manager')) {
      navigate('/');
      return;
    }

    if (isEditMode) {
      fetchPromotion();
    }
  }, [promotionId, isEditMode, hasRole, navigate]);

  const fetchPromotion = async () => {
    setLoading(true);
    try {
      const res = await promotionsAPI.getPromotionDetail(promotionId);
      const promo = res.data;

      // Safe date parsing
      const parseDate = (dateString) => {
        if (!dateString) return '';
        try {
          const date = parseISO(dateString);
          if (isValid(date)) {
            return format(date, "yyyy-MM-dd'T'HH:mm");
          }
          return '';
        } catch (error) {
          console.error('Date parsing error:', error, dateString);
          return '';
        }
      };

      setFormData({
        name: promo.name,
        description: promo.description || '',
        type: promo.type,
        startTime: parseDate(promo.startTime),
        endTime: parseDate(promo.endTime),
        minSpending: promo.minSpending || '',
        rate: promo.rate || '',
        points: promo.points || '',
      });
    } catch (err) {
      console.error('Failed to fetch promotion:', err);
      setError(err.response?.data?.error || 'Failed to load promotion information');
      enqueueSnackbar('Failed to load promotion information', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = {
        name: formData.name,
        description: formData.description,
        type: formData.type,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
      };

      // Optional fields
      if (formData.minSpending) {
        data.minSpending = parseFloat(formData.minSpending);
      }
      if (formData.rate) {
        data.rate = parseFloat(formData.rate);
      }
      if (formData.points) {
        data.points = parseInt(formData.points);
      }

      // Validation
      const startTime = new Date(formData.startTime);
      const endTime = new Date(formData.endTime);
      if (startTime >= endTime) {
        setError('End time must be later than start time');
        enqueueSnackbar('End time must be later than start time', { variant: 'error' });
        return;
      }

      if (isEditMode) {
        await promotionsAPI.updatePromotion(promotionId, data);
        enqueueSnackbar('Promotion updated successfully!', { variant: 'success' });
      } else {
        await promotionsAPI.createPromotion(data);
        enqueueSnackbar('Promotion created successfully!', { variant: 'success' });
      }
      navigate('/manage-promotions');
    } catch (err) {
      console.error('Failed to save promotion:', err);
      setError(err.response?.data?.error || 'Failed to save promotion');
      enqueueSnackbar(err.response?.data?.error || 'Failed to save promotion', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!hasRole('manager')) {
    return null;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {isEditMode ? 'Edit Promotion' : 'Create New Promotion'}
      </Typography>

      <Card sx={{ maxWidth: 1000, mx: 'auto' }}>
        <CardContent sx={{ p: 4 }}>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  label="Promotion Name"
                  fullWidth
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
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
                  placeholder="Enter promotion name"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Description"
                  fullWidth
                  multiline
                  rows={4}
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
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
                  placeholder="Enter promotion description (optional)"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined" size="medium">
                  <InputLabel shrink>Type</InputLabel>
                  <Select
                    name="type"
                    value={formData.type}
                    label="Type"
                    onChange={handleFormChange}
                    required
                    displayEmpty
                    sx={{
                      '& .MuiInputLabel-root': {
                        backgroundColor: 'white',
                        px: 0.5,
                      }
                    }}
                  >
                    <MenuItem value="automatic">Automatic</MenuItem>
                    <MenuItem value="one-time">One-time</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Min Spending ($)"
                  fullWidth
                  type="number"
                  name="minSpending"
                  value={formData.minSpending}
                  onChange={handleFormChange}
                  inputProps={{ step: '0.01', min: '0' }}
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
                  placeholder="Optional"
                  helperText="Minimum spending to apply promotion"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Extra Rate (%)"
                  fullWidth
                  type="number"
                  name="rate"
                  value={formData.rate}
                  onChange={handleFormChange}
                  inputProps={{ step: '0.01', min: '0', max: '1' }}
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
                  placeholder="e.g., 0.1 for 10%"
                  helperText="Decimal between 0-1 (e.g., 0.1 = 10%)"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Extra Points"
                  fullWidth
                  type="number"
                  name="points"
                  value={formData.points}
                  onChange={handleFormChange}
                  inputProps={{ min: '0' }}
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
                  placeholder="Optional"
                  helperText="Fixed bonus points for this promotion"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Start Time"
                  type="datetime-local"
                  fullWidth
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleFormChange}
                  InputLabelProps={{ shrink: true }}
                  required
                  variant="outlined"
                  size="medium"
                  sx={{
                    '& .MuiInputLabel-root': {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="End Time"
                  type="datetime-local"
                  fullWidth
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleFormChange}
                  InputLabelProps={{ shrink: true }}
                  required
                  variant="outlined"
                  size="medium"
                  sx={{
                    '& .MuiInputLabel-root': {
                      backgroundColor: 'white',
                      px: 0.5,
                    }
                  }}
                />
              </Grid>
            </Grid>

            {error && (
              <Alert severity="error" sx={{ mt: 3 }}>
                {error}
              </Alert>
            )}

            <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                sx={{
                  px: 4,
                  py: 1.5,
                  fontWeight: 600,
                }}
              >
                {loading ? <CircularProgress size={24} /> : (isEditMode ? 'Update Promotion' : 'Create Promotion')}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/manage-promotions')}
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

