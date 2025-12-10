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
      console.log('[EditUser] ===== FETCHING USER =====');
      console.log('[EditUser] Fetching user with ID:', userId);
      const res = await usersAPI.getUser(userId);
      console.log('[EditUser] Raw API response:', res);
      console.log('[EditUser] Raw API response.data:', res.data);
      console.log('[EditUser] Raw API response.data (JSON):', JSON.stringify(res.data, null, 2));
      const user = res.data;
      console.log('[EditUser] ===== RECEIVED USER DATA =====');
      console.log('[EditUser] Full user object:', user);
      console.log('[EditUser] Full user object (JSON):', JSON.stringify(user, null, 2));
      console.log('[EditUser] User keys:', Object.keys(user));
      console.log('[EditUser] User keys count:', Object.keys(user).length);
      console.log('[EditUser] User suspicious value:', user.suspicious, 'type:', typeof user.suspicious);
      console.log('[EditUser] Has suspicious property?', 'suspicious' in user);
      console.log('[EditUser] user.suspicious === undefined?', user.suspicious === undefined);
      console.log('[EditUser] user.hasOwnProperty("suspicious")?', user.hasOwnProperty('suspicious'));
      setUserInfo(user);
      const suspiciousValue = user.suspicious !== undefined ? user.suspicious : false;
      setFormData({
        email: user.email || '',
        verified: user.verified || false,
        suspicious: suspiciousValue,
        role: user.role || 'regular',
      });
      console.log('[EditUser] Set formData suspicious to:', suspiciousValue);
      console.log('[EditUser] ===== FETCH COMPLETE =====');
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
    const newValue = type === 'checkbox' ? checked : value;
    console.log(`[EditUser] Field changed - ${name}:`, newValue, '(type:', type, ')');
    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('=== EditUser handleSubmit START ===');
    console.log('Current userInfo:', userInfo);
    console.log('Current formData:', formData);

    try {
      const updateData = {};
      if (formData.email !== userInfo.email) {
        updateData.email = formData.email;
        console.log('Email changed:', userInfo.email, '->', formData.email);
      }
      if (formData.verified !== userInfo.verified) {
        updateData.verified = formData.verified;
        console.log('Verified changed:', userInfo.verified, '->', formData.verified);
      }
      if (formData.suspicious !== userInfo.suspicious) {
        updateData.suspicious = formData.suspicious;
        console.log('Suspicious changed:', userInfo.suspicious, '->', formData.suspicious);
      }
      if (formData.role !== userInfo.role) {
        updateData.role = formData.role;
        console.log('Role changed:', userInfo.role, '->', formData.role);
      }

      console.log('Final updateData to send:', updateData);

      if (Object.keys(updateData).length === 0) {
        console.log('No changes detected');
        enqueueSnackbar('No changes', { variant: 'info' });
        return;
      }

      console.log('Calling usersAPI.updateUser with userId:', userId, 'and data:', updateData);
      const response = await usersAPI.updateUser(userId, updateData);
      console.log('API response:', response);
      console.log('API response data:', response.data);
      console.log('Updated suspicious in response:', response.data?.suspicious);
      enqueueSnackbar('User updated successfully!', { variant: 'success' });
      // Add a small delay to ensure backend has processed the update
      setTimeout(() => {
        navigate('/manage-users');
      }, 100);
    } catch (err) {
      console.error('Failed to update user:', err);
      console.error('Error response:', err.response);
      setError(err.response?.data?.error || 'Failed to update user');
      enqueueSnackbar(err.response?.data?.error || 'Failed to update user', { variant: 'error' });
    } finally {
      setLoading(false);
      console.log('=== EditUser handleSubmit END ===');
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

      <Card sx={{ maxWidth: 900, mx: 'auto' }}>
        <CardContent sx={{ p: 4 }}>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  label="Email"
                  fullWidth
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  required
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
                  placeholder="user@example.com"
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined" size="medium">
                  <InputLabel shrink>Role</InputLabel>
                  <Select
                    name="role"
                    value={formData.role}
                    label="Role"
                    onChange={handleFormChange}
                    disabled={userInfo?.role === 'superuser'}
                    displayEmpty
                    sx={{
                      '& .MuiInputLabel-root': {
                        backgroundColor: 'white',
                        px: 0.5,
                      }
                    }}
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
                <Box sx={{
                  border: '1px solid #e0e0e0',
                  borderRadius: 1,
                  p: 2,
                  height: 'fit-content',
                }}>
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
                </Box>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box sx={{
                  border: '1px solid #e0e0e0',
                  borderRadius: 1,
                  p: 2,
                  height: 'fit-content',
                }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.suspicious}
                        onChange={handleFormChange}
                        name="suspicious"
                        color="error"
                        disabled={userInfo?.role === 'superuser'}
                      />
                    }
                    label="Suspicious User"
                  />
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    {userInfo?.role === 'cashier'
                      ? "Suspicious cashiers' transactions require manager approval"
                      : "Suspicious users cannot be promoted to cashier"}
                  </Alert>
                </Box>
              </Grid>
            </Grid>

            {error && (
              <Alert severity="error" sx={{ mt: 3 }}>
                {error}
              </Alert>
            )}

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
                {loading ? <CircularProgress size={24} /> : 'Save Changes'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/manage-users')}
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

