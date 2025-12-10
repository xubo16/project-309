import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Grid,
  Avatar,
  Divider,
  Tabs,
  Tab,
  Chip,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { usersAPI } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';

function TabPanel({ children, value, index }) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function Profile() {
  const { user, fetchUserInfo } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    birthday: '',
  });
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        birthday: user.birthday || '',
      });
      if (user.avatarUrl) {
        // Build complete avatar URL
        const baseURL = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
        // If avatarUrl is already a complete URL, use it directly; otherwise concatenate baseURL
        if (user.avatarUrl.startsWith('http')) {
          setAvatarPreview(user.avatarUrl);
        } else {
          setAvatarPreview(`${baseURL}${user.avatarUrl}`);
        }
      }
    }
  }, [user]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        enqueueSnackbar('Avatar file size cannot exceed 5MB', { variant: 'error' });
        return;
      }
      if (!file.type.startsWith('image/')) {
        enqueueSnackbar('Please select an image file', { variant: 'error' });
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formDataToSend = new FormData();
      let hasChanges = false;
      
      // Add text fields (always include them, backend will handle unchanged fields)
      if (formData.name && formData.name !== user.name) {
        formDataToSend.append('name', formData.name);
        hasChanges = true;
      }
      if (formData.email && formData.email !== user.email) {
        formDataToSend.append('email', formData.email);
        hasChanges = true;
      }
      if (formData.birthday && formData.birthday !== user.birthday) {
        formDataToSend.append('birthday', formData.birthday);
        hasChanges = true;
      }

      // Add avatar file
      if (avatarFile) {
        formDataToSend.append('avatar', avatarFile);
        // When only uploading avatar, also send current name to satisfy backend validation
        if (!hasChanges) {
          formDataToSend.append('name', user.name);
        }
        hasChanges = true;
      }

      // If no changes, return directly
      if (!hasChanges) {
        enqueueSnackbar('No changes to update', { variant: 'info' });
        return;
      }

      await usersAPI.updateMe(formDataToSend);
      enqueueSnackbar('Profile updated successfully! 🎉', { variant: 'success' });
      await fetchUserInfo(); // Refresh user info
      setAvatarFile(null);
    } catch (error) {
      console.error('Failed to update profile:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to update profile',
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      enqueueSnackbar('New password and confirm password do not match', { variant: 'error' });
      setLoading(false);
      return;
    }

    if (passwordData.newPassword.length < 8) {
      enqueueSnackbar('Password must be at least 8 characters', { variant: 'error' });
      setLoading(false);
      return;
    }

    try {
      await usersAPI.updatePassword(passwordData.oldPassword, passwordData.newPassword);
      enqueueSnackbar('Password updated successfully!', { variant: 'success' });
      setPasswordData({
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (error) {
      console.error('Failed to update password:', error);
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to update password',
        { variant: 'error' }
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Profile
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={3} mb={3}>
            <Avatar
              src={avatarPreview}
              sx={{ width: 100, height: 100 }}
            >
              {user.name ? user.name[0] : user.utorid[0]}
            </Avatar>
            <Box>
              <Typography variant="h5">{user.name || user.utorid}</Typography>
              <Typography variant="body2" color="text.secondary">
                {user.utorid}
              </Typography>
              <Chip
                label={user.verified ? 'Verified' : 'Unverified'}
                color={user.verified ? 'success' : 'default'}
                size="small"
                sx={{ mt: 1 }}
              />
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
            <Tab label="Basic Info" />
            <Tab label="Change Password" />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            <Box component="form" onSubmit={handleUpdateProfile}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    label="UTorID"
                    fullWidth
                    value={user.utorid}
                    disabled
                    helperText="UTorID cannot be modified"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Role"
                    fullWidth
                    value={
                      user.role === 'regular'
                        ? 'Regular User'
                        : user.role === 'cashier'
                        ? 'Cashier'
                        : user.role === 'manager'
                        ? 'Manager'
                        : 'Superuser'
                    }
                    disabled
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Name"
                    fullWidth
                    name="name"
                    value={formData.name}
                    onChange={handleFormChange}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Email"
                    fullWidth
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFormChange}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Birthday"
                    fullWidth
                    type="date"
                    name="birthday"
                    value={formData.birthday}
                    onChange={handleFormChange}
                    InputLabelProps={{ shrink: true }}
                    inputProps={{ max: new Date().toISOString().split('T')[0] }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    label="Current Points"
                    fullWidth
                    value={user.points}
                    disabled
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box>
                    <Typography variant="body2" gutterBottom>
                      Avatar
                    </Typography>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar
                        src={avatarPreview}
                        sx={{ width: 80, height: 80 }}
                      >
                        {user.name ? user.name[0] : user.utorid[0]}
                      </Avatar>
                      <Button
                        variant="outlined"
                        component="label"
                        startIcon={<PhotoCamera />}
                      >
                        Upload Avatar
                        <input
                          type="file"
                          hidden
                          accept="image/*"
                          onChange={handleAvatarChange}
                        />
                      </Button>
                      {avatarFile && (
                        <Typography variant="body2" color="text.secondary">
                          {avatarFile.name}
                        </Typography>
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                      Supports JPG, PNG formats, file size not exceeding 5MB
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{ mr: 2 }}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Save Changes'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Box component="form" onSubmit={handleUpdatePassword}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    label="Current Password"
                    fullWidth
                    type="password"
                    name="oldPassword"
                    value={passwordData.oldPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    label="New Password"
                    fullWidth
                    type="password"
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    required
                    helperText="Password must be at least 8 characters"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    label="Confirm New Password"
                    fullWidth
                    type="password"
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </Grid>

                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="secondary"
                    disabled={loading}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Update Password'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </TabPanel>
        </CardContent>
      </Card>

      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Account Information
          </Typography>
          <Divider sx={{ my: 2 }} />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Registration Date
              </Typography>
              <Typography variant="body1">
                {user.createdAt ? format(new Date(user.createdAt), 'yyyy-MM-dd HH:mm') : '-'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Last Login
              </Typography>
              <Typography variant="body1">
                {user.lastLogin ? format(new Date(user.lastLogin), 'yyyy-MM-dd HH:mm') : 'Never logged in'}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}

