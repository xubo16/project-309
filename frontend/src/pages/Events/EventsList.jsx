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
import { eventsAPI } from '../../api/events';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';

export default function EventsList() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filter conditions
  const [filters, setFilters] = useState({
    name: '',
    location: '',
    started: '',
    ended: '',
  });

  useEffect(() => {
    fetchEvents();
  }, [page, rowsPerPage, filters]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        limit: rowsPerPage,
      };

      if (filters.name) params.name = filters.name;
      if (filters.location) params.location = filters.location;
      if (filters.started !== '') params.started = filters.started === 'true';
      if (filters.ended !== '') params.ended = filters.ended === 'true';

      const res = await eventsAPI.getEvents(params);
      setEvents(res.data.results || []);
      setTotalCount(res.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch events:', error);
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
        Events List
      </Typography>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Event Name"
                value={filters.name}
                onChange={(e) => handleFilterChange('name', e.target.value)}
                placeholder="Search event name"
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Location"
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                placeholder="Search location"
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                select
                fullWidth
                label="Status"
                value={filters.started}
                onChange={(e) => handleFilterChange('started', e.target.value)}
                SelectProps={{ native: true }}
              >
                <option value="">All</option>
                <option value="false">Not Started</option>
                <option value="true">Started</option>
              </TextField>
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                select
                fullWidth
                label="Ended"
                value={filters.ended}
                onChange={(e) => handleFilterChange('ended', e.target.value)}
                SelectProps={{ native: true }}
              >
                <option value="">All</option>
                <option value="false">Not Ended</option>
                <option value="true">Ended</option>
              </TextField>
            </Grid>
          </Grid>

          <Box sx={{ mt: 2 }}>
            <Button
              variant="outlined"
              onClick={() => {
                setFilters({ name: '', location: '', started: '', ended: '' });
                setPage(0);
              }}
            >
              Clear Filters
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Events list */}
      {loading ? (
        <Box display="flex" justifyContent="center" p={3}>
          <CircularProgress />
        </Box>
      ) : events.length === 0 ? (
        <Alert severity="info">No events found</Alert>
      ) : (
        <>
          <Grid container spacing={2}>
            {events.map((event) => (
              <Grid item xs={12} md={6} key={event.id}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                      <Typography variant="h6">{event.name}</Typography>
                      {isUpcoming(event) && (
                        <Chip label="Upcoming" color="info" size="small" />
                      )}
                      {isOngoing(event) && (
                        <Chip label="Ongoing" color="success" size="small" />
                      )}
                      {isPast(event) && (
                        <Chip label="Ended" color="default" size="small" />
                      )}
                    </Box>

                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      📍 {event.location}
                    </Typography>

                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      📅 {format(new Date(event.startTime), 'yyyy-MM-dd HH:mm', { locale: enUS })} - 
                      {format(new Date(event.endTime), 'HH:mm', { locale: enUS })}
                    </Typography>

                    {event.capacity && (
                      <Typography variant="body2" color="text.secondary">
                        👥 Capacity: {event.numGuests || 0} / {event.capacity}
                      </Typography>
                    )}

                    {!event.capacity && (
                      <Typography variant="body2" color="text.secondary">
                        👥 Registered: {event.numGuests || 0} people
                      </Typography>
                    )}
                  </CardContent>

                  <CardActions>
                    <Button
                      size="small"
                      onClick={() => navigate(`/events/${event.id}`)}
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

