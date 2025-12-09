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
import { format, parseISO } from 'date-fns';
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
      setFormData({
        name: promo.name,
        description: promo.description || '',
        type: promo.type,
        startTime: format(parseISO(promo.startTime), "yyyy-MM-dd'T'HH:mm"),
        endTime: format(parseISO(promo.endTime), "yyyy-MM-dd'T'HH:mm"),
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

      <Card>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Promotion Name"
                  fullWidth
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  required
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Description"
                  fullWidth
                  multiline
                  rows={3}
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Type</InputLabel>
                  <Select
                    name="type"
                    value={formData.type}
                    label="Type"
                    onChange={handleFormChange}
                    required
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
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  label="Extra Rate (Decimal between 0-1, e.g., 0.1 means 10%)"
                  fullWidth
                  type="number"
                  name="rate"
                  value={formData.rate}
                  onChange={handleFormChange}
                  inputProps={{ step: '0.01', min: '0', max: '1' }}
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
                />
              </Grid>
            </Grid>

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}

            <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
              >
                {loading ? <CircularProgress size={24} /> : (isEditMode ? 'Update' : 'Create')}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/manage-promotions')}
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

