import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

export default function ReceiptModal({
  open,
  lines = [],
  busy = false,
  onClose,
  onSubmit,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [quantities, setQuantities] = useState({});
  const [notes, setNotes] = useState('');

  const openLines = lines.filter((l) => l.received_qty < l.ordered_qty);

  useEffect(() => {
    if (open) {
      const init = {};
      for (const l of lines) {
        init[l.id] = '0';
      }
      setQuantities(init);
      setNotes('');
    }
  }, [open, lines]);

  const entries = openLines
    .map((l) => ({
      requisition_line_id: l.id,
      quantity_received: Number(quantities[l.id] || 0),
    }))
    .filter((e) => Number.isInteger(e.quantity_received) && e.quantity_received > 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (entries.length === 0) return;
    await onSubmit({ lines: entries, notes: notes.trim() || undefined });
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen={isMobile} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>Record Delivery Receipt</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: '1rem' }}>
            Enter quantities received in this shipment. Partial receipts leave status as{' '}
            <strong>Ordered</strong>; status becomes <strong>Received</strong> once all lines
            are fulfilled.
          </Typography>
          <Stack spacing="0.75rem" sx={{ mb: '1rem' }}>
            {openLines.map((line) => {
              const remaining = line.ordered_qty - line.received_qty;
              return (
                <Box
                  key={line.id}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { sm: 'center' },
                    gap: '0.5rem',
                    p: '0.75rem',
                    backgroundColor: '#F0F4E1',
                    borderRadius: '0.375rem',
                    border: '1px solid #A1B2A8',
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{line.description}</Typography>
                    <Typography variant="caption" color="text.secondary" className="tabular-nums">
                      Received {line.received_qty} of {line.ordered_qty} · Remaining:{' '}
                      <strong>{remaining}</strong>
                    </Typography>
                  </Box>
                  <TextField
                    type="number"
                    size="small"
                    label="Qty Now"
                    inputProps={{ min: 0, max: remaining }}
                    sx={{ width: { xs: '100%', sm: '7.5rem' } }}
                    value={quantities[line.id] ?? '0'}
                    onChange={(e) =>
                      setQuantities({ ...quantities, [line.id]: e.target.value })
                    }
                  />
                </Box>
              );
            })}
          </Stack>
          <TextField
            label="Delivery Notes (Optional)"
            fullWidth
            size="small"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Packing slip #104, box 1 of 2"
          />
        </DialogContent>
        <DialogActions sx={{ p: '1rem', gap: '0.5rem' }}>
          <Button variant="outlined" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy || entries.length === 0}>
            Save Receipt
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
