import { Box, Button } from '@mui/material';
import Icon from '../common/Icon.jsx';

export default function RequesterActionsBar({
  isNew = false,
  status,
  isArchived = false,
  canSubmit = false,
  busy = false,
  onSave,
  onSubmit,
  onToggleArchive,
}) {
  const isEditable = isNew || status === 'Draft' || status === 'Rejected';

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
      {!isNew && (
        <Button
          variant="outlined"
          color={isArchived ? 'secondary' : 'error'}
          disabled={busy}
          onClick={onToggleArchive}
          startIcon={<Icon name={isArchived ? 'fi-rr-rotate-left' : 'fi-rr-archive'} size="0.9rem" />}
          sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
        >
          {isArchived ? 'Restore' : 'Archive'}
        </Button>
      )}
      {isEditable && !isArchived && (
        <Button
          variant="outlined"
          disabled={busy}
          onClick={onSave}
          startIcon={<Icon name="fi-rr-disk" size="0.9rem" />}
          sx={{ flex: { xs: '1 1 45%', md: '0 0 auto' } }}
        >
          {isNew ? 'Create Draft' : 'Save Changes'}
        </Button>
      )}
      {!isNew && isEditable && !isArchived && (
        <Button
          variant="contained"
          color="secondary"
          disabled={busy || !canSubmit}
          onClick={onSubmit}
          startIcon={<Icon name="fi-rr-paper-plane" size="0.9rem" />}
          sx={{ flex: { xs: '1 1 100%', md: '0 0 auto' } }}
        >
          {status === 'Rejected' ? 'Resubmit for Approval' : 'Submit for Approval'}
        </Button>
      )}
    </Box>
  );
}
