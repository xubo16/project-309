import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Alert,
    CircularProgress,
    Paper,
} from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import { transactionsAPI } from '../../api/transactions';
import { useAuth } from '../../context/AuthContext';
import { useSnackbar } from 'notistack';

export default function CreateRedemption() {
    const { user, fetchUserInfo } = useAuth();
    const { enqueueSnackbar } = useSnackbar();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        amount: '',
        remark: '',
    });
    const [redemption, setRedemption] = useState(null);
    const pollingIntervalRef = useRef(null);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user.verified) {
            enqueueSnackbar('Account not verified, cannot create redemption request', { variant: 'error' });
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

        setLoading(true);
        try {
            const data = {
                amount: parseInt(formData.amount),
            };

            if (formData.remark) {
                data.remark = formData.remark;
            }

            const res = await transactionsAPI.createRedemption(data);
            setRedemption(res.data);

            enqueueSnackbar('Redemption request created successfully! Please go to the cashier and show the QR code', { variant: 'success' });

            // Reset form
            setFormData({ amount: '', remark: '' });
        } catch (error) {
            console.error('Failed to create redemption:', error);
            enqueueSnackbar(
                error.response?.data?.error || 'Failed to create redemption request',
                { variant: 'error' }
            );
        } finally {
            setLoading(false);
        }
    };

    const calculateValue = () => {
        if (!formData.amount) return 0;
        return (parseInt(formData.amount) / 100).toFixed(2);
    };

    // Poll to check redemption status
    useEffect(() => {
        if (!redemption) {
            // Clear polling
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
            return;
        }

        // If redemption has been processed, no need to poll
        if (redemption.processed) {
            return;
        }

        // Start polling, check every 3 seconds
        pollingIntervalRef.current = setInterval(async () => {
            try {
                const res = await transactionsAPI.getTransaction(redemption.id);
                const updatedTransaction = res.data;

                // If redemption is processed
                if (updatedTransaction.processed && !redemption.processed) {
                    // Refresh user points
                    await fetchUserInfo();
                    // Update local state
                    setRedemption(updatedTransaction);
                    enqueueSnackbar('Redemption processed! Points deducted', { variant: 'success' });
                    // Clear polling
                    if (pollingIntervalRef.current) {
                        clearInterval(pollingIntervalRef.current);
                        pollingIntervalRef.current = null;
                    }
                }
            } catch (error) {
                console.error('Failed to check redemption status:', error);
            }
        }, 3000); // Check every 3 seconds

        // Cleanup function
        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
        };
    }, [redemption, fetchUserInfo, enqueueSnackbar]);

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Create Redemption Request
            </Typography>

            <Alert severity="info" sx={{ mb: 3 }}>
                Current Points: <strong>{user?.points || 0}</strong> |
                Redemption Rate: <strong>100 points = $1</strong>
                {!user?.verified && (
                    <Typography variant="body2" color="error.main" sx={{ mt: 1 }}>
                        ⚠️ Your account is not verified, cannot create redemption request
                    </Typography>
                )}
            </Alert>

            {!redemption ? (
                <Card sx={{ maxWidth: 800, mx: 'auto' }}>
                    <CardContent sx={{ p: 4 }}>
                        <Box component="form" onSubmit={handleSubmit}>
                            <TextField
                                fullWidth
                                required
                                type="number"
                                label="Redemption Points Amount"
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                inputProps={{ min: '1', max: user?.points || 0 }}
                                helperText={`Redemption Value: $${calculateValue()}`}
                                variant="outlined"
                                size="medium"
                                InputLabelProps={{
                                    shrink: true,
                                }}
                                sx={{
                                    mb: 3,
                                    '& .MuiInputLabel-root': {
                                        backgroundColor: 'white',
                                        px: 0.5,
                                    }
                                }}
                            />

                            <TextField
                                fullWidth
                                multiline
                                rows={4}
                                label="Remark (Optional)"
                                value={formData.remark}
                                onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                                placeholder="Add any additional notes here..."
                                variant="outlined"
                                size="medium"
                                InputLabelProps={{
                                    shrink: true,
                                }}
                                sx={{
                                    mb: 3,
                                    '& .MuiInputLabel-root': {
                                        backgroundColor: 'white',
                                        px: 0.5,
                                    }
                                }}
                            />

                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                fullWidth
                                disabled={loading || !user?.verified}
                                sx={{
                                    py: 1.5,
                                    fontWeight: 600,
                                }}
                            >
                                {loading ? <CircularProgress size={24} /> : 'Create Redemption Request'}
                            </Button>
                        </Box>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardContent>
                        {redemption.processed ? (
                            <Alert severity="success" sx={{ mb: 3 }}>
                                ✅ Redemption processed! Points deducted
                                {redemption.processedBy && (
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        Processed By: {redemption.processedBy}
                                    </Typography>
                                )}
                            </Alert>
                        ) : (
                            <Alert severity="info" sx={{ mb: 3 }}>
                                ⏳ Redemption request created, waiting for cashier to process...
                                <Typography variant="body2" sx={{ mt: 1 }}>
                                    System will automatically refresh status
                                </Typography>
                            </Alert>
                        )}

                        <Typography variant="h6" gutterBottom>
                            Redemption Information
                        </Typography>

                        {/* Transaction ID - prominently displayed */}
                        <Alert severity="warning" sx={{ mb: 2 }}>
                            <Typography variant="h4" color="error.main" align="center">
                                Transaction ID: {redemption.id}
                            </Typography>
                            <Typography variant="caption" align="center" display="block">
                                Tell cashier this transaction ID
                            </Typography>
                        </Alert>

                        <Typography variant="body1" paragraph>
                            <strong>Redemption Points:</strong> {Math.abs(redemption.amount)} points
                        </Typography>
                        <Typography variant="body1" paragraph color="success.main">
                            <strong>Redemption Amount:</strong> ${(Math.abs(redemption.amount) / 100).toFixed(2)}
                        </Typography>

                        <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                            Show to Cashier (Choose One)
                        </Typography>

                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'stretch' }}>
                            {/* QR Code */}
                            <Paper
                                elevation={3}
                                sx={{
                                    p: 3,
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    bgcolor: 'white',
                                }}
                            >
                                <Typography variant="body2" gutterBottom>
                                    Scan QR Code
                                </Typography>
                                <QRCodeSVG
                                    value={JSON.stringify({
                                        type: 'redemption',
                                        transactionId: redemption.id,
                                        utorid: user.utorid,
                                        amount: Math.abs(redemption.amount),
                                    })}
                                    size={200}
                                    level="H"
                                />
                            </Paper>

                            {/* Transaction ID large display */}
                            <Paper
                                elevation={3}
                                sx={{
                                    p: 3,
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    bgcolor: 'warning.light',
                                }}
                            >
                                <Typography variant="body2" gutterBottom>
                                    Or Provide Transaction ID
                                </Typography>
                                <Typography variant="h2" color="error.main" fontWeight="bold">
                                    {redemption.id}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    Transaction ID
                                </Typography>
                            </Paper>
                        </Box>

                        {!redemption.processed && (
                            <Alert severity="warning" sx={{ mt: 3 }}>
                                Note: Points will be deducted after cashier processes the redemption
                            </Alert>
                        )}

                        {redemption.processed && (
                            <Alert severity="success" sx={{ mt: 3 }}>
                                Current Points: <strong>{user?.points || 0}</strong>
                            </Alert>
                        )}

                        <Button
                            variant="outlined"
                            fullWidth
                            onClick={() => {
                                setRedemption(null);
                                // Refresh user points
                                fetchUserInfo();
                            }}
                            sx={{ mt: 2 }}
                        >
                            {redemption.processed ? 'Create New Redemption Request' : 'Cancel Redemption'}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Instructions */}
            <Card sx={{ mt: 2 }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        Instructions
                    </Typography>
                    <Typography variant="body2" component="div">
                        <ol>
                            <li>Enter the points amount you want to redeem</li>
                            <li>Click "Create Redemption Request"</li>
                            <li>System will generate a redemption QR code</li>
                            <li>Go to the cashier and show the QR code</li>
                            <li>Cashier scans or enters transaction ID to process redemption</li>
                            <li>Points deducted, receive corresponding discount</li>
                        </ol>
                    </Typography>
                </CardContent>
            </Card>
        </Box>
    );
}

