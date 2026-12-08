import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, toCents } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';
import BulkApproveBar from '../components/approver/BulkApproveBar.jsx';
import RejectDialog from '../components/approver/RejectDialog.jsx';

export default function ApprovalsQueuePage() {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [tab, setTab] = useState('all');
  const [allItems, setAllItems] = useState([]);
  const [assignedIds, setAssignedIds] = useState(new Set());
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bulkReport, setBulkReport] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const abortRef = useRef(null);

  const loadQueue = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const [allRes, assignedRes] = await Promise.all([
        apiRequest(
          API_ROUTES.requisitions.list('status=Submitted&limit=100&sortBy=needed_by_date&sortOrder=asc'),
          { signal: controller.signal }
        ),
        apiRequest(API_ROUTES.requisitions.list('status=Submitted&assignedToMe=true&limit=100'), {
          signal: controller.signal,
        }),
      ]);
      setAssignedIds(new Set((assignedRes.items || []).map((r) => r.id)));
      setAllItems(allRes.items || []);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
    return () => abortRef.current?.abort();
  }, [loadQueue]);

  // Filter tabs client-side from cached Submitted items without redundant API refetches
  const items = tab === 'assigned' ? allItems.filter((r) => assignedIds.has(r.id)) : allItems;

  const handleTabChange = (_e, v) => {
    setTab(v);
    setSelectedIds([]);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAssignToMe = async (reqId) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.workflow.reqApprovers(reqId), {
        method: 'POST',
        body: { approver_id: user.id },
      });
      await loadQueue();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSingle = async (item) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.workflow.approve(item.id), {
        method: 'POST',
        body: { version: item.version },
      });
      await loadQueue();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const report = await apiRequest(API_ROUTES.workflow.bulkApprove, {
        method: 'POST',
        body: { requisition_ids: selectedIds },
      });
      setBulkReport(report);
      setSelectedIds([]);
      await loadQueue();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReject = async (reason) => {
    if (!rejectTarget) return false;
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.workflow.reject(rejectTarget.id), {
        method: 'POST',
        body: { reason, version: rejectTarget.version },
      });
      setRejectTarget(null);
      await loadQueue();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const limitCents = toCents(user?.approval_limit);

  return (
    <Box className="page-shell">
      <Box sx={{ mb: '1rem' }}>
        <Typography variant="h1">Approvals Queue</Typography>
        <Typography variant="body2" color="text.secondary" className="tabular-nums">
          Your approval limit: <strong>{formatCurrency(user?.approval_limit)}</strong>. Select
          Submitted requests for individual or bulk approval.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: '1rem' }}>
          {error}
        </Alert>
      )}

      <BulkApproveBar
        selectedCount={selectedIds.length}
        busy={busy}
        report={bulkReport}
        onBulkApprove={handleBulkApprove}
        onClearSelection={() => setSelectedIds([])}
        onDismissReport={() => setBulkReport(null)}
      />

      <Paper sx={{ mb: '1rem', overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={handleTabChange}
          sx={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #D5CBBD' }}
        >
          <Tab value="all" label={`All Submitted Queue (${allItems.length})`} sx={{ fontWeight: 600 }} />
          <Tab value="assigned" label={`Assigned to Me (${assignedIds.size})`} sx={{ fontWeight: 600 }} />
        </Tabs>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: '3rem' }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <Paper sx={{ p: '2rem', textAlign: 'center' }}>
          <Typography color="text.secondary">
            {tab === 'assigned'
              ? 'No Submitted requisitions are assigned to you right now.'
              : 'No Submitted requisitions are awaiting approval.'}
          </Typography>
        </Paper>
      ) : isMobile ? (
        <Stack spacing="0.75rem">
          {items.map((item) => {
            const isAssigned = assignedIds.has(item.id);
            const withinLimit = toCents(item.total_amount) <= limitCents;
            const checked = selectedIds.includes(item.id);

            return (
              <Card key={item.id} sx={{ border: checked ? '1.5px solid #1F2326' : '1px solid rgba(31, 35, 38, 0.1)' }}>
                <CardContent sx={{ p: '0.95rem !important' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleSelect(item.id)}
                      sx={{ p: '0.25rem', mt: '-0.15rem' }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <Typography
                          component={RouterLink}
                          to={`/requisitions/${item.id}`}
                          sx={{ fontWeight: 700, color: '#1F2326', textDecoration: 'none' }}
                        >
                          {item.title}
                        </Typography>
                        <Typography className="tabular-nums" sx={{ fontWeight: 700, flexShrink: 0 }}>
                          {formatCurrency(item.total_amount)}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {item.owner_name} · {item.vendor_name} · Due {item.needed_by_date}
                      </Typography>

                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', my: '0.6rem' }}>
                        <Chip
                          size="small"
                          label={withinLimit ? 'Within Limit' : 'Over Limit'}
                          sx={{
                            backgroundColor: withinLimit ? '#5F6B4E' : '#DC2626',
                            color: '#FFFFFF',
                            fontWeight: 600,
                            fontSize: '0.72rem',
                          }}
                        />
                        <Chip
                          size="small"
                          label={isAssigned ? 'Assigned to Me' : 'Unassigned'}
                          sx={{
                            backgroundColor: isAssigned ? '#B08D57' : '#FFFFFF',
                            color: '#1F2326',
                            border: '1px solid rgba(31, 35, 38, 0.12)',
                            fontWeight: 600,
                            fontSize: '0.72rem',
                          }}
                        />
                      </Box>

                      <Box sx={{ display: 'flex', gap: '0.5rem' }}>
                        {!isAssigned ? (
                          <Button
                            variant="outlined"
                            size="small"
                            fullWidth
                            disabled={busy}
                            onClick={() => handleAssignToMe(item.id)}
                          >
                            Assign to Me
                          </Button>
                        ) : (
                          <Button
                            variant="contained"
                            color="secondary"
                            size="small"
                            fullWidth
                            disabled={busy || !withinLimit}
                            onClick={() => handleApproveSingle(item)}
                          >
                            Approve
                          </Button>
                        )}
                        <Button
                          variant="contained"
                          color="error"
                          size="small"
                          fullWidth
                          disabled={busy}
                          onClick={() => setRejectTarget(item)}
                        >
                          Reject
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      ) : (
        <TableContainer component={Paper} sx={{ backgroundColor: '#FFFFFF' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={items.length > 0 && selectedIds.length === items.length}
                    indeterminate={selectedIds.length > 0 && selectedIds.length < items.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? items.map((i) => i.id) : [])
                    }
                  />
                </TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Requester</TableCell>
                <TableCell>Vendor / Dept</TableCell>
                <TableCell>Needed By</TableCell>
                <TableCell>Triage</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => {
                const isAssigned = assignedIds.has(item.id);
                const withinLimit = toCents(item.total_amount) <= limitCents;
                return (
                  <TableRow key={item.id} hover>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleSelect(item.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={`/requisitions/${item.id}`}
                        sx={{ fontWeight: 700, color: '#1F2326', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                      >
                        {item.title}
                      </Typography>
                    </TableCell>
                    <TableCell>{item.owner_name}</TableCell>
                    <TableCell>
                      {item.vendor_name} · {item.department_name}
                    </TableCell>
                    <TableCell className="tabular-nums">{item.needed_by_date}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <Chip
                          size="small"
                          label={withinLimit ? 'Within Limit' : 'Over Limit'}
                          sx={{
                            backgroundColor: withinLimit ? '#5F6B4E' : '#DC2626',
                            color: '#FFFFFF',
                            fontWeight: 600,
                            fontSize: '0.72rem',
                          }}
                        />
                        <Chip
                          size="small"
                          label={isAssigned ? 'Assigned' : 'Unassigned'}
                          sx={{
                            backgroundColor: isAssigned ? '#B08D57' : '#EFE8DD',
                            color: '#1F2326',
                            fontWeight: 600,
                            fontSize: '0.72rem',
                          }}
                        />
                      </Box>
                    </TableCell>
                    <TableCell align="right" className="tabular-nums" sx={{ fontWeight: 700 }}>
                      {formatCurrency(item.total_amount)}
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'inline-flex', gap: '0.35rem' }}>
                        {!isAssigned ? (
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={busy}
                            onClick={() => handleAssignToMe(item.id)}
                          >
                            Assign Me
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="contained"
                            color="secondary"
                            disabled={busy || !withinLimit}
                            onClick={() => handleApproveSingle(item)}
                            startIcon={<Icon name="fi-rr-check" size="0.8rem" />}
                          >
                            Approve
                          </Button>
                        )}
                        <Button
                          size="small"
                          color="error"
                          variant="contained"
                          disabled={busy}
                          onClick={() => setRejectTarget(item)}
                        >
                          Reject
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <RejectDialog
        open={Boolean(rejectTarget)}
        title={rejectTarget?.title}
        busy={busy}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
      />
    </Box>
  );
}
