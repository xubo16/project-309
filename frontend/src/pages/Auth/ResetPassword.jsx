import React, { useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Container,
  Paper,
  CircularProgress,
  Alert,
  Link,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { authAPI } from '../../api/auth';
import { useSnackbar } from 'notistack';

export default function ResetPassword() {
  const { resetToken } = useParams();
  const [utorid, setUtorid] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      enqueueSnackbar('Passwords do not match', { variant: 'error' });
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      enqueueSnackbar('Password must be at least 8 characters', { variant: 'error' });
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword(resetToken, utorid, password);
      setSuccess(true);
      enqueueSnackbar('Password reset successful!', { variant: 'success' });
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      console.error('Failed to reset password:', err);
      setError(err.response?.data?.error || 'Password reset failed');
      enqueueSnackbar(err.response?.data?.error || 'Password reset failed', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Paper elevation={6} sx={{ mt: 8, p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
          CSSU Loyalty Program
        </Typography>
        <Typography variant="h6" sx={{ mb: 3 }}>
          Reset Password
        </Typography>

        {success ? (
          <>
            <Alert severity="success" sx={{ width: '100%', mb: 2 }}>
              Password reset successful! Redirecting to login page...
            </Alert>
            <Button
              fullWidth
              variant="contained"
              onClick={() => navigate('/login')}
            >
              Sign In Now
            </Button>
          </>
        ) : (
          <>
            {error && (
              <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                {error}
              </Alert>
            )}

            <Alert severity="info" sx={{ width: '100%', mb: 2 }}>
              Please enter your UTorID and new password.
            </Alert>

            <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1, width: '100%' }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="utorid"
                label="UTorID"
                name="utorid"
                autoComplete="utorid"
                autoFocus
                value={utorid}
                onChange={(e) => setUtorid(e.target.value)}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="New Password"
                type="password"
                id="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                helperText="Password must be at least 8 characters"
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="confirmPassword"
                label="Confirm New Password"
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading || !utorid || !password || !confirmPassword}
              >
                {loading ? <CircularProgress size={24} /> : 'Reset Password'}
              </Button>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Link href="/login" variant="body2">
                  Back to Login
                </Link>
              </Box>
            </Box>
          </>
        )}
      </Paper>
    </Container>
  );
}

