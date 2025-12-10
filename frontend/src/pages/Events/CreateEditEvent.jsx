import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  CircularProgress,
  FormControlLabel,
  Switch,
} from '@mui/material';
import { eventsAPI } from '../../api/events';
import { useSnackbar } from 'notistack';

export default function CreateEditEvent() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const isEdit = !!eventId;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    capacity: '',
    points: '',
    published: false,
  });

  useEffect(() => {
    if (isEdit) {
      fetchEvent();
    }
  }, [eventId]);

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getEvent(eventId);
      const event = res.data;
      
      setFormData({
        name: event.name || '',
        description: event.description || '',
        location: event.location || '',
        startTime: event.startTime ? new Date(event.startTime).toISOString().slice(0, 16) : '',
        endTime: event.endTime ? new Date(event.endTime).toISOString().slice(0, 16) : '',
        capacity: event.capacity || '',
        points: event.pointsRemain !== undefined ? (event.pointsRemain + (event.pointsAwarded || 0)) : '',
        published: event.published || false,
      });
    } catch (error) {
      console.error('Failed to fetch event:', error);
      enqueueSnackbar('Failed to fetch event information', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name || !formData.description || !formData.location) {
      enqueueSnackbar('Please fill in all required fields', { variant: 'warning' });
      return;
    }

    if (!formData.startTime || !formData.endTime) {
      enqueueSnackbar('Please select start and end time', { variant: 'warning' });
      return;
    }

    if (new Date(formData.endTime) <= new Date(formData.startTime)) {
      enqueueSnackbar('End time must be later than start time', { variant: 'warning' });
      return;
    }

    if (formData.capacity && parseInt(formData.capacity) <= 0) {
      enqueueSnackbar('Capacity must be a positive integer', { variant: 'warning' });
      return;
    }

    if (isEdit && formData.points && parseInt(formData.points) <= 0) {
      enqueueSnackbar('Points must be a positive integer', { variant: 'warning' });
      return;
    }

    if (!isEdit && (!formData.points || parseInt(formData.points) <= 0)) {
      enqueueSnackbar('Please set points pool', { variant: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: formData.name,
        description: formData.description,
        location: formData.location,
        startTime: new Date(formData.startTime).toISOString(),
        endTime: new Date(formData.endTime).toISOString(),
      };

      if (formData.capacity) {
        data.capacity = parseInt(formData.capacity);
      }

      if (isEdit) {
        // Edit: only update provided fields
        if (formData.points) {
          data.points = parseInt(formData.points);
        }
        if (formData.published !== undefined) {
          data.published = formData.published;
        }
        await eventsAPI.updateEvent(eventId, data);
        enqueueSnackbar('Event updated successfully!', { variant: 'success' });
      } else {
        // Create: must provide points
        data.points = parseInt(formData.points);
        await eventsAPI.createEvent(data);
        enqueueSnackbar('Event created successfully!', { variant: 'success' });
      }

      navigate('/manage-events');
    } catch (error) {
      console.error('Failed to save event:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to save event',
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  if (isEdit && loading && !formData.name) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Button onClick={() => navigate('/manage-events')} sx={{ mb: 2 }}>
        ← Back to Event Management
      </Button>

      <Typography variant="h4" gutterBottom>
        {isEdit ? 'Edit Event' : 'Create Event'}
      </Typography>

      <Card sx={{ maxWidth: 1000, mx: 'auto' }}>
        <CardContent sx={{ p: 4 }}>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  required
                  label="Event Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                  placeholder="Enter event name"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  required
                  multiline
                  rows={4}
                  label="Event Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  placeholder="Describe the event"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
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
                  placeholder="Enter event location"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="Capacity"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  helperText="Leave empty for unlimited capacity"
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
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  type="datetime-local"
                  label="Start Time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  InputLabelProps={{ shrink: true }}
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
                  fullWidth
                  required
                  type="datetime-local"
                  label="End Time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  InputLabelProps={{ shrink: true }}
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
                  fullWidth
                  required={!isEdit}
                  type="number"
                  label="Points Pool"
                  value={formData.points}
                  onChange={(e) => setFormData({ ...formData, points: e.target.value })}
                  helperText={isEdit ? 'Leave empty to keep points pool unchanged' : 'Total points that can be awarded for this event'}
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
                  placeholder={isEdit ? 'Leave empty to keep unchanged' : 'Enter points pool'}
                />
              </Grid>

              {isEdit && (
                <Grid item xs={12} md={6}>
                  <Box sx={{ 
                    border: '1px solid #e0e0e0', 
                    borderRadius: 1, 
                    p: 2,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.published}
                        onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                          color="primary"
                      />
                    }
                    label="Publish Event"
                  />
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ ml: 4 }}>
                    Once published, all users can see this event
                  </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>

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
                {loading ? <CircularProgress size={24} /> : (isEdit ? 'Update Event' : 'Create Event')}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/manage-events')}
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

