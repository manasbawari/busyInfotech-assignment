import { Chip } from '@mui/material';
import Icon from './Icon.jsx';

const STATUS_STYLES = {
  Draft: { bg: '#FFFFFF', color: '#545B61', border: 'rgba(31, 35, 38, 0.16)', icon: 'fi-rr-edit' },
  Submitted: { bg: '#F4EBDA', color: '#7D5E29', border: 'rgba(176, 141, 87, 0.35)', icon: 'fi-rr-paper-plane' },
  Approved: { bg: '#E3E9DC', color: '#3F4932', border: 'rgba(95, 107, 78, 0.32)', icon: 'fi-rr-check' },
  Rejected: { bg: '#FEE2E2', color: '#DC2626', border: 'rgba(220, 38, 38, 0.28)', icon: 'fi-rr-cross-circle' },
  Ordered: { bg: '#1F2326', color: '#EFE8DD', border: 'transparent', icon: 'fi-rr-truck-side' },
  Received: { bg: '#5F6B4E', color: '#FAF8F4', border: 'transparent', icon: 'fi-rr-box-open' },
  Overdue: { bg: '#DC2626', color: '#FFFFFF', border: 'transparent', icon: 'fi-rr-alarm-exclamation' },
  Archived: { bg: '#EFE8DD', color: '#545B61', border: 'rgba(184, 119, 90, 0.4)', icon: 'fi-rr-archive', dashed: true },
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
