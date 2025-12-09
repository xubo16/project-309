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
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { usersAPI } from '../../api/users';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';

export default function EditUser() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { user: currentUser, hasRole } = useAuth();

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    verified: false,
    suspicious: false,
    role: 'regular',
  });
  const [userInfo, setUserInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (hasRole('manager')) {
      fetchUser();
    }
  }, [userId, hasRole]);

  const fetchUser = async () => {
    setFetching(true);
    try {
      const res = await usersAPI.getUser(userId);
      const user = res.data;
      setUserInfo(user);
      setFormData({
        email: user.email || '',
        verified: user.verified || false,
        suspicious: user.suspicious || false,
        role: user.role || 'regular',
      });
    } catch (err) {
      console.error('Failed to fetch user:', err);
      setError(err.response?.data?.error || 'Failed to load user information');
      enqueueSnackbar('Failed to load user information', { variant: 'error' });
    } finally {
      setFetching(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const updateData = {};
      if (formData.email !== userInfo.email) {
        updateData.email = formData.email;
      }
      if (formData.verified !== userInfo.verified) {
        updateData.verified = formData.verified;
      }
      if (formData.suspicious !== userInfo.suspicious) {
        updateData.suspicious = formData.suspicious;
      }
      if (formData.role !== userInfo.role) {
        updateData.role = formData.role;
      }

      if (Object.keys(updateData).length === 0) {
        enqueueSnackbar('No changes', { variant: 'info' });
        return;
      }

      await usersAPI.updateUser(userId, updateData);
      enqueueSnackbar('User updated successfully!', { variant: 'success' });
      navigate('/manage-users');
    } catch (err) {
      console.error('Failed to update user:', err);
      setError(err.response?.data?.error || 'Failed to update user');
      enqueueSnackbar(err.response?.data?.error || 'Failed to update user', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!hasRole('manager')) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You do not have permission to access this page.</Alert>
      </Box>
    );
  }

  if (fetching) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error && !userInfo) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
        <Button onClick={() => navigate('/manage-users')} sx={{ mt: 2 }}>
          Back to User Management
        </Button>
      </Box>
    );
  }

  const getRoleOptions = () => {
    if (currentUser?.role === 'superuser') {
      return [
        { value: 'regular', label: 'Regular User' },
        { value: 'cashier', label: 'Cashier' },
        { value: 'manager', label: 'Manager' },
        { value: 'superuser', label: 'Superuser' },
      ];
    } else if (currentUser?.role === 'manager') {
      return [
        { value: 'regular', label: 'Regular User' },
        { value: 'cashier', label: 'Cashier' },
      ];
    }
    return [];
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Edit User
      </Typography>

      {userInfo && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>User Information</Typography>
            <Typography variant="body1">
              <strong>UTorID:</strong> {userInfo.utorid}
            </Typography>
            <Typography variant="body1">
              <strong>Name:</strong> {userInfo.name}
            </Typography>
            <Typography variant="body1">
              <strong>Current Points:</strong> {userInfo.points}
            </Typography>
            <Typography variant="body1">
              <strong>Registration Date:</strong> {new Date(userInfo.createdAt).toLocaleString('en-US')}
            </Typography>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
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
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select
                    name="role"
                    value={formData.role}
                    label="Role"
                    onChange={handleFormChange}
                    disabled={userInfo?.role === 'superuser'}
                  >
                    {getRoleOptions().map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                {userInfo?.role === 'superuser' ? (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    Superuser role cannot be modified
                  </Alert>
                ) : (
                  <Alert severity="info" sx={{ mt: 1 }}>
                    {currentUser?.role === 'manager'
                      ? 'Managers can only set regular user or cashier roles'
                      : 'Superusers can set any role'}
                  </Alert>
                )}
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.verified}
                      onChange={handleFormChange}
                      name="verified"
                      color="primary"
                    />
                  }
                  label="Verified"
                />
                <Alert severity="info" sx={{ mt: 1 }}>
                  Verified users can create redemption requests and transfer points
                </Alert>
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.suspicious}
                      onChange={handleFormChange}
                      name="suspicious"
                      color="error"
                    />
                  }
                  label="Suspicious User"
                />
                <Alert severity="warning" sx={{ mt: 1 }}>
                  Suspicious users cannot be promoted to cashier
                </Alert>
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
                {loading ? <CircularProgress size={24} /> : 'Save Changes'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/manage-users')}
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

