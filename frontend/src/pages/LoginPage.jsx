import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/common/Icon.jsx';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'requester',
    approval_limit: '500.00',
  });

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(loginForm);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = {
        name: regForm.name,
        email: regForm.email,
        password: regForm.password,
        role: regForm.role,
        ...(regForm.role === 'approver' ? { approval_limit: regForm.approval_limit } : {}),
      };
      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: '1rem',
        backgroundColor: '#FAF8F4',
      }}
    >
      <Paper sx={{ width: '100%', maxWidth: '26.25rem', overflow: 'hidden', backgroundColor: '#EFE8DD', borderRadius: '1rem' }}>
        <Box sx={{ p: '1.25rem 1.5rem', backgroundColor: '#1F2326', color: '#EFE8DD', borderBottom: '2px solid #B08D57' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Icon name="fi-rr-shopping-bag" size="1.25rem" sx={{ color: '#B08D57' }} />
            <Typography variant="h2" sx={{ color: '#EFE8DD' }}>
              ProcureFlow
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: '#D5CBBD', display: 'block', mt: '0.25rem' }}>
            Procurement & Purchase Requisitions System
          </Typography>
        </Box>

        <Tabs
          value={tab}
          onChange={(_e, v) => {
            setTab(v);
            setError('');
          }}
          variant="fullWidth"
          sx={{ borderBottom: '1px solid #D5CBBD', backgroundColor: '#FFFFFF' }}
        >
          <Tab value="login" label="Sign In" sx={{ fontWeight: 600 }} />
          <Tab value="register" label="Create Account" sx={{ fontWeight: 600 }} />
        </Tabs>

        <Box sx={{ p: '1.5rem' }}>
          {error && (
            <Alert severity="error" sx={{ mb: '1rem' }}>
              {error}
            </Alert>
          )}

          {busy && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                p: '0.75rem 0.875rem',
                mb: '1rem',
                backgroundColor: '#FAF8F4',
                border: '1px solid rgba(176, 141, 87, 0.45)',
                borderRadius: '0.375rem',
              }}
            >
              <CircularProgress size={20} sx={{ flexShrink: 0, color: '#1F2326' }} />
              <Typography variant="caption" sx={{ color: '#1F2326', fontWeight: 500, lineHeight: 1.4 }}>
                The server may be on sleep due to inactivity on the free tier. Please wait or try
                again in 5 minutes.
              </Typography>
            </Box>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLogin}>
              <Stack spacing="0.875rem">
                <TextField
                  label="Email Address"
                  type="email"
                  size="small"
                  required
                  fullWidth
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                />
                <TextField
                  label="Password"
                  type="password"
                  size="small"
                  required
                  fullWidth
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={busy}
                  startIcon={
                    busy ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <Icon name="fi-rr-sign-in-alt" size="0.95rem" />
                    )
                  }
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </Button>
              </Stack>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <Stack spacing="0.875rem">
                <TextField
                  label="Full Name"
                  size="small"
                  required
                  fullWidth
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                />
                <TextField
                  label="Email Address"
                  type="email"
                  size="small"
                  required
                  fullWidth
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                />
                <TextField
                  label="Password (min 6 chars)"
                  type="password"
                  size="small"
                  required
                  inputProps={{ minLength: 6 }}
                  fullWidth
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                />
                <TextField
                  select
                  label="Role"
                  size="small"
                  fullWidth
                  value={regForm.role}
                  onChange={(e) => setRegForm({ ...regForm, role: e.target.value })}
                >
                  <MenuItem value="requester">Requester (create & submit orders)</MenuItem>
                  <MenuItem value="approver">Approver (review, order & receive)</MenuItem>
                </TextField>
                {regForm.role === 'approver' && (
                  <TextField
                    label="Approval Limit (₹)"
                    type="number"
                    size="small"
                    required
                    inputProps={{ min: 0, step: '0.01' }}
                    fullWidth
                    value={regForm.approval_limit}
                    onChange={(e) => setRegForm({ ...regForm, approval_limit: e.target.value })}
                  />
                )}
                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  fullWidth
                  disabled={busy}
                  startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}
                >
                  {busy ? 'Creating Account...' : 'Register & Sign In'}
                </Button>
              </Stack>
            </form>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
