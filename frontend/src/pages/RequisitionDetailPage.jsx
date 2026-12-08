import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, multiplyLineCents, toCents } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import LineItemsEditor from '../components/common/LineItemsEditor.jsx';
import TimelinePanel from '../components/common/TimelinePanel.jsx';
import RequesterActionsBar from '../components/requester/RequesterActionsBar.jsx';
import EligibleApproversPanel from '../components/approver/EligibleApproversPanel.jsx';
import ApproverActionsBar from '../components/approver/ApproverActionsBar.jsx';
import RejectDialog from '../components/approver/RejectDialog.jsx';
import ExtendDateDialog from '../components/approver/ExtendDateDialog.jsx';
import ReceiptModal from '../components/approver/ReceiptModal.jsx';

export default function RequisitionDetailPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { user, refreshAlerts } = useAuth();
  const isApprover = user?.role === 'approver';

  const [reqData, setReqData] = useState(null);
  const [form, setForm] = useState({
    title: '',
    department_id: '',
    vendor_id: '',
    vendor_name: '',
    needed_by_date: '',
  });
  const [customVendor, setCustomVendor] = useState(false);
  const [draftLines, setDraftLines] = useState([]);

  const [departments, setDepartments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [catalogItems, setCatalogItems] = useState([]);
  const [allApprovers, setAllApprovers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  // Cache static dropdown lookups across line edits / status transitions
  const lookupsLoadedRef = useRef(false);
  const detailAbortRef = useRef(null);

  useEffect(() => {
    if (lookupsLoadedRef.current) return;
    const controller = new AbortController();
    async function loadLookups() {
      try {
        const reqs = [
          apiRequest(API_ROUTES.catalog.departments, { signal: controller.signal }),
          apiRequest(API_ROUTES.catalog.vendors({ activeOnly: true }), { signal: controller.signal }),
          apiRequest(API_ROUTES.catalog.items({ activeOnly: true }), { signal: controller.signal }),
        ];
        if (isApprover) reqs.push(apiRequest(API_ROUTES.workflow.approvers, { signal: controller.signal }));
        const results = await Promise.all(reqs);
        setDepartments(results[0].departments || []);
        setVendors(results[1].vendors || []);
        setCatalogItems(results[2].items || []);
        if (isApprover && results[3]) setAllApprovers(results[3].approvers || []);
        lookupsLoadedRef.current = true;
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      }
    }
    loadLookups();
    return () => controller.abort();
  }, [isApprover]);

  const loadRequisition = useCallback(async () => {
    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;

    if (isNew) {
      setReqData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    setConflict(false);
    try {
      const res = await apiRequest(API_ROUTES.requisitions.byId(id), { signal: controller.signal });
      const loaded = res.requisition;
      setReqData(loaded);
      setForm({
        title: loaded.title,
        department_id: loaded.department_id,
        vendor_id: loaded.vendor_id || '',
        vendor_name: loaded.vendor_name || '',
        needed_by_date: loaded.needed_by_date,
      });
      setCustomVendor(!loaded.vendor_id);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    loadRequisition();
    return () => detailAbortRef.current?.abort();
  }, [loadRequisition]);

  const handleApiError = (err) => {
    if (err.status === 409) setConflict(true);
    setError(err.message);
  };

  const draftTotalDisplay = draftLines.reduce(
    (sum, l) => sum + toCents(multiplyLineCents(l.ordered_qty, l.unit_price)),
    0
  );
  const displayTotal = isNew ? (draftTotalDisplay / 100).toFixed(2) : reqData?.total_amount || '0.00';

  const isOwner = isNew || (reqData && reqData.owner_id === user?.id);
  const canEdit =
    user?.role === 'requester' &&
    isOwner &&
    (isNew || reqData?.status === 'Draft' || reqData?.status === 'Rejected') &&
    !reqData?.is_archived;

  const isAssignedToMe = Boolean(reqData?.eligibleApprovers?.some((a) => a.id === user?.id));
  const withinMyLimit = isApprover && toCents(displayTotal) <= toCents(user?.approval_limit);

  const handleSave = async () => {
    setBusy(true);
    setError('');
    try {
      const vendorPayload = customVendor
        ? { vendor_id: null, vendor_name: form.vendor_name }
        : { vendor_id: form.vendor_id };

      if (isNew) {
        const res = await apiRequest(API_ROUTES.requisitions.create, {
          method: 'POST',
          body: {
            title: form.title,
            department_id: form.department_id,
            needed_by_date: form.needed_by_date,
            ...vendorPayload,
            lines: draftLines.map((l) => ({
              catalog_item_id: l.catalog_item_id || undefined,
              description: l.description,
              ordered_qty: l.ordered_qty,
              unit_price: l.unit_price,
            })),
          },
        });
        navigate(`/requisitions/${res.requisition.id}`, { replace: true });
      } else {
        await apiRequest(API_ROUTES.requisitions.byId(id), {
          method: 'PATCH',
          body: {
            title: form.title,
            department_id: form.department_id,
            needed_by_date: form.needed_by_date,
            ...vendorPayload,
            version: reqData.version,
          },
        });
        await loadRequisition();
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddLine = async (payload) => {
    setError('');
    if (isNew) {
      setDraftLines((prev) => [
        ...prev,
        { id: `tmp-${Date.now()}-${Math.random()}`, ...payload, received_qty: 0 },
      ]);
      return true;
    }
    setBusy(true);
    try {
      await apiRequest(API_ROUTES.requisitions.lines(id), { method: 'POST', body: payload });
      await loadRequisition();
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLine = async (lineId, payload) => {
    setError('');
    if (isNew) {
      setDraftLines((prev) => prev.map((l) => (l.id === lineId ? { ...l, ...payload } : l)));
      return true;
    }
    setBusy(true);
    try {
      await apiRequest(API_ROUTES.requisitions.lineById(id, lineId), { method: 'PATCH', body: payload });
      await loadRequisition();
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLine = async (lineId) => {
    setError('');
    if (isNew) {
      setDraftLines((prev) => prev.filter((l) => l.id !== lineId));
      return;
    }
    setBusy(true);
    try {
      await apiRequest(API_ROUTES.requisitions.lineById(id, lineId), { method: 'DELETE' });
      await loadRequisition();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const runWorkflowAction = async (path, method = 'POST', extraBody = {}) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(path, {
        method,
        body: { version: reqData.version, ...extraBody },
      });
      await Promise.all([loadRequisition(), refreshAlerts()]);
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleToggleArchive = async () => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(
        API_ROUTES.requisitions.toggleArchive(id, reqData.is_archived),
        { method: 'POST' }
      );
      await loadRequisition();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddApprover = async (approverId) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.workflow.reqApprovers(id), {
        method: 'POST',
        body: { approver_id: approverId },
      });
      await loadRequisition();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveApprover = async (approverId) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.workflow.reqApproverById(id, approverId), { method: 'DELETE' });
      await loadRequisition();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (body) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(API_ROUTES.requisitions.comments(id), { method: 'POST', body: { body } });
      await loadRequisition();
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading && !reqData && !isNew) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: '4rem' }}>
        <CircularProgress />
      </Box>
    );
  }

  const latestRejection =
    reqData?.status === 'Rejected'
      ? [...(reqData.timeline || [])]
          .reverse()
          .find((e) => e.kind === 'status_change' && e.new_status === 'Rejected')
      : null;

  return (
    <Box className="page-shell">
      <Button
        component={RouterLink}
        to="/requisitions"
        variant="text"
        size="small"
        startIcon={<Icon name="fi-rr-arrow-left" size="0.85rem" />}
        sx={{ mb: '0.75rem' }}
      >
        Back to Requisitions
      </Button>

      {error && (
        <Alert
          severity={conflict ? 'warning' : 'error'}
          action={
            conflict && (
              <Button color="inherit" size="small" onClick={loadRequisition}>
                Reload Latest
              </Button>
            )
          }
          sx={{ mb: '1rem' }}
        >
          {error}
        </Alert>
      )}

      {latestRejection?.reason && (
        <Alert severity="error" sx={{ mb: '1rem', border: '1px solid #DC2626' }}>
          <Typography sx={{ fontWeight: 700 }}>
            Rejected by {latestRejection.actor_name}
          </Typography>
          <Typography variant="body2">{latestRejection.reason}</Typography>
        </Alert>
      )}

      <Paper sx={{ p: '1.25rem', mb: '1.25rem' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { md: 'center' },
            gap: '1rem',
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', mb: '0.25rem' }}>
              <Typography variant="h1">
                {isNew ? 'New Purchase Requisition' : reqData?.title}
              </Typography>
              <StatusBadge label={isNew ? 'Draft' : reqData?.status} />
              {reqData?.is_overdue && <StatusBadge label="Overdue" />}
              {reqData?.is_archived && <StatusBadge label="Archived" />}
            </Box>
            {!isNew && reqData && (
              <Typography variant="caption" color="text.secondary" className="tabular-nums">
                Owner: {reqData.owner_name} · Needed By: {reqData.needed_by_date} · Version #{reqData.version}
              </Typography>
            )}
          </Box>

          <Box sx={{ textAlign: { xs: 'left', md: 'right' } }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Server Total
            </Typography>
            <Typography className="tabular-nums" sx={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {formatCurrency(displayTotal)}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: '1rem' }}>
          {user?.role === 'requester' && isOwner && (
            <RequesterActionsBar
              isNew={isNew}
              status={reqData?.status}
              isArchived={reqData?.is_archived}
              canSubmit={(reqData?.lines?.length || 0) > 0}
              busy={busy}
              onSave={handleSave}
              onSubmit={() => runWorkflowAction(API_ROUTES.workflow.submit(id))}
              onToggleArchive={handleToggleArchive}
            />
          )}
          {isApprover && !isNew && (
            <ApproverActionsBar
              status={reqData?.status}
              isArchived={reqData?.is_archived}
              isAssigned={isAssignedToMe}
              withinLimit={withinMyLimit}
              busy={busy}
              onApprove={() => runWorkflowAction(API_ROUTES.workflow.approve(id))}
              onOpenReject={() => setRejectOpen(true)}
              onMarkOrdered={() => runWorkflowAction(API_ROUTES.workflow.order(id))}
              onOpenExtendDate={() => setExtendOpen(true)}
              onOpenReceipt={() => setReceiptOpen(true)}
            />
          )}
        </Box>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        <Stack spacing="1.25rem">
          <Paper sx={{ p: '1.25rem' }}>
            <Typography variant="h2" sx={{ mb: '0.875rem' }}>
              Requisition Details
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: '0.875rem',
              }}
            >
              <TextField
                label="Title"
                size="small"
                required
                disabled={!canEdit}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <TextField
                select
                label="Department"
                size="small"
                required
                disabled={!canEdit}
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              >
                {departments.map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {d.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                type="date"
                label="Needed-By Date"
                size="small"
                required
                disabled={!canEdit}
                InputLabelProps={{ shrink: true }}
                value={form.needed_by_date}
                onChange={(e) => setForm({ ...form, needed_by_date: e.target.value })}
              />

              <Box>
                {customVendor ? (
                  <TextField
                    label="Vendor Name (Custom)"
                    size="small"
                    fullWidth
                    required
                    disabled={!canEdit}
                    value={form.vendor_name}
                    onChange={(e) => setForm({ ...form, vendor_name: e.target.value, vendor_id: '' })}
                  />
                ) : (
                  <TextField
                    select
                    label="Preferred Vendor"
                    size="small"
                    fullWidth
                    required
                    disabled={!canEdit}
                    value={form.vendor_id}
                    onChange={(e) => setForm({ ...form, vendor_id: e.target.value })}
                  >
                    {vendors.map((v) => (
                      <MenuItem key={v.id} value={v.id}>
                        {v.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
                {canEdit && (
                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        checked={customVendor}
                        onChange={(e) => setCustomVendor(e.target.checked)}
                      />
                    }
                    label={<Typography variant="caption">Enter custom vendor name</Typography>}
                    sx={{ mt: '0.2rem' }}
                  />
                )}
              </Box>
            </Box>
          </Paper>

          <Paper sx={{ p: '1.25rem' }}>
            <Typography variant="h2" sx={{ mb: '0.875rem' }}>
              Line Items
            </Typography>
            <LineItemsEditor
              lines={isNew ? draftLines : reqData?.lines || []}
              catalogItems={catalogItems}
              canEdit={canEdit}
              showReceiptProgress={!isNew && (reqData?.status === 'Ordered' || reqData?.status === 'Received')}
              busy={busy}
              onAddLine={handleAddLine}
              onUpdateLine={handleUpdateLine}
              onDeleteLine={handleDeleteLine}
            />
          </Paper>

          {!isNew && reqData && (
            <TimelinePanel
              timeline={reqData.timeline || []}
              onAddComment={handleAddComment}
              busy={busy}
            />
          )}
        </Stack>

        {!isNew && reqData && (
          <EligibleApproversPanel
            eligibleApprovers={reqData.eligibleApprovers || []}
            allApprovers={allApprovers}
            currentUser={user}
            totalAmount={reqData.total_amount}
            isArchived={reqData.is_archived}
            busy={busy}
            onAddApprover={handleAddApprover}
            onRemoveApprover={handleRemoveApprover}
          />
        )}
      </Box>

      <RejectDialog
        open={rejectOpen}
        title={reqData?.title}
        busy={busy}
        onClose={() => setRejectOpen(false)}
        onConfirm={async (reason) => {
          const ok = await runWorkflowAction(API_ROUTES.workflow.reject(id), 'POST', { reason });
          if (ok) setRejectOpen(false);
          return ok;
        }}
      />
      <ExtendDateDialog
        open={extendOpen}
        currentDate={reqData?.needed_by_date}
        busy={busy}
        onClose={() => setExtendOpen(false)}
        onConfirm={async (needed_by_date) => {
          const ok = await runWorkflowAction(API_ROUTES.workflow.neededByDate(id), 'PATCH', {
            needed_by_date,
          });
          if (ok) setExtendOpen(false);
        }}
      />
      <ReceiptModal
        open={receiptOpen}
        lines={reqData?.lines || []}
        busy={busy}
        onClose={() => setReceiptOpen(false)}
        onSubmit={async (payload) => {
          const ok = await runWorkflowAction(API_ROUTES.workflow.receipts(id), 'POST', payload);
          if (ok) setReceiptOpen(false);
        }}
      />
    </Box>
  );
}
