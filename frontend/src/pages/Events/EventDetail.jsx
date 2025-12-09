import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  Grid,
} from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  LocationOn as LocationIcon,
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  PersonRemove as PersonRemoveIcon,
} from '@mui/icons-material';
import { eventsAPI } from '../../api/events';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';

export default function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, currentView, hasRole } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRsvped, setIsRsvped] = useState(false);
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getEvent(eventId);
      setEvent(res.data);
      
      // Check if already RSVPed
      if (res.data.guests) {
        const guestIds = res.data.guests.map(g => g.id);
        setIsRsvped(guestIds.includes(user?.id));
      }
      
      // Check if is organizer
      if (res.data.organizers) {
        const organizerIds = res.data.organizers.map(o => o.id);
        setIsOrganizer(organizerIds.includes(user?.id));
      }
    } catch (error) {
      console.error('Failed to fetch event:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to fetch event details',
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRsvp = async () => {
    try {
      await eventsAPI.rsvpEvent(eventId);
      enqueueSnackbar('RSVP successful!', { variant: 'success' });
      await fetchEvent();
    } catch (error) {
      console.error('Failed to RSVP:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'RSVP failed',
        { variant: 'error' }
      );
    }
  };

  const handleCancelRsvp = async () => {
    try {
      await eventsAPI.cancelRsvp(eventId);
      enqueueSnackbar('RSVP cancelled', { variant: 'success' });
      await fetchEvent();
    } catch (error) {
      console.error('Failed to cancel RSVP:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to cancel RSVP',
        { variant: 'error' }
      );
    }
  };

  const isUpcoming = () => {
    if (!event) return false;
    return new Date(event.startTime) > new Date();
  };

  const isOngoing = () => {
    if (!event) return false;
    const now = new Date();
    return new Date(event.startTime) <= now && new Date(event.endTime) > now;
  };

  const isPast = () => {
    if (!event) return false;
    return new Date(event.endTime) <= new Date();
  };

  const isFull = () => {
    if (!event || !event.capacity) return false;
    return event.numGuests >= event.capacity;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!event) {
    return (
      <Alert severity="error">
        Event does not exist or is not published
      </Alert>
    );
  }

  const canRsvp = isUpcoming() && !isFull() && !isRsvped && !isOrganizer;
  const canCancelRsvp = isUpcoming() && isRsvped;

  return (
    <Box>
      <Button onClick={() => navigate('/events')} sx={{ mb: 2 }}>
        ← Back to Events List
      </Button>

      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
            <Typography variant="h4">{event.name}</Typography>
            {isUpcoming() && <Chip label="Upcoming" color="info" />}
            {isOngoing() && <Chip label="Ongoing" color="success" />}
            {isPast() && <Chip label="Ended" color="default" />}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Event description */}
          {event.description && (
            <Typography variant="body1" paragraph>
              {event.description}
            </Typography>
          )}

          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <Box display="flex" alignItems="center" mb={1}>
                <LocationIcon sx={{ mr: 1, color: 'text.secondary' }} />
                <Typography variant="body1">
                  <strong>Location:</strong> {event.location}
                </Typography>
              </Box>

              <Box display="flex" alignItems="center" mb={1}>
                <CalendarIcon sx={{ mr: 1, color: 'text.secondary' }} />
                <Typography variant="body1">
                  <strong>Start Time:</strong>{' '}
                  {format(new Date(event.startTime), 'yyyy-MM-dd HH:mm', { locale: enUS })}
                </Typography>
              </Box>

              <Box display="flex" alignItems="center" mb={1}>
                <CalendarIcon sx={{ mr: 1, color: 'text.secondary' }} />
                <Typography variant="body1">
                  <strong>End Time:</strong>{' '}
                  {format(new Date(event.endTime), 'yyyy-MM-dd HH:mm', { locale: enUS })}
                </Typography>
              </Box>

              <Box display="flex" alignItems="center">
                <PeopleIcon sx={{ mr: 1, color: 'text.secondary' }} />
                <Typography variant="body1">
                  <strong>Registered:</strong> {event.numGuests || 0}
                  {event.capacity && ` / ${event.capacity}`}
                  {!event.capacity && ' (Unlimited)'}
                </Typography>
              </Box>
            </Grid>
          </Grid>

          {/* Organizer information */}
          {event.organizers && event.organizers.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Organizers
              </Typography>
              <List dense>
                {event.organizers.map((org) => (
                  <ListItem key={org.id}>
                    <ListItemText
                      primary={org.name}
                      secondary={org.utorid}
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}

          {/* RSVP button */}
          {currentView === 'regular' && (
            <Box sx={{ mt: 3 }}>
              {canRsvp && (
                <Button
                  variant="contained"
                  startIcon={<PersonAddIcon />}
                  onClick={handleRsvp}
                  fullWidth
                >
                  RSVP
                </Button>
              )}

              {canCancelRsvp && (
                <Button
                  variant="outlined"
                  startIcon={<PersonRemoveIcon />}
                  onClick={handleCancelRsvp}
                  fullWidth
                >
                  Cancel RSVP
                </Button>
              )}

              {isRsvped && !canCancelRsvp && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  You have RSVPed to this event
                </Alert>
              )}

              {isFull() && !isRsvped && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Event is full
                </Alert>
              )}

              {isOrganizer && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  You are an organizer of this event
                </Alert>
              )}

              {isPast() && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Event has ended
                </Alert>
              )}
            </Box>
          )}

          {/* Manager/Organizer action buttons */}
          {(hasRole('manager') || isOrganizer) && (
            <Box sx={{ mt: 3 }}>
              <Button
                variant="outlined"
                onClick={() => navigate(`/manage-events/${eventId}`)}
                sx={{ mr: 2 }}
              >
                Manage Event
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

