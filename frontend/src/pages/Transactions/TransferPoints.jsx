import React, { useState } from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Alert,
    CircularProgress,
} from '@mui/material';
import { transactionsAPI } from '../../api/transactions';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';

export default function TransferPoints() {
    const { user, fetchUserInfo } = useAuth();
    const { enqueueSnackbar } = useSnackbar();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        utorid: '',
        amount: '',
        remark: '',
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.utorid) {
            enqueueSnackbar('Please enter recipient UTorID', { variant: 'warning' });
            return;
        }

        if (formData.utorid === user.utorid) {
            enqueueSnackbar('Cannot transfer to yourself', { variant: 'error' });
            return;
        }

        if (!formData.amount || parseInt(formData.amount) <= 0) {
            enqueueSnackbar('Please enter a valid points amount', { variant: 'warning' });
            return;
        }

        if (parseInt(formData.amount) > user.points) {
            enqueueSnackbar('Insufficient points', { variant: 'error' });
            return;
        }

        if (!user.verified) {
            enqueueSnackbar('Account not verified, cannot transfer', { variant: 'error' });
            return;
        }

        setLoading(true);
        try {
            const data = {
                amount: parseInt(formData.amount),
            };

            if (formData.remark) {
                data.remark = formData.remark;
            }

            // Use utorid as parameter (backend will automatically identify)
            await transactionsAPI.createTransfer(formData.utorid, data);

            enqueueSnackbar('Transfer successful!', { variant: 'success' });

            // Refresh user points
            await fetchUserInfo();

            // Reset form
            setFormData({ utorid: '', amount: '', remark: '' });
        } catch (error) {
            console.error('Failed to transfer points:', error);
            enqueueSnackbar(
                error.response?.data?.error || 'Transfer failed',
                { variant: 'error' }
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Transfer Points
            </Typography>

            <Alert severity="info" sx={{ mb: 3 }}>
                Current Points: <strong>{user?.points || 0}</strong>
                {!user?.verified && (
                    <Typography variant="body2" color="error.main" sx={{ mt: 1 }}>
                        ⚠️ Your account is not verified, cannot transfer
                    </Typography>
                )}
            </Alert>

            <Card>
                <CardContent>
                    <Box component="form" onSubmit={handleSubmit}>
                        {/* Recipient UTorID */}
                        <TextField
                            fullWidth
                            required
                            label="Recipient UTorID"
                            value={formData.utorid}
                            onChange={(e) => setFormData({ ...formData, utorid: e.target.value })}
                            placeholder="e.g., alice001"
                            helperText="Enter recipient's UTorID, e.g., alice001, bob0002, etc."
                            sx={{ mb: 2 }}
                        />

                        {/* Transfer amount */}
                        <TextField
                            fullWidth
                            required
                            type="number"
                            label="Points Amount"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                            inputProps={{ min: '1', max: user?.points || 0 }}
                            helperText={`Available points: ${user?.points || 0}`}
                            sx={{ mb: 2 }}
                        />

                        {/* Remark */}
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Remark (Optional)"
                            value={formData.remark}
                            onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                            placeholder="e.g., Repayment, birthday gift, etc."
                            sx={{ mb: 3 }}
                        />

                        {/* Submit button */}
                        <Box sx={{ display: 'flex', gap: 2 }}>
                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                disabled={loading || !user?.verified}
                                fullWidth
                            >
                                {loading ? <CircularProgress size={24} /> : 'Confirm Transfer'}
                            </Button>
                            <Button
                                variant="outlined"
                                size="large"
                                onClick={() => setFormData({ utorid: '', amount: '', remark: '' })}
                            >
                                Reset
                            </Button>
                        </Box>
                    </Box>
                </CardContent>
            </Card>

            {/* Instructions */}
            <Card sx={{ mt: 2 }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        Transfer Instructions
                    </Typography>
                    <Typography variant="body2" component="div">
                        <ul>
                            <li>Transfer requires verified account (verified by Manager)</li>
                            <li>Transfer is instant, points will be immediately deducted from your account and transferred to recipient</li>
                            <li>Transfer cannot be undone, please carefully verify recipient information</li>
                            <li>Transfer amount must be greater than 0 and not exceed your current points</li>
                            <li>Enter recipient's UTorID (e.g., alice001), system will automatically find the user</li>
                        </ul>
                    </Typography>

                    <Alert severity="info" sx={{ mt: 2 }}>
                        <Typography variant="body2">
                            <strong>Example UTorIDs:</strong>
                        </Typography>
                        <Typography variant="caption" component="div">
                            • alice001 (Alice Zhang)<br />
                            • bob0002 (Bob Smith)<br />
                            • carol03 (Carol Martinez)
                        </Typography>
                    </Alert>
                </CardContent>
            </Card>
        </Box>
    );
}
