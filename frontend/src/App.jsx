import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Box, CircularProgress, CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme/muiTheme.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/common/Navbar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import RequisitionsPage from './pages/RequisitionsPage.jsx';
import RequisitionDetailPage from './pages/RequisitionDetailPage.jsx';
import ApprovalsQueuePage from './pages/ApprovalsQueuePage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import CatalogBudgetsPage from './pages/CatalogBudgetsPage.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: '4rem' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireApprover({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'approver') return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#FAF8F4' }}>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/requisitions"
          element={
            <RequireAuth>
              <RequisitionsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/requisitions/new"
          element={
            <RequireAuth>
              <RequisitionDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/requisitions/:id"
          element={
            <RequireAuth>
              <RequisitionDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/approvals"
          element={
            <RequireAuth>
              <RequireApprover>
                <ApprovalsQueuePage />
              </RequireApprover>
            </RequireAuth>
          }
        />
        <Route
          path="/alerts"
          element={
            <RequireAuth>
              <AlertsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/catalog"
          element={
            <RequireAuth>
              <CatalogBudgetsPage />
            </RequireAuth>
          }
        />
        <Route
          path="*"
          element={<Navigate to={user ? '/dashboard' : '/login'} replace />}
        />
      </Routes>
    </Box>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
