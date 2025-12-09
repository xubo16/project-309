import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Chip,
  Divider,
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { promotionsAPI } from '../../api/promotions';
import { format } from 'date-fns';

export default function PromotionDetail() {
  const { promotionId } = useParams();
  const navigate = useNavigate();
  const [promotion, setPromotion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPromotion();
  }, [promotionId]);

  const fetchPromotion = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await promotionsAPI.getPromotionDetail(promotionId);
      setPromotion(res.data);
    } catch (err) {
      console.error('Failed to fetch promotion:', err);
      setError(err.response?.data?.error || 'Failed to load promotion details');
    } finally {
      setLoading(false);
    }
  };

  const getPromotionStatus = () => {
    if (!promotion) return { label: 'Unknown', color: 'default' };
    const now = new Date();
    const start = new Date(promotion.startTime);
    const end = new Date(promotion.endTime);
    
    if (start > now) {
      return { label: 'Not Started', color: 'info' };
    } else if (end <= now) {
      return { label: 'Ended', color: 'default' };
    } else {
      return { label: 'Ongoing', color: 'success' };
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !promotion) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error || 'Promotion not found'}</Alert>
        <Button onClick={() => navigate('/promotions')} sx={{ mt: 2 }}>
          Back to Promotions List
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {promotion.name}
      </Typography>

      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Box>
              <Chip
                label={promotion.type === 'automatic' ? 'Automatic' : 'One-time'}
                color={promotion.type === 'automatic' ? 'primary' : 'secondary'}
                sx={{ mr: 1 }}
              />
              {(() => {
                const status = getPromotionStatus();
                return <Chip label={status.label} color={status.color} />;
              })()}
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Promotion Details
          </Typography>

          {promotion.description && (
            <Typography variant="body1" paragraph>
              {promotion.description}
            </Typography>
          )}

          <Box sx={{ mt: 2 }}>
            {promotion.minSpending && (
              <Typography variant="body1" paragraph>
                <strong>Min Spending:</strong> ${promotion.minSpending}
              </Typography>
            )}

            {promotion.rate && (
              <Typography variant="body1" paragraph>
                <strong>Extra Rate:</strong> {(promotion.rate * 100).toFixed(2)}%
              </Typography>
            )}

            {promotion.points && (
              <Typography variant="body1" paragraph>
                <strong>Extra Points:</strong> {promotion.points} points
              </Typography>
            )}

            <Typography variant="body1" paragraph>
              <strong>Start Time:</strong>{' '}
              {format(new Date(promotion.startTime), 'yyyy-MM-dd HH:mm')}
            </Typography>

            <Typography variant="body1" paragraph>
              <strong>End Time:</strong>{' '}
              {format(new Date(promotion.endTime), 'yyyy-MM-dd HH:mm')}
            </Typography>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Button variant="outlined" onClick={() => navigate('/promotions')}>
            Back to Promotions List
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}

