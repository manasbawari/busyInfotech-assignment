import { useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import Icon from './Icon.jsx';

const EVENT_META = {
  created: { icon: 'fi-rr-document', color: '#EFE8DD', bg: '#1F2326' },
  status_change: { icon: 'fi-rr-refresh', color: '#1F2326', bg: '#B08D57' },
  receipt: { icon: 'fi-rr-box-open', color: '#FAF8F4', bg: '#5F6B4E' },
  comment: { icon: 'fi-rr-comment-alt', color: '#FAF8F4', bg: '#B8775A' },
};

export default function TimelinePanel({ timeline = [], onAddComment, busy = false }) {
  const [filter, setFilter] = useState('all');
  const [commentText, setCommentText] = useState('');

  const filtered = timeline.filter((entry) => {
    if (filter === 'all') return true;
    if (filter === 'status') return entry.kind === 'created' || entry.kind === 'status_change';
    if (filter === 'receipt') return entry.kind === 'receipt';
    if (filter === 'comment') return entry.kind === 'comment';
    return true;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !onAddComment) return;
    const ok = await onAddComment(commentText.trim());
    if (ok !== false) setCommentText('');
  };

  return (
    <Paper sx={{ p: '1.25rem' }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          mb: '0.75rem',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Icon name="fi-rr-time-past" size="1.05rem" />
          <Typography variant="h2">Immutable Audit Timeline</Typography>
        </Box>
        <Tabs
          value={filter}
          onChange={(_e, v) => setFilter(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: '2.25rem',
            '& .MuiTab-root': { minHeight: '2.25rem', py: '0.35rem', px: '0.75rem', fontSize: '0.8rem', textTransform: 'none' },
          }}
        >
          <Tab value="all" label="All" />
          <Tab value="status" label="Status" />
          <Tab value="receipt" label="Receipts" />
          <Tab value="comment" label="Comments" />
        </Tabs>
      </Box>

      <Divider sx={{ mb: '1rem' }} />

      <Stack spacing="0.75rem" sx={{ mb: '1.25rem' }}>
        {filtered.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No timeline entries in this filter.
          </Typography>
        )}
        {filtered.map((entry) => {
          const meta = EVENT_META[entry.kind] || EVENT_META.status_change;
          const timeStr = new Date(entry.timestamp).toLocaleString();
          return (
            <Box
              key={`${entry.kind}-${entry.id}`}
              sx={{
                display: 'flex',
                gap: '0.75rem',
                p: '0.75rem',
                backgroundColor: '#FFFFFF',
                borderRadius: '0.375rem',
                border: '1px solid #D5CBBD',
              }}
            >
              <Box
                sx={{
                  width: '2rem',
                  height: '2rem',
                  borderRadius: '50%',
                  backgroundColor: meta.bg,
                  color: meta.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon name={meta.icon} size="0.9rem" />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.25rem' }}>
                  <Typography sx={{ fontWeight: 600 }}>
                    {entry.actor_name}{' '}
                    <Typography component="span" variant="caption" color="text.secondary">
                      ({entry.actor_role})
                    </Typography>
                  </Typography>
                  <Typography variant="caption" color="text.secondary" className="tabular-nums">
                    {timeStr}
                  </Typography>
                </Box>

                {entry.kind === 'created' && (
                  <Typography variant="body2" sx={{ mt: '0.2rem' }}>
                    Created requisition as <strong>{entry.new_status}</strong>
                  </Typography>
                )}

                {entry.kind === 'status_change' && (
                  <Box sx={{ mt: '0.2rem' }}>
                    <Typography variant="body2">
                      Changed status: <strong>{entry.old_status}</strong> →{' '}
                      <strong>{entry.new_status}</strong>
                    </Typography>
                    {entry.reason && (
                      <Typography
                        variant="body2"
                        sx={{
                          mt: '0.35rem',
                          p: '0.45rem 0.6rem',
                          backgroundColor: '#FEF2F2',
                          color: '#DC2626',
                          border: '1px solid #FECACA',
                          borderRadius: '0.25rem',
                          fontWeight: 500,
                        }}
                      >
                        Reason: {entry.reason}
                      </Typography>
                    )}
                  </Box>
                )}

                {entry.kind === 'comment' && (
                  <Typography variant="body2" sx={{ mt: '0.25rem', whiteSpace: 'pre-wrap' }}>
                    {entry.body}
                  </Typography>
                )}

                {entry.kind === 'receipt' && (
                  <Box sx={{ mt: '0.25rem' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Recorded delivery receipt
                    </Typography>
                    {entry.notes && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        Notes: {entry.notes}
                      </Typography>
                    )}
                    <Stack spacing="0.15rem" sx={{ mt: '0.35rem' }}>
                      {(entry.lines || []).map((rl) => (
                        <Typography key={rl.id} variant="caption" className="tabular-nums">
                          • {rl.description}: <strong>+{rl.quantity_received}</strong> received
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
      </Stack>

      {onAddComment && (
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: 'flex', gap: '0.5rem', flexDirection: { xs: 'column', sm: 'row' } }}
        >
          <TextField
            size="small"
            fullWidth
            placeholder="Add an immutable comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <Button
            type="submit"
            variant="outlined"
            disabled={busy || !commentText.trim()}
            startIcon={<Icon name="fi-rr-comment-alt" size="0.85rem" />}
            sx={{ flexShrink: 0 }}
          >
            Post Comment
          </Button>
        </Box>
      )}
    </Paper>
  );
}
