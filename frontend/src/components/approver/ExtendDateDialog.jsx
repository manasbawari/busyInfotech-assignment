import { useEffect, useState } from 'react';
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

export default function ExtendDateDialog({
  open,
  currentDate,
  busy = false,
  onClose,
  onConfirm,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [newDate, setNewDate] = useState('');

  useEffect(() => {
    if (open) setNewDate(currentDate || '');
  }, [open, currentDate]);

  const isLater = newDate && currentDate && newDate > currentDate;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLater) return;
    await onConfirm(newDate);
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen={isMobile} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>Extend Needed-By Date</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: '0.85rem' }}>
            Current needed-by date: <strong className="tabular-nums">{currentDate}</strong>. Pick a
            later date for this ordered requisition.
          </Typography>
          <TextField
            type="date"
            label="New Needed-By Date"
            fullWidth
            required
            InputLabelProps={{ shrink: true }}
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            error={Boolean(newDate && !isLater)}
            helperText={newDate && !isLater ? 'Must be strictly after the current date' : ''}
          />
        </DialogContent>
        <DialogActions sx={{ p: '1rem', gap: '0.5rem' }}>
          <Button variant="outlined" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy || !isLater}>
            Update Date
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
