import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { formatCurrency, toCents } from '../../utils/format.js';
import Icon from '../common/Icon.jsx';

export default function EligibleApproversPanel({
  eligibleApprovers = [],
  allApprovers = [],
  currentUser,
  totalAmount,
  isArchived = false,
  busy = false,
  onAddApprover,
  onRemoveApprover,
}) {
  const [selectedId, setSelectedId] = useState('');
  const isApprover = currentUser?.role === 'approver';
  const isAssignedToMe = eligibleApprovers.some((a) => a.id === currentUser?.id);
  const withinMyLimit =
    isApprover && toCents(totalAmount) <= toCents(currentUser.approval_limit);

  const unassignedApprovers = allApprovers.filter(
    (a) => !eligibleApprovers.some((assigned) => assigned.id === a.id)
  );

  const handleAssign = async () => {
    if (!selectedId || !onAddApprover) return;
    await onAddApprover(selectedId);
    setSelectedId('');
  };

  return (
    <Paper sx={{ p: '1.25rem' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem', mb: '0.75rem' }}>
        <Icon name="fi-rr-users-alt" size="1.05rem" />
        <Typography variant="h2">Governance & Eligible Approvers</Typography>
      </Box>

      {isApprover && (
        <Alert
          severity={withinMyLimit ? (isAssignedToMe ? 'success' : 'info') : 'warning'}
          sx={{ mb: '0.85rem', fontSize: '0.8125rem', backgroundColor: '#FFFFFF' }}
        >
          {!withinMyLimit
            ? `Total (${formatCurrency(totalAmount)}) exceeds your limit (${formatCurrency(currentUser.approval_limit)}). Requires a higher approver.`
            : isAssignedToMe
              ? `Assigned to you & within your ${formatCurrency(currentUser.approval_limit)} limit.`
              : `Within your ${formatCurrency(currentUser.approval_limit)} limit, but you must be assigned before approving.`}
        </Alert>
      )}

      <Stack spacing="0.5rem" sx={{ mb: isApprover ? '1rem' : 0 }}>
        {eligibleApprovers.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No eligible approvers assigned yet.
          </Typography>
        )}
        {eligibleApprovers.map((app) => (
          <Box
            key={app.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              p: '0.5rem 0.75rem',
              backgroundColor: '#FFFFFF',
              borderRadius: '0.375rem',
              border: '1px solid #D5CBBD',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600 }} noWrap>
                {app.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" className="tabular-nums">
                Limit: {formatCurrency(app.approval_limit)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {toCents(app.approval_limit) >= toCents(totalAmount) ? (
                <Chip
                  size="small"
                  label="Capable"
                  sx={{ backgroundColor: '#5F6B4E', color: '#FAF8F4', fontWeight: 600, fontSize: '0.7rem' }}
                />
              ) : (
                <Chip
                  size="small"
                  label="Under Limit"
                  sx={{ backgroundColor: '#F4EBDA', color: '#7D5E29', border: '1px solid #B08D57', fontWeight: 600, fontSize: '0.7rem' }}
                />
              )}
              {isApprover && !isArchived && (
                <Button
                  size="small"
                  color="error"
                  variant="text"
                  disabled={busy}
                  onClick={() => onRemoveApprover(app.id)}
                  sx={{ minWidth: 'auto', px: '0.4rem', minHeight: '2rem' }}
                >
                  <Icon name="fi-rr-cross-small" size="1rem" />
                </Button>
              )}
            </Box>
          </Box>
        ))}
      </Stack>

      {isApprover && !isArchived && (
        <Stack spacing="0.5rem">
          {!isAssignedToMe && (
            <Button
              variant="outlined"
              size="small"
              fullWidth
              disabled={busy}
              onClick={() => onAddApprover(currentUser.id)}
              startIcon={<Icon name="fi-rr-user-add" size="0.85rem" />}
            >
              Assign to Me
            </Button>
          )}
          {unassignedApprovers.length > 0 && (
            <Box sx={{ display: 'flex', gap: '0.5rem' }}>
              <TextField
                select
                size="small"
                fullWidth
                label="Add Approver"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {unassignedApprovers.map((app) => (
                  <MenuItem key={app.id} value={app.id}>
                    {app.name} ({formatCurrency(app.approval_limit)})
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="contained"
                disabled={busy || !selectedId}
                onClick={handleAssign}
                sx={{ flexShrink: 0 }}
              >
                Add
              </Button>
            </Box>
          )}
        </Stack>
      )}
    </Paper>
  );
}
