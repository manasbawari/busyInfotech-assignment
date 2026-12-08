import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import Icon from './Icon.jsx';

export default function Navbar() {
  const { user, alertCount, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;

  const isApprover = user.role === 'approver';

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: 'fi-rr-chart-pie-alt' },
    ...(isApprover
      ? [{ label: 'Approvals', to: '/approvals', icon: 'fi-rr-check-double' }]
      : []),
    {
      label: isApprover ? 'All Requisitions' : 'My Requisitions',
      to: '/requisitions',
      icon: 'fi-rr-document',
    },
    { label: 'Alerts', to: '/alerts', icon: 'fi-rr-bell', badge: alertCount },
    { label: 'Catalog & Budgets', to: '/catalog', icon: 'fi-rr-box' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const roleChipLabel = isApprover
    ? `Approver · Limit ${formatCurrency(user.approval_limit)}`
    : 'Requester';

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: '#1F2326', // Ink
          color: '#EFE8DD',           // Limestone
          borderBottom: '2px solid #B08D57', // Brass accent line
          borderRadius: 0,
        }}
      >
        <Toolbar
          sx={{
            maxWidth: '77.5rem',
            width: '100%',
            mx: 'auto',
            px: { xs: '0.75rem', md: '1.5rem' },
            minHeight: '3.75rem',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          {/* Cluster 1: Brand + Mobile Menu Trigger */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isMobile && (
              <IconButton
                color="inherit"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                sx={{ minHeight: '2.75rem', minWidth: '2.75rem' }}
              >
                <Icon name="fi-rr-menu-burger" size="1.15rem" />
              </IconButton>
            )}
            <Box
              component={RouterLink}
              to="/dashboard"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                textDecoration: 'none',
                color: '#EFE8DD',
              }}
            >
              <Icon name="fi-rr-shopping-bag" size="1.25rem" sx={{ color: '#B08D57' }} />
              <Typography sx={{ fontWeight: 700, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
                ProcureFlow
              </Typography>
            </Box>
          </Box>

          {/* Cluster 2: Desktop Workspace Links */}
          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {navItems.map((item) => {
                const active = isActive(item.to);
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    startIcon={
                      item.badge > 0 ? (
                        <Badge
                          badgeContent={item.badge}
                          color="error"
                          sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', height: '1.1rem', minWidth: '1.1rem' } }}
                        >
                          <Icon name={item.icon} size="0.95rem" />
                        </Badge>
                      ) : (
                        <Icon name={item.icon} size="0.95rem" />
                      )
                    }
                    sx={{
                      color: active ? '#1F2326' : '#EFE8DD',
                      backgroundColor: active ? '#EFE8DD' : 'transparent',
                      fontWeight: active ? 700 : 500,
                      px: '0.75rem',
                      minHeight: '2.25rem',
                      '&:hover': {
                        backgroundColor: active ? '#E2D8C8' : 'rgba(239, 232, 221, 0.14)',
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>
          )}

          {/* Cluster 3: Identity Pill & Logout */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isMobile && alertCount > 0 && (
              <IconButton
                component={RouterLink}
                to="/alerts"
                color="inherit"
                aria-label="Overdue alerts"
                sx={{ minHeight: '2.75rem', minWidth: '2.75rem' }}
              >
                <Badge badgeContent={alertCount} color="error">
                  <Icon name="fi-rr-bell" size="1.1rem" />
                </Badge>
              </IconButton>
            )}
            {!isMobile && (
              <Typography variant="caption" sx={{ color: '#EFE8DD', fontWeight: 500 }}>
                {user.name}
              </Typography>
            )}
            <Chip
              size="small"
              label={roleChipLabel}
              sx={{
                backgroundColor: isApprover ? '#5F6B4E' : '#B08D57',
                color: isApprover ? '#FAF8F4' : '#1F2326',
                fontWeight: 700,
                fontSize: '0.72rem',
                maxWidth: { xs: '10.5rem', sm: 'none' },
              }}
            />
            {!isMobile && (
              <IconButton
                onClick={handleLogout}
                title="Sign out"
                sx={{
                  color: '#FCA5A5',
                  '&:hover': { backgroundColor: 'rgba(220, 38, 38, 0.2)', color: '#FFFFFF' },
                }}
              >
                <Icon name="fi-rr-sign-out-alt" size="1rem" />
              </IconButton>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: '17.5rem',
            backgroundColor: '#FAF8F4',
            borderRadius: 0,
            borderRight: '1px solid #D5CBBD',
          },
        }}
      >
        <Box sx={{ p: '1rem', backgroundColor: '#1F2326', color: '#EFE8DD' }}>
          <Typography sx={{ fontWeight: 700, fontSize: '1.05rem' }}>{user.name}</Typography>
          <Typography variant="caption" sx={{ color: '#B08D57', display: 'block', mt: '0.2rem', fontWeight: 600 }}>
            {roleChipLabel}
          </Typography>
        </Box>
        <List sx={{ p: '0.5rem' }}>
          {navItems.map((item) => {
            const active = isActive(item.to);
            return (
              <ListItemButton
                key={item.to}
                component={RouterLink}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                sx={{
                  borderRadius: '0.375rem',
                  mb: '0.25rem',
                  minHeight: '2.75rem',
                  backgroundColor: active ? '#EFE8DD' : 'transparent',
                  border: active ? '1px solid #B08D57' : '1px solid transparent',
                }}
              >
                <ListItemIcon sx={{ minWidth: '2.25rem', color: '#1F2326' }}>
                  {item.badge > 0 ? (
                    <Badge badgeContent={item.badge} color="error">
                      <Icon name={item.icon} size="1.05rem" />
                    </Badge>
                  ) : (
                    <Icon name={item.icon} size="1.05rem" />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontWeight: active ? 700 : 500, fontSize: '0.9rem' }}
                />
              </ListItemButton>
            );
          })}
          <ListItemButton
            onClick={() => {
              setDrawerOpen(false);
              handleLogout();
            }}
            sx={{ borderRadius: '0.375rem', mt: '0.75rem', minHeight: '2.75rem', color: '#DC2626' }}
          >
            <ListItemIcon sx={{ minWidth: '2.25rem', color: '#DC2626' }}>
              <Icon name="fi-rr-sign-out-alt" size="1.05rem" />
            </ListItemIcon>
            <ListItemText primary="Sign Out" primaryTypographyProps={{ fontWeight: 700 }} />
          </ListItemButton>
        </List>
      </Drawer>
    </>
  );
}
