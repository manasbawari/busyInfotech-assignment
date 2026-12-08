import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { formatCurrency } from '../../utils/format.js';
import Icon from '../common/Icon.jsx';

export default function BulkApproveBar({
  selectedCount = 0,
  busy = false,
  report = null,
  onBulkApprove,
  onClearSelection,
  onDismissReport,
}) {
  return (
    <Box>
      {selectedCount > 0 && (
        <Paper
          className="sticky-mobile-bar"
          sx={{
            p: '0.75rem 1rem',
            mb: '1rem',
            backgroundColor: '#5F6B4E',
            color: '#FAF8F4',
            border: '1px solid #1F2326',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <Typography sx={{ fontWeight: 700, color: '#FAF8F4' }}>
            {selectedCount} requisition{selectedCount === 1 ? '' : 's'} selected
          </Typography>
          <Box sx={{ display: 'flex', gap: '0.5rem', width: { xs: '100%', sm: 'auto' } }}>
            <Button
              variant="outlined"
              size="small"
              onClick={onClearSelection}
              disabled={busy}
              sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
            >
              Clear
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={onBulkApprove}
              disabled={busy}
              startIcon={<Icon name="fi-rr-check-double" size="0.9rem" />}
              sx={{ flex: { xs: 2, sm: '0 0 auto' } }}
            >
              Bulk Approve ({selectedCount})
            </Button>
          </Box>
        </Paper>
      )}

      {report && (
        <Alert
          severity={report.summary.refusedCount > 0 ? 'warning' : 'success'}
          onClose={onDismissReport}
          sx={{ mb: '1rem', border: '1px solid #B08D57', backgroundColor: '#FFFFFF' }}
        >
          <Typography sx={{ fontWeight: 700, mb: '0.35rem' }}>
            Bulk Approval Report: {report.summary.approvedCount} approved,{' '}
            {report.summary.refusedCount} refused
          </Typography>
          <Stack spacing="0.35rem">
            {report.approved.map((item) => (
              <Typography key={item.id} variant="body2" className="tabular-nums" sx={{ color: '#5F6B4E', fontWeight: 600 }}>
                ✓ <strong>{item.title}</strong> ({formatCurrency(item.total_amount)}) — Approved
              </Typography>
            ))}
            {report.refused.map((item) => (
              <Typography key={item.id} variant="body2" color="error.main" className="tabular-nums">
                ✗ <strong>{item.title}</strong>
                {item.total_amount ? ` (${formatCurrency(item.total_amount)})` : ''} — {item.reason}
              </Typography>
            ))}
          </Stack>
        </Alert>
      )}
    </Box>
  );
}
