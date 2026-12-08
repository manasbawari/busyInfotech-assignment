import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  FormControlLabel,
  MenuItem,
  Pagination,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';

const STATUS_CHIPS = ['', 'Draft', 'Rejected', 'Submitted', 'Approved', 'Ordered', 'Received'];

export default function RequisitionsPage() {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [searchParams, setSearchParams] = useSearchParams();

  const isApprover = user?.role === 'approver';
  const [showFilters, setShowFilters] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || '');
  const [ownerId, setOwnerId] = useState(searchParams.get('ownerId') || '');
  const [overdue, setOverdue] = useState(searchParams.get('overdue') === 'true');
  const [archived, setArchived] = useState(searchParams.get('archived') || 'false');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'created_at');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [departments, setDepartments] = useState([]);
  const [owners, setOwners] = useState([]);
  const [data, setData] = useState({ items: [], totalCount: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debounceRef = useRef(null);
  const listAbortRef = useRef(null);

  // Debounce text search input via useRef timer
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  // Mount-only lookup fetches with AbortController
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/catalog/departments', { signal: controller.signal })
      .then((res) => setDepartments(res.departments || []))
      .catch(() => {});
    if (isApprover) {
      apiRequest('/auth/owners', { signal: controller.signal })
        .then((res) => setOwners(res.owners || []))
        .catch(() => {});
    }
    return () => controller.abort();
  }, [isApprover]);

  const fetchList = useCallback(async () => {
    if (listAbortRef.current) listAbortRef.current.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (debouncedQ) params.set('q', debouncedQ);
      if (status) params.set('status', status);
      if (departmentId) params.set('departmentId', departmentId);
      if (isApprover && ownerId) params.set('ownerId', ownerId);
      if (overdue) params.set('overdue', 'true');
      if (archived !== 'false') params.set('archived', archived);
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);
      params.set('page', String(page));
      params.set('limit', '15');

      const res = await apiRequest(`/requisitions?${params.toString()}`, {
        signal: controller.signal,
      });
      setData(res);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [debouncedQ, status, departmentId, ownerId, isApprover, overdue, archived, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchList();
    return () => listAbortRef.current?.abort();
  }, [fetchList]);

  const handleToggleArchive = async (item) => {
    setError('');
    try {
      await apiRequest(`/requisitions/${item.id}/${item.is_archived ? 'restore' : 'archive'}`, {
        method: 'POST',
      });
      fetchList();
    } catch (err) {
      setError(err.message);
    }
  };

  const buildExportUrl = (format) => {
    const params = new URLSearchParams();
    params.set('scope', 'filtered');
    if (debouncedQ) params.set('q', debouncedQ);
    if (status) params.set('status', status);
    if (departmentId) params.set('departmentId', departmentId);
    if (!isApprover && user?.id) {
      params.set('ownerId', user.id);
    } else if (isApprover && ownerId) {
      params.set('ownerId', ownerId);
    }
    if (overdue) params.set('overdue', 'true');
    if (archived !== 'false') params.set('archived', archived);
    params.set('sortBy', sortBy);
    params.set('sortOrder', sortOrder);
    if (format === 'xlsx') params.set('format', 'xlsx');
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    return `${apiBase}/requisitions/export/open-commitments?${params.toString()}`;
  };

  const handleReset = () => {
    setSearchInput('');
    setDebouncedQ('');
    setStatus('');
    setDepartmentId('');
    setOwnerId('');
    setOverdue(false);
    setArchived('false');
    setSortBy('created_at');
    setSortOrder('desc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <Box className="page-shell">
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          mb: '1rem',
        }}
      >
        <Box>
          <Typography variant="h1">{isApprover ? 'All Requisitions' : 'My Requisitions'}</Typography>
          <Typography variant="body2" color="text.secondary" className="tabular-nums">
            {data.totalCount} total matching requisition{data.totalCount === 1 ? '' : 's'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', width: { xs: '100%', sm: 'auto' } }}>
          {!isApprover && (
            <Button
              component={RouterLink}
              to="/requisitions/new"
              variant="contained"
              color="secondary"
              fullWidth={isMobile}
              startIcon={<Icon name="fi-rr-plus" size="0.9rem" />}
            >
              New Requisition
            </Button>
          )}
          <Button
            component="a"
            href={buildExportUrl('csv')}
            download="requisitions-export.csv"
            variant="outlined"
            fullWidth={isMobile}
            startIcon={<Icon name="fi-rr-download" size="0.9rem" />}
          >
            Export CSV
          </Button>
          <Button
            component="a"
            href={buildExportUrl('xlsx')}
            download="requisitions-export.xlsx"
            variant="contained"
            fullWidth={isMobile}
            startIcon={<Icon name="fi-rr-file-spreadsheet" size="0.9rem" />}
          >
            Export Excel (.xlsx)
          </Button>
        </Box>
      </Box>

      <Paper sx={{ p: '1rem', mb: '1rem' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search by title or vendor..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            sx={{ flex: '1 1 15rem' }}
          />
          <Button
            variant="outlined"
            size="small"
            onClick={() => setShowFilters((s) => !s)}
            startIcon={<Icon name="fi-rr-filter" size="0.85rem" />}
          >
            {showFilters ? 'Hide Filters' : 'More Filters'}
          </Button>
          <Button variant="text" size="small" onClick={handleReset}>
            Reset
          </Button>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', mt: '0.75rem' }}>
          {STATUS_CHIPS.map((s) => {
            const active = status === s;
            return (
              <Chip
                key={s || 'all'}
                label={s || 'All Statuses'}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                sx={{
                  backgroundColor: active ? '#1F2326' : '#FFFFFF',
                  color: active ? '#EFE8DD' : '#1F2326',
                  border: '1px solid rgba(31, 35, 38, 0.12)',
                  fontWeight: 600,
                  fontSize: '0.78rem',
                }}
              />
            );
          })}
        </Box>

        <Collapse in={showFilters}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' },
              gap: '0.75rem',
              mt: '0.85rem',
              pt: '0.85rem',
              borderTop: '1px solid #D5CBBD',
              alignItems: 'center',
            }}
          >
            <TextField
              select
              size="small"
              label="Department"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">All Departments</MenuItem>
              {departments.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </TextField>

            {isApprover && (
              <TextField
                select
                size="small"
                label="Owner"
                value={ownerId}
                onChange={(e) => {
                  setOwnerId(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">All Requesters</MenuItem>
                {owners.map((o) => (
                  <MenuItem key={o.id} value={o.id}>
                    {o.name}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              select
              size="small"
              label="Archived"
              value={archived}
              onChange={(e) => {
                setArchived(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="false">Active Only</MenuItem>
              <MenuItem value="true">Archived Only</MenuItem>
              <MenuItem value="all">Include Archived</MenuItem>
            </TextField>

            <TextField
              select
              size="small"
              label="Sort By"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [col, ord] = e.target.value.split(':');
                setSortBy(col);
                setSortOrder(ord);
                setPage(1);
              }}
            >
              <MenuItem value="created_at:desc">Newest First</MenuItem>
              <MenuItem value="needed_by_date:asc">Needed-By (Earliest)</MenuItem>
              <MenuItem value="needed_by_date:desc">Needed-By (Latest)</MenuItem>
              <MenuItem value="total:desc">Total (High → Low)</MenuItem>
              <MenuItem value="total:asc">Total (Low → High)</MenuItem>
              <MenuItem value="status:asc">Status (A → Z)</MenuItem>
            </TextField>

            <FormControlLabel
              control={
                <Switch
                  checked={overdue}
                  onChange={(e) => {
                    setOverdue(e.target.checked);
                    setPage(1);
                  }}
                />
              }
              label="Overdue Only"
            />
          </Box>
        </Collapse>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: '1rem' }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: '3rem' }}>
          <CircularProgress />
        </Box>
      ) : data.items.length === 0 ? (
        <Paper sx={{ p: '2rem', textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No requisitions match your current filters.
          </Typography>
        </Paper>
      ) : isMobile ? (
        <Stack spacing="0.75rem">
          {data.items.map((item) => (
            <Card key={item.id}>
              <CardContent sx={{ p: '0.95rem !important' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      component={RouterLink}
                      to={`/requisitions/${item.id}`}
                      sx={{ fontWeight: 700, color: '#1F2326', textDecoration: 'none' }}
                    >
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {item.vendor_name} · {item.department_name}
                    </Typography>
                  </Box>
                  <Typography className="tabular-nums" sx={{ fontWeight: 700, flexShrink: 0 }}>
                    {formatCurrency(item.total_amount)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', my: '0.6rem', alignItems: 'center' }}>
                  <StatusBadge label={item.status} />
                  {item.is_overdue && <StatusBadge label="Overdue" />}
                  {item.is_archived && <StatusBadge label="Archived" />}
                  <Typography
                    variant="caption"
                    className="tabular-nums"
                    sx={{ ml: 'auto', color: item.is_overdue ? '#DC2626' : 'text.secondary', fontWeight: 600 }}
                  >
                    Due {item.needed_by_date}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    component={RouterLink}
                    to={`/requisitions/${item.id}`}
                    variant="contained"
                    size="small"
                    fullWidth
                  >
                    Open
                  </Button>
                  {!isApprover && (
                    <Button
                      variant="outlined"
                      color={item.is_archived ? 'secondary' : 'error'}
                      size="small"
                      fullWidth
                      onClick={() => handleToggleArchive(item)}
                    >
                      {item.is_archived ? 'Restore' : 'Archive'}
                    </Button>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : (
        <TableContainer component={Paper} sx={{ backgroundColor: '#FFFFFF' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Vendor</TableCell>
                <TableCell>Department</TableCell>
                {isApprover && <TableCell>Owner</TableCell>}
                <TableCell>Needed By</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography
                      component={RouterLink}
                      to={`/requisitions/${item.id}`}
                      sx={{ fontWeight: 600, color: '#1F2326', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                    >
                      {item.title}
                    </Typography>
                  </TableCell>
                  <TableCell>{item.vendor_name}</TableCell>
                  <TableCell>{item.department_name}</TableCell>
                  {isApprover && <TableCell>{item.owner_name}</TableCell>}
                  <TableCell
                    className="tabular-nums"
                    sx={{ color: item.is_overdue ? '#DC2626' : 'inherit', fontWeight: item.is_overdue ? 700 : 400 }}
                  >
                    {item.needed_by_date}
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <StatusBadge label={item.status} />
                      {item.is_overdue && <StatusBadge label="Overdue" />}
                      {item.is_archived && <StatusBadge label="Archived" />}
                    </Box>
                  </TableCell>
                  <TableCell align="right" className="tabular-nums" sx={{ fontWeight: 700 }}>
                    {formatCurrency(item.total_amount)}
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <Button
                        component={RouterLink}
                        to={`/requisitions/${item.id}`}
                        size="small"
                        variant="outlined"
                      >
                        View
                      </Button>
                      {!isApprover && (
                        <Button
                          size="small"
                          variant="text"
                          color={item.is_archived ? 'secondary' : 'error'}
                          onClick={() => handleToggleArchive(item)}
                        >
                          {item.is_archived ? 'Restore' : 'Archive'}
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {data.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: '1.25rem' }}>
          <Pagination
            count={data.totalPages}
            page={page}
            onChange={(_e, next) => setPage(next)}
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
}
