import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

export default function RejectDialog({ open, title, busy = false, onClose, onConfirm }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [reason, setReason] = useState('');

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    const ok = await onConfirm(reason.trim());
    if (ok !== false) setReason('');
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen={isMobile} fullWidth maxWidth="sm">
      <form onSubmit={handleConfirm}>
        <DialogTitle sx={{ fontWeight: 700 }}>Reject Requisition</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: '0.85rem' }}>
            Rejecting <strong>{title}</strong> returns it to the requester as{' '}
            <strong>Rejected</strong> so they can amend and resubmit. A reason is mandatory.
          </Typography>
          <TextField
            label="Rejection Reason"
            multiline
            rows={3}
            fullWidth
            required
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain what must be corrected..."
          />
        </DialogContent>
        <DialogActions sx={{ p: '1rem', gap: '0.5rem' }}>
          <Button variant="outlined" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="error"
            disabled={busy || !reason.trim()}
          >
            Confirm Rejection
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
