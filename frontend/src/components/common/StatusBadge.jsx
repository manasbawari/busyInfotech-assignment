import { Chip } from '@mui/material';
import Icon from './Icon.jsx';

const STATUS_STYLES = {
  Draft: { bg: '#FFFFFF', color: '#545B61', border: '#B08D57', icon: 'fi-rr-edit' },
  Submitted: { bg: '#F4EBDA', color: '#7D5E29', border: '#B08D57', icon: 'fi-rr-paper-plane' },
  Approved: { bg: '#E3E9DC', color: '#3F4932', border: '#5F6B4E', icon: 'fi-rr-check' },
  Rejected: { bg: '#FEE2E2', color: '#DC2626', border: '#DC2626', icon: 'fi-rr-cross-circle' },
  Ordered: { bg: '#1F2326', color: '#EFE8DD', border: '#1F2326', icon: 'fi-rr-truck-side' },
  Received: { bg: '#5F6B4E', color: '#FAF8F4', border: '#5F6B4E', icon: 'fi-rr-box-open' },
  Overdue: { bg: '#DC2626', color: '#FFFFFF', border: '#B91C1C', icon: 'fi-rr-alarm-exclamation' },
  Archived: { bg: '#EFE8DD', color: '#545B61', border: '#B8775A', icon: 'fi-rr-archive', dashed: true },
};

export default function StatusBadge({ label, size = 'small' }) {
  const style = STATUS_STYLES[label] || STATUS_STYLES.Draft;
  return (
    <Chip
      size={size}
      icon={<Icon name={style.icon} size="0.75rem" sx={{ color: `${style.color} !important`, ml: '0.35rem' }} />}
      label={label}
      sx={{
        backgroundColor: style.bg,
        color: style.color,
        border: `1px ${style.dashed ? 'dashed' : 'solid'} ${style.border}`,
        fontWeight: 600,
        fontSize: '0.75rem',
        height: '1.5rem',
        '& .MuiChip-label': { px: '0.5rem' },
      }}
    />
  );
}
