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
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../../api/auth';
import { useSnackbar } from 'notistack';

export default function ForgotPassword() {
  const [utorid, setUtorid] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authAPI.requestReset(utorid);
      const { resetToken, emailSent, email } = res.data;
      
      if (emailSent) {
        // Email sent successfully
        setSuccess(true);
        enqueueSnackbar(`Password reset link sent to ${email}`, { variant: 'success' });
      } else if (resetToken) {
        // No email or email sending failed, show token
        setResetToken(resetToken);
        setSuccess(true);
        enqueueSnackbar('Password reset request sent!', { variant: 'success' });
      }
    } catch (err) {
      console.error('Failed to request password reset:', err);
      setError(err.response?.data?.error || 'Failed to request password reset');
      enqueueSnackbar(err.response?.data?.error || 'Failed to request password reset', { variant: 'error' });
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
          Forgot Password
        </Typography>

        {!success ? (
          <>
            {error && (
              <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                {error}
              </Alert>
            )}

            <Alert severity="info" sx={{ width: '100%', mb: 2 }}>
              Please enter your UTorID, and we will generate a password reset link.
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
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2 }}
                disabled={loading || !utorid}
              >
                {loading ? <CircularProgress size={24} /> : 'Send Reset Request'}
              </Button>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Link href="/login" variant="body2">
                  Back to Login
                </Link>
              </Box>
            </Box>
          </>
        ) : (
          <>
            <Alert severity="success" sx={{ width: '100%', mb: 2 }}>
              Password reset request sent successfully!
            </Alert>

            <Box sx={{ width: '100%', mt: 2 }}>
              {resetToken ? (
                // Show token (user has no email or email sending failed)
                <>
                  <Typography variant="body1" gutterBottom>
                    Your reset token is:
                  </Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.100', mb: 2 }}>
                    <Typography variant="h6" align="center" sx={{ wordBreak: 'break-all' }}>
                      {resetToken}
                    </Typography>
                  </Paper>
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    Please save this token. It will expire in 1 hour.
                  </Alert>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={() => navigate(`/reset-password/${resetToken}`)}
                    sx={{ mb: 2 }}
                  >
                    Go to Reset Password
                  </Button>
                </>
              ) : (
                // Email sent successfully
                <>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    We have sent a password reset link to your email. Please check your inbox and click the link to reset your password.
                  </Alert>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    If you didn't receive the email, please check your spam folder or try again later.
                  </Typography>
                </>
              )}
              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate('/login')}
              >
                Back to Login
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Container>
  );
}

