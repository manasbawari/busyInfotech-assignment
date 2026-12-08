import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';

export default function AlertsPage() {
  const { user, refreshAlerts } = useAuth();
  const isApprover = user?.role === 'approver';
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const loadAlerts = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(API_ROUTES.dashboard.alerts, { signal: controller.signal });
      setAlerts(res.alerts || []);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
    return () => abortRef.current?.abort();
  }, [loadAlerts]);

  const handleDismiss = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await apiRequest(API_ROUTES.dashboard.dismissAlert(id), { method: 'POST' });
      await Promise.all([loadAlerts(), refreshAlerts()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <Box className="page-shell">
      <Box sx={{ mb: '1rem' }}>
        <Typography variant="h1">Overdue Receipt Alerts</Typography>
        <Typography variant="body2" color="text.secondary">
          {isApprover
            ? 'Ordered requisitions past their needed-by date with unreceived items. Dismissing hides an alert for your account unless its needed-by date is changed and passes again.'
            : 'Your ordered requisitions that are past their needed-by date and still awaiting full delivery.'}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: '1rem' }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: '3rem' }}>
          <CircularProgress />
        </Box>
      ) : alerts.length === 0 ? (
        <Paper sx={{ p: '2rem', textAlign: 'center' }}>
          <Icon name="fi-rr-check-circle" size="1.75rem" sx={{ color: '#5F6B4E', mb: '0.5rem' }} />
          <Typography variant="h3">No active overdue alerts</Typography>
        </Paper>
      ) : (
        <Stack spacing="0.75rem">
          {alerts.map((alert) => (
            <Card key={alert.id} sx={{ borderLeft: '4px solid #DC2626' }}>
              <CardContent
                sx={{
                  p: '1rem !important',
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { sm: 'center' },
                  gap: '0.75rem',
                }}
              >
                <Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <Typography
                      component={RouterLink}
                      to={`/requisitions/${alert.id}`}
                      sx={{ fontWeight: 700, color: '#1F2326', textDecoration: 'none', fontSize: '1rem' }}
                    >
                      {alert.title}
                    </Typography>
                    <StatusBadge label="Overdue" />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: '0.2rem' }}>
                    {alert.vendor_name} · {alert.department_name}
                    {alert.owner_name ? ` · Owner: ${alert.owner_name}` : ''}
                  </Typography>
                  <Typography variant="caption" className="tabular-nums" sx={{ color: '#DC2626', fontWeight: 700 }}>
                    Needed by: {alert.needed_by_date} · Value: {formatCurrency(alert.total_amount)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                  <Button
                    component={RouterLink}
                    to={`/requisitions/${alert.id}`}
                    variant="outlined"
                    size="small"
                  >
                    Inspect Order
                  </Button>
                  {isApprover && alert.can_dismiss && (
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      disabled={busyId === alert.id}
                      onClick={() => handleDismiss(alert.id)}
                      startIcon={<Icon name="fi-rr-eye-crossed" size="0.85rem" />}
                    >
                      Dismiss
                    </Button>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
