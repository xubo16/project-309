import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Edit as EditIcon,
  CardGiftcard as AwardIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { eventsAPI } from '../../api/events';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';

export default function MyEvents() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyEvents();
  }, []);

  const fetchMyEvents = async () => {
    setLoading(true);
    try {
      // Get all events, then filter for events where user is organizer on frontend
      // Note: Backend may not support filtering by organizer, simplified handling here
      const res = await eventsAPI.getEvents({ limit: 100 });
      const allEvents = res.data.results || [];
      
      // Filter events where user is organizer
      const myEvents = allEvents.filter(event => {
        if (!event.organizers) return false;
        return event.organizers.some(org => org.id === user?.id);
      });
      
      setEvents(myEvents);
    } catch (error) {
      console.error('Failed to fetch my events:', error);
      enqueueSnackbar('Failed to fetch my events', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const isUpcoming = (event) => {
    return new Date(event.startTime) > new Date();
  };

  const isOngoing = (event) => {
    const now = new Date();
    return new Date(event.startTime) <= now && new Date(event.endTime) > now;
  };

  const isPast = (event) => {
    return new Date(event.endTime) <= new Date();
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        My Events
      </Typography>

      <Typography variant="body2" color="text.secondary" paragraph>
        Events you are organizing
      </Typography>

      {loading ? (
        <Box display="flex" justifyContent="center" p={3}>
          <CircularProgress />
        </Box>
      ) : events.length === 0 ? (
        <Alert severity="info">
          You are currently not an organizer of any events
        </Alert>
      ) : (
        <Grid container spacing={2}>
          {events.map((event) => (
            <Grid item xs={12} md={6} key={event.id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                    <Typography variant="h6">{event.name}</Typography>
                    {isUpcoming(event) && <Chip label="Upcoming" color="info" size="small" />}
                    {isOngoing(event) && <Chip label="Ongoing" color="success" size="small" />}
                    {isPast(event) && <Chip label="Ended" color="default" size="small" />}
                  </Box>

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    📍 {event.location}
                  </Typography>

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    📅 {format(new Date(event.startTime), 'yyyy-MM-dd HH:mm', { locale: enUS })}
                  </Typography>

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    👥 Registered: {event.numGuests || 0}
                    {event.capacity && ` / ${event.capacity}`}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    💰 Remaining Points: {event.pointsRemain || 0} / {event.pointsRemain + (event.pointsAwarded || 0)} points
                  </Typography>

                  <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ViewIcon />}
                      onClick={() => navigate(`/manage-events/${event.id}`)}
                    >
                      Manage
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<AwardIcon />}
                      onClick={() => navigate(`/manage-events/${event.id}/award`)}
                    >
                      Award Points
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

