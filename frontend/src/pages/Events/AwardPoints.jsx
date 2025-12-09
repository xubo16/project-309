import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormLabel,
} from '@mui/material';
import { eventsAPI } from '../../api/events';
import { useSnackbar } from 'notistack';

export default function AwardPoints() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    awardType: 'single', // 'single' or 'all'
    utorid: '',
    amount: '',
    remark: '',
  });

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getEvent(eventId);
      setEvent(res.data);
    } catch (error) {
      console.error('Failed to fetch event:', error);
      enqueueSnackbar('Failed to fetch event information', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.amount || parseInt(formData.amount) <= 0) {
      enqueueSnackbar('Please enter a valid points amount', { variant: 'warning' });
      return;
    }

    if (formData.awardType === 'single' && !formData.utorid) {
      enqueueSnackbar('Please enter user UTorID', { variant: 'warning' });
      return;
    }

    if (parseInt(formData.amount) > (event?.pointsRemain || 0)) {
      enqueueSnackbar('Insufficient points, remaining points not enough', { variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const data = {
        amount: parseInt(formData.amount),
      };

      if (formData.awardType === 'single') {
        data.utorid = formData.utorid;
      }

      if (formData.remark) {
        data.remark = formData.remark;
      }

      await eventsAPI.awardPoints(eventId, data);
      
      enqueueSnackbar(
        formData.awardType === 'single' 
          ? 'Points awarded successfully!' 
          : 'Points awarded to all participants!',
        { variant: 'success' }
      );
      
      // Reset form and refresh event information
      setFormData({
        awardType: 'single',
        utorid: '',
        amount: '',
        remark: '',
      });
      await fetchEvent();
    } catch (error) {
      console.error('Failed to award points:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to award points',
        { variant: 'error' }
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!event) {
    return <Alert severity="error">Event does not exist</Alert>;
  }

  return (
    <Box>
      <Button onClick={() => navigate(`/manage-events/${eventId}`)} sx={{ mb: 2 }}>
        ← Back to Event Management
      </Button>

      <Typography variant="h4" gutterBottom>
        Award Points - {event.name}
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        Remaining Points: <strong>{event.pointsRemain || 0}</strong> / {event.pointsRemain + (event.pointsAwarded || 0)} points
      </Alert>

      <Card>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit}>
            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel component="legend">Award Method</FormLabel>
              <RadioGroup
                value={formData.awardType}
                onChange={(e) => setFormData({ ...formData, awardType: e.target.value })}
              >
                <FormControlLabel
                  value="single"
                  control={<Radio />}
                  label="Award to Single Participant"
                />
                <FormControlLabel
                  value="all"
                  control={<Radio />}
                  label="Award to All Participants"
                />
              </RadioGroup>
            </FormControl>

            {formData.awardType === 'single' && (
              <TextField
                fullWidth
                required
                label="Participant UTorID"
                value={formData.utorid}
                onChange={(e) => setFormData({ ...formData, utorid: e.target.value })}
                placeholder="e.g., alice001"
                sx={{ mb: 2 }}
                helperText="Must be a registered participant"
              />
            )}

            {formData.awardType === 'all' && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Will award specified points to each registered participant
                <br />
                Current participant count: {event.numGuests || 0} people
              </Alert>
            )}

            <TextField
              fullWidth
              required
              type="number"
              label="Points Amount"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              inputProps={{ min: '1', max: event?.pointsRemain || 0 }}
              helperText={`Maximum available: ${event?.pointsRemain || 0} points`}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Remark (Optional)"
              value={formData.remark}
              onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
              placeholder="e.g., Excellent performance, active participation, etc."
              sx={{ mb: 3 }}
            />

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting}
              >
                {submitting ? <CircularProgress size={24} /> : 'Award Points'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate(`/manage-events/${eventId}`)}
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

