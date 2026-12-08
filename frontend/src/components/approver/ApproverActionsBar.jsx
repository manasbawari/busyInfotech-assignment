import { Box, Button } from '@mui/material';
import Icon from '../common/Icon.jsx';

export default function ApproverActionsBar({
  status,
  isArchived = false,
  isAssigned = false,
  withinLimit = false,
  busy = false,
  onApprove,
  onOpenReject,
  onMarkOrdered,
  onOpenExtendDate,
  onOpenReceipt,
}) {
  if (isArchived || status === 'Draft' || status === 'Rejected' || status === 'Received') {
    return null;
  }

  return (
    <Box
      className="sticky-mobile-bar"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        justifyContent: 'flex-end',
      }}
    >
      {status === 'Submitted' && (
        <>
          <Button
            variant="contained"
            color="error"
            disabled={busy}
            onClick={onOpenReject}
            startIcon={<Icon name="fi-rr-cross-circle" size="0.9rem" />}
            sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
          >
            Reject
          </Button>
          <Button
            variant="contained"
            color="secondary"
            disabled={busy || !isAssigned || !withinLimit}
            onClick={onApprove}
            startIcon={<Icon name="fi-rr-check" size="0.9rem" />}
            sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
          >
            Approve
          </Button>
        </>
      )}

      {status === 'Approved' && (
        <Button
          variant="contained"
          disabled={busy}
          onClick={onMarkOrdered}
          startIcon={<Icon name="fi-rr-truck-side" size="0.9rem" />}
          sx={{ flex: { xs: '1 1 100%', md: '0 0 auto' } }}
        >
          Mark as Ordered
        </Button>
      )}

      {status === 'Ordered' && (
        <>
          <Button
            variant="outlined"
            disabled={busy}
            onClick={onOpenExtendDate}
            startIcon={<Icon name="fi-rr-calendar" size="0.9rem" />}
            sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
          >
            Extend Needed-By
          </Button>
          <Button
            variant="contained"
            color="secondary"
            disabled={busy}
            onClick={onOpenReceipt}
            startIcon={<Icon name="fi-rr-box-open" size="0.9rem" />}
            sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
          >
            Record Receipt
          </Button>
        </>
      )}
    </Box>
  );
}
