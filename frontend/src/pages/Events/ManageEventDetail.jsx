import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Grid,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  Edit as EditIcon,
  CardGiftcard as AwardIcon,
} from '@mui/icons-material';
import { eventsAPI } from '../../api/events';
import { usersAPI } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';

export default function ManageEventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addOrganizerDialog, setAddOrganizerDialog] = useState(false);
  const [addGuestDialog, setAddGuestDialog] = useState(false);
  const [newUtorid, setNewUtorid] = useState('');
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getEvent(eventId);
      setEvent(res.data);
      
      // Check if is organizer
      if (res.data.organizers) {
        const organizerIds = res.data.organizers.map(o => o.id);
        setIsOrganizer(organizerIds.includes(user?.id));
      }
    } catch (error) {
      console.error('Failed to fetch event:', error);
      enqueueSnackbar('Failed to fetch event information', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleAddOrganizer = async () => {
    if (!newUtorid) {
      enqueueSnackbar('Please enter UTorID', { variant: 'warning' });
      return;
    }

    try {
      await eventsAPI.addOrganizer(eventId, newUtorid);
      enqueueSnackbar('Organizer added successfully', { variant: 'success' });
      setNewUtorid('');
      setAddOrganizerDialog(false);
      await fetchEvent();
    } catch (error) {
      console.error('Failed to add organizer:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to add organizer',
        { variant: 'error' }
      );
    }
  };

  const handleRemoveOrganizer = async (userId) => {
    try {
      await eventsAPI.removeOrganizer(eventId, userId);
      enqueueSnackbar('Organizer removed successfully', { variant: 'success' });
      await fetchEvent();
    } catch (error) {
      console.error('Failed to remove organizer:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to remove organizer',
        { variant: 'error' }
      );
    }
  };

  const handleAddGuest = async () => {
    if (!newUtorid) {
      enqueueSnackbar('Please enter UTorID', { variant: 'warning' });
      return;
    }

    try {
      await eventsAPI.addGuest(eventId, newUtorid);
      enqueueSnackbar('Participant added successfully', { variant: 'success' });
      setNewUtorid('');
      setAddGuestDialog(false);
      await fetchEvent();
    } catch (error) {
      console.error('Failed to add guest:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to add participant',
        { variant: 'error' }
      );
    }
  };

  const handleRemoveGuest = async (userId) => {
    try {
      await eventsAPI.removeGuest(eventId, userId);
      enqueueSnackbar('Participant removed successfully', { variant: 'success' });
      await fetchEvent();
    } catch (error) {
      console.error('Failed to remove guest:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to remove participant',
        { variant: 'error' }
      );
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

  const canManage = hasRole('manager') || isOrganizer;

  return (
    <Box>
      <Button onClick={() => navigate('/manage-events')} sx={{ mb: 2 }}>
        ← Back to Event Management
      </Button>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4">{event.name}</Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => navigate(`/manage-events/${eventId}/edit`)}
            sx={{ mr: 1 }}
          >
            Edit Event
          </Button>
          {(hasRole('manager') || isOrganizer) && (
            <Button
              variant="contained"
              startIcon={<AwardIcon />}
              onClick={() => navigate(`/manage-events/${eventId}/award`)}
            >
              Award Points
            </Button>
          )}
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Event information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Event Information
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>Location:</strong> {event.location}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>Start:</strong>{' '}
                {format(new Date(event.startTime), 'yyyy-MM-dd HH:mm', { locale: enUS })}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>End:</strong>{' '}
                {format(new Date(event.endTime), 'yyyy-MM-dd HH:mm', { locale: enUS })}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>Capacity:</strong> {event.capacity || 'Unlimited'}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>Registered:</strong> {event.numGuests || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Points Pool:</strong> {event.pointsRemain || 0} / {event.pointsRemain + (event.pointsAwarded || 0)} points
              </Typography>
              <Chip
                label={event.published ? 'Published' : 'Unpublished'}
                color={event.published ? 'success' : 'default'}
                sx={{ mt: 2 }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Organizer management */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Organizers</Typography>
                {hasRole('manager') && (
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => setAddOrganizerDialog(true)}
                  >
                    Add
                  </Button>
                )}
              </Box>

              {event.organizers && event.organizers.length > 0 ? (
                <List dense>
                  {event.organizers.map((org) => (
                    <ListItem key={org.id}>
                      <ListItemText
                        primary={org.name}
                        secondary={org.utorid}
                      />
                      {hasRole('manager') && (
                        <ListItemSecondaryAction>
                          <IconButton
                            edge="end"
                            size="small"
                            onClick={() => handleRemoveOrganizer(org.id)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </ListItemSecondaryAction>
                      )}
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No organizers
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Participant management */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">
                  Participants ({event.guests?.length || 0} people)
                </Typography>
                {canManage && (
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => setAddGuestDialog(true)}
                  >
                    Add Participant
                  </Button>
                )}
              </Box>

              {event.guests && event.guests.length > 0 ? (
                <List dense>
                  {event.guests.map((guest) => (
                    <ListItem key={guest.id}>
                      <ListItemText
                        primary={guest.name}
                        secondary={guest.utorid}
                      />
                      {hasRole('manager') && (
                        <ListItemSecondaryAction>
                          <IconButton
                            edge="end"
                            size="small"
                            onClick={() => handleRemoveGuest(guest.id)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </ListItemSecondaryAction>
                      )}
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No participants
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Add organizer dialog */}
      <Dialog open={addOrganizerDialog} onClose={() => setAddOrganizerDialog(false)}>
        <DialogTitle>Add Organizer</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="UTorID"
            value={newUtorid}
            onChange={(e) => setNewUtorid(e.target.value)}
            placeholder="e.g., alice001"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOrganizerDialog(false)}>Cancel</Button>
          <Button onClick={handleAddOrganizer} variant="contained">
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add participant dialog */}
      <Dialog open={addGuestDialog} onClose={() => setAddGuestDialog(false)}>
        <DialogTitle>Add Participant</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="UTorID"
            value={newUtorid}
            onChange={(e) => setNewUtorid(e.target.value)}
            placeholder="e.g., alice001"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddGuestDialog(false)}>Cancel</Button>
          <Button onClick={handleAddGuest} variant="contained">
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

