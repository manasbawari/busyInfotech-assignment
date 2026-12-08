import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  LinearProgress,
  MenuItem,
  Stack,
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
import { formatCurrency, multiplyLineCents } from '../../utils/format.js';
import Icon from './Icon.jsx';

const EMPTY_FORM = {
  catalog_item_id: '',
  description: '',
  ordered_qty: '1',
  unit_price: '',
};

export default function LineItemsEditor({
  lines = [],
  catalogItems = [],
  canEdit = false,
  showReceiptProgress = false,
  busy = false,
  onAddLine,
  onUpdateLine,
  onDeleteLine,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [newLine, setNewLine] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(EMPTY_FORM);

  const handleCatalogSelect = (catalogId, setter, current) => {
    const item = catalogItems.find((c) => c.id === catalogId);
    if (!item) {
      setter({ ...current, catalog_item_id: '' });
      return;
    }
    setter({
      ...current,
      catalog_item_id: item.id,
      description: item.item_description,
      unit_price: String(item.negotiated_unit_price),
    });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!onAddLine) return;
    const payload = {
      ordered_qty: Number(newLine.ordered_qty),
      description: newLine.description.trim(),
      unit_price: newLine.unit_price,
      ...(newLine.catalog_item_id ? { catalog_item_id: newLine.catalog_item_id } : {}),
    };
    const ok = await onAddLine(payload);
    if (ok !== false) {
      setNewLine(EMPTY_FORM);
    }
  };

  const startEdit = (line) => {
    setEditingId(line.id);
    setEditDraft({
      catalog_item_id: line.catalog_item_id || '',
      description: line.description,
      ordered_qty: String(line.ordered_qty),
      unit_price: String(line.unit_price),
    });
  };

  const saveEdit = async (lineId) => {
    if (!onUpdateLine) return;
    const ok = await onUpdateLine(lineId, {
      catalog_item_id: editDraft.catalog_item_id || null,
      description: editDraft.description.trim(),
      ordered_qty: Number(editDraft.ordered_qty),
      unit_price: editDraft.unit_price,
    });
    if (ok !== false) setEditingId(null);
  };

  return (
    <Box>
      {isMobile ? (
        <Stack spacing="0.75rem">
          {lines.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No line items added yet.
            </Typography>
          )}
          {lines.map((line) => {
            const isEditing = canEdit && editingId === line.id;
            const rowTotal = multiplyLineCents(line.ordered_qty, line.unit_price);
            const pct =
              line.ordered_qty > 0
                ? Math.min(100, Math.round((line.received_qty / line.ordered_qty) * 100))
                : 0;

            return (
              <Card key={line.id} sx={{ backgroundColor: '#FFFFFF' }}>
                <CardContent sx={{ p: '0.875rem !important' }}>
                  {isEditing ? (
                    <Stack spacing="0.65rem">
                      <TextField
                        label="Description"
                        size="small"
                        fullWidth
                        value={editDraft.description}
                        onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                      />
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <TextField
                          label="Qty"
                          type="number"
                          size="small"
                          inputProps={{ min: 1 }}
                          value={editDraft.ordered_qty}
                          onChange={(e) => setEditDraft({ ...editDraft, ordered_qty: e.target.value })}
                        />
                        <TextField
                          label="Unit Price"
                          type="number"
                          size="small"
                          inputProps={{ min: 0, step: '0.01' }}
                          value={editDraft.unit_price}
                          onChange={(e) => setEditDraft({ ...editDraft, unit_price: e.target.value })}
                        />
                      </Box>
                      <Box sx={{ display: 'flex', gap: '0.5rem' }}>
                        <Button
                          variant="contained"
                          size="small"
                          fullWidth
                          disabled={busy}
                          onClick={() => saveEdit(line.id)}
                        >
                          Save
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </Box>
                    </Stack>
                  ) : (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <Typography sx={{ fontWeight: 600 }}>{line.description}</Typography>
                        <Typography className="tabular-nums" sx={{ fontWeight: 700 }}>
                          {formatCurrency(rowTotal)}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" className="tabular-nums">
                        Qty: {line.ordered_qty} × {formatCurrency(line.unit_price)}
                      </Typography>
                      {showReceiptProgress && (
                        <Box sx={{ mt: '0.5rem' }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '0.2rem' }}>
                            <Typography variant="caption">Received</Typography>
                            <Typography variant="caption" className="tabular-nums" sx={{ fontWeight: 600 }}>
                              {line.received_qty} / {line.ordered_qty}
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: '0.4rem',
                              borderRadius: '0.25rem',
                              backgroundColor: '#EFE8DD',
                              '& .MuiLinearProgress-bar': { backgroundColor: pct === 100 ? '#5F6B4E' : '#B08D57' },
                            }}
                          />
                        </Box>
                      )}
                      {canEdit && (
                        <Box sx={{ display: 'flex', gap: '0.5rem', mt: '0.75rem' }}>
                          <Button
                            size="small"
                            variant="outlined"
                            fullWidth
                            startIcon={<Icon name="fi-rr-edit" size="0.85rem" />}
                            onClick={() => startEdit(line)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            fullWidth
                            disabled={busy}
                            startIcon={<Icon name="fi-rr-trash" size="0.85rem" />}
                            onClick={() => onDeleteLine(line.id)}
                          >
                            Remove
                          </Button>
                        </Box>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      ) : (
        <TableContainer sx={{ border: '1px solid #D5CBBD', borderRadius: '0.5rem', backgroundColor: '#FFFFFF' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Item Description</TableCell>
                <TableCell align="right">Ordered</TableCell>
                <TableCell align="right">Unit Price</TableCell>
                {showReceiptProgress && <TableCell align="right">Received</TableCell>}
                <TableCell align="right">Subtotal</TableCell>
                {canEdit && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {lines.length === 0 && (
                <TableRow>
                  <TableCell colSpan={canEdit ? 5 : showReceiptProgress ? 5 : 4} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: '1rem' }}>
                      No line items yet. Add at least one item before submitting.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {lines.map((line) => {
                const isEditing = canEdit && editingId === line.id;
                const rowTotal = multiplyLineCents(line.ordered_qty, line.unit_price);
                return (
                  <TableRow key={line.id} hover>
                    <TableCell>
                      {isEditing ? (
                        <TextField
                          size="small"
                          fullWidth
                          value={editDraft.description}
                          onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                        />
                      ) : (
                        <Typography sx={{ fontWeight: 500 }}>{line.description}</Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" className="tabular-nums">
                      {isEditing ? (
                        <TextField
                          type="number"
                          size="small"
                          inputProps={{ min: 1 }}
                          sx={{ width: '5.5rem' }}
                          value={editDraft.ordered_qty}
                          onChange={(e) => setEditDraft({ ...editDraft, ordered_qty: e.target.value })}
                        />
                      ) : (
                        line.ordered_qty
                      )}
                    </TableCell>
                    <TableCell align="right" className="tabular-nums">
                      {isEditing ? (
                        <TextField
                          type="number"
                          size="small"
                          inputProps={{ min: 0, step: '0.01' }}
                          sx={{ width: '7rem' }}
                          value={editDraft.unit_price}
                          onChange={(e) => setEditDraft({ ...editDraft, unit_price: e.target.value })}
                        />
                      ) : (
                        formatCurrency(line.unit_price)
                      )}
                    </TableCell>
                    {showReceiptProgress && (
                      <TableCell align="right" className="tabular-nums">
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 600,
                            color: line.received_qty === line.ordered_qty ? '#5F6B4E' : '#B08D57',
                          }}
                        >
                          {line.received_qty} / {line.ordered_qty}
                        </Typography>
                      </TableCell>
                    )}
                    <TableCell align="right" className="tabular-nums" sx={{ fontWeight: 600 }}>
                      {formatCurrency(
                        isEditing ? multiplyLineCents(editDraft.ordered_qty, editDraft.unit_price) : rowTotal
                      )}
                    </TableCell>
                    {canEdit && (
                      <TableCell align="right">
                        {isEditing ? (
                          <Box sx={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <Button
                              size="small"
                              variant="contained"
                              disabled={busy}
                              onClick={() => saveEdit(line.id)}
                            >
                              Save
                            </Button>
                            <Button size="small" variant="outlined" onClick={() => setEditingId(null)}>
                              Cancel
                            </Button>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'inline-flex', gap: '0.25rem' }}>
                            <IconButton size="small" onClick={() => startEdit(line)} title="Edit line">
                              <Icon name="fi-rr-edit" size="0.9rem" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={busy}
                              onClick={() => onDeleteLine(line.id)}
                              title="Remove line"
                            >
                              <Icon name="fi-rr-trash" size="0.9rem" />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {canEdit && (
        <Box
          component="form"
          onSubmit={handleAddSubmit}
          sx={{
            mt: '1rem',
            p: '1rem',
            backgroundColor: '#FAF8F4',
            borderRadius: '0.5rem',
            border: '1px solid #D5CBBD',
          }}
        >
          <Typography variant="h3" sx={{ mb: '0.75rem' }}>
            Add Line Item
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1.2fr 1.6fr 0.7fr 0.9fr auto' },
              gap: '0.65rem',
              alignItems: 'center',
            }}
          >
            <TextField
              select
              label="Catalog Item (Optional)"
              size="small"
              value={newLine.catalog_item_id}
              onChange={(e) => handleCatalogSelect(e.target.value, setNewLine, newLine)}
            >
              <MenuItem value="">Custom item</MenuItem>
              {catalogItems.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.vendor_name} — {item.item_description} ({formatCurrency(item.negotiated_unit_price)})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Item Description"
              size="small"
              required
              value={newLine.description}
              onChange={(e) => setNewLine({ ...newLine, description: e.target.value })}
            />
            <TextField
              label="Qty"
              type="number"
              size="small"
              required
              inputProps={{ min: 1 }}
              value={newLine.ordered_qty}
              onChange={(e) => setNewLine({ ...newLine, ordered_qty: e.target.value })}
            />
            <TextField
              label="Unit Price (₹)"
              type="number"
              size="small"
              required
              inputProps={{ min: 0, step: '0.01' }}
              value={newLine.unit_price}
              onChange={(e) => setNewLine({ ...newLine, unit_price: e.target.value })}
            />
            <Button
              type="submit"
              variant="contained"
              color="secondary"
              disabled={busy}
              startIcon={<Icon name="fi-rr-plus" size="0.85rem" />}
            >
              Add
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}
