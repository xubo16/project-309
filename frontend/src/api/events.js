import api from './axios';

// Event-related API
export const eventsAPI = {
  // Get event list
  getEvents: (params) => {
    return api.get('/events', { params });
  },

  // Get single event
  getEvent: (eventId) => {
    return api.get(`/events/${eventId}`);
  },

  // Create event (Manager)
  createEvent: (data) => {
    return api.post('/events', data);
  },

  // Update event (Manager/Organizer)
  updateEvent: (eventId, data) => {
    return api.patch(`/events/${eventId}`, data);
  },

  // Delete event (Manager)
  deleteEvent: (eventId) => {
    return api.delete(`/events/${eventId}`);
  },

  // Add organizer (Manager)
  addOrganizer: (eventId, utorid) => {
    return api.post(`/events/${eventId}/organizers`, { utorid });
  },

  // Remove organizer (Manager)
  removeOrganizer: (eventId, userId) => {
    return api.delete(`/events/${eventId}/organizers/${userId}`);
  },

  // Add guest (Manager/Organizer)
  addGuest: (eventId, utorid) => {
    return api.post(`/events/${eventId}/guests`, { utorid });
  },

  // Remove guest (Manager)
  removeGuest: (eventId, userId) => {
    return api.delete(`/events/${eventId}/guests/${userId}`);
  },

  // RSVP (Regular)
  rsvpEvent: (eventId) => {
    return api.post(`/events/${eventId}/guests/me`);
  },

  // Cancel RSVP (Regular)
  cancelRsvp: (eventId) => {
    return api.delete(`/events/${eventId}/guests/me`);
  },

  // Award points (Manager/Organizer)
  awardPoints: (eventId, data) => {
    return api.post(`/events/${eventId}/transactions`, { ...data, type: 'event' });
  },
};

