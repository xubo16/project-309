import React, { useState } from 'react';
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
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { usersAPI } from '../../api/users';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';

export default function CreateUser() {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const { hasRole } = useAuth();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        utorid: '',
        name: '',
        email: '',
    });
    const [error, setError] = useState('');

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await usersAPI.createUser(formData);
            enqueueSnackbar('User created successfully!', { variant: 'success' });
            navigate('/manage-users');
        } catch (err) {
            console.error('Failed to create user:', err);
            setError(err.response?.data?.error || 'Failed to create user');
            enqueueSnackbar(err.response?.data?.error || 'Failed to create user', { variant: 'error' });
        } finally {
            setLoading(false);
        }
    };

    if (!hasRole('cashier')) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error">You do not have permission to access this page.</Alert>
            </Box>
        );
    }

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Create New User
            </Typography>

            <Card sx={{ maxWidth: 800, mx: 'auto' }}>
                <CardContent sx={{ p: 4 }}>
                    <Alert severity="info" sx={{ mb: 3 }}>
                        After creating a user, the system will generate a password reset link. Users need to activate their account by resetting their password.
                    </Alert>

                    <Box component="form" onSubmit={handleSubmit}>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <TextField
                                    label="UTorID"
                                    fullWidth
                                    name="utorid"
                                    value={formData.utorid}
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
                                    helperText="UTorID format: lowercase letters + numbers, e.g., alice001"
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    label="Name"
                                    fullWidth
                                    name="name"
                                    value={formData.name}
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
                                    helperText="1-50 characters"
                                />
                            </Grid>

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
                                    helperText="User email address"
                                />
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
                                {loading ? <CircularProgress size={24} /> : 'Create User'}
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

