import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, getCurrentQuarter, getQuarterOptions } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';

const STATUS_BAR_COLORS = {
  Draft: '#545B61',
  Submitted: '#B08D57',
  Approved: '#5F6B4E',
  Rejected: '#DC2626',
  Ordered: '#1F2326',
  Received: '#B8775A',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [quarter, setQuarter] = useState(getCurrentQuarter());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cache dashboard results per quarter so switching quarters renders instantly while refreshing
  const quarterCacheRef = useRef(new Map());

  useEffect(() => {
    const controller = new AbortController();
    const cached = quarterCacheRef.current.get(quarter);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError('');

    async function fetchDashboard() {
      try {
        const res = await apiRequest(API_ROUTES.dashboard.summary(quarter), {
          signal: controller.signal,
        });
        quarterCacheRef.current.set(quarter, res);
        setData(res);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchDashboard();
    return () => controller.abort();
  }, [quarter]);

  if (loading && !data) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: '4rem' }}>
        <CircularProgress />
      </Box>
    );
  }

  const isApprover = user?.role === 'approver';

  const kpis = data
    ? [
        {
          label: 'Awaiting Approval',
          value: data.headline.awaitingApproval,
          icon: 'fi-rr-hourglass-end',
          to: isApprover ? '/approvals' : '/requisitions?status=Submitted',
          bg: '#B08D57', // Brass card
          fg: '#1F2326',
          iconBg: 'rgba(31, 35, 38, 0.14)',
        },
        {
          label: 'Open Commitments',
          value: formatCurrency(data.headline.openCommitmentsValue),
          icon: 'fi-rr-coins',
          to: '/requisitions?status=Ordered',
          bg: '#5F6B4E', // Olive card
          fg: '#FAF8F4',
          iconBg: 'rgba(250, 248, 244, 0.18)',
        },
        {
          label: 'Overdue Orders',
          value: data.headline.overdueCount,
          icon: 'fi-rr-alarm-exclamation',
          to: '/alerts',
          bg: data.headline.overdueCount > 0 ? '#DC2626' : '#B8775A', // Critical red if overdue, Clay otherwise
          fg: '#FFFFFF',
          iconBg: 'rgba(255, 255, 255, 0.2)',
        },
        {
          label: 'Received This Week',
          value: data.headline.receivedThisWeek,
          icon: 'fi-rr-box-open',
          to: '/requisitions?status=Received',
          bg: '#1F2326', // Ink card
          fg: '#EFE8DD',
          iconBg: 'rgba(239, 232, 221, 0.16)',
        },
      ]
    : [];

  const weeklyChartData = (data?.receivedPerWeek || []).map((w) => ({
    ...w,
    label: String(w.week_start).slice(5, 10),
  }));

  const statusChartData = (data?.byStatus || []).map((s) => ({
    status: s.status,
    count: s.count,
    total: Number(s.total_amount || 0),
  }));

  const deptChartData = (data?.byDepartment || []).map((d) => ({
    name: d.department_name,
    count: d.count,
    total: Number(d.total_amount || 0),
  }));

  return (
    <Box className="page-shell">
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          mb: '1.25rem',
        }}
      >
        <Box>
          <Typography variant="h1">Procurement Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">
            {isApprover
              ? 'Company-wide requisition commitments, approvals, and delivery health.'
              : 'Your requisition activity alongside department quarterly budgets.'}
          </Typography>
        </Box>
        <TextField
          select
          size="small"
          label="Budget Quarter"
          value={quarter}
          onChange={(e) => setQuarter(e.target.value)}
          sx={{ minWidth: '9.5rem' }}
        >
          {getQuarterOptions().map((q) => (
            <MenuItem key={q} value={q}>
              {q}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: '1rem' }}>
          {error}
        </Alert>
      )}

      {data && (
        <Stack spacing="1.25rem">
          {/* Clump 1: Color-Filled Headline KPI Cards */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
              gap: '0.875rem',
            }}
          >
            {kpis.map((kpi) => (
              <Card
                key={kpi.label}
                sx={{
                  backgroundColor: kpi.bg,
                  color: kpi.fg,
                  border: '1px solid rgba(31, 35, 38, 0.2)',
                }}
              >
                <CardActionArea component={RouterLink} to={kpi.to} sx={{ height: '100%' }}>
                  <CardContent sx={{ p: '1rem !important' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '0.5rem' }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: kpi.fg, opacity: 0.92 }}>
                        {kpi.label}
                      </Typography>
                      <Box
                        sx={{
                          width: '2rem',
                          height: '2rem',
                          borderRadius: '0.375rem',
                          backgroundColor: kpi.iconBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon name={kpi.icon} size="0.95rem" sx={{ color: kpi.fg }} />
                      </Box>
                    </Box>
                    <Typography
                      className="tabular-nums"
                      sx={{ fontSize: { xs: '1.25rem', sm: '1.55rem' }, fontWeight: 700, color: kpi.fg }}
                    >
                      {kpi.value}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Box>

          {/* Clump 2: Recharts Breakdowns & 8-Week Trend */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr 1.3fr' },
              gap: '1rem',
            }}
          >
            <Paper sx={{ p: '1.15rem' }}>
              <Typography variant="h2" sx={{ mb: '0.5rem' }}>
                By Status
              </Typography>
              {statusChartData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No active requisitions yet.
                </Typography>
              ) : (
                <Box sx={{ width: '100%', height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData} margin={{ top: 24, right: 12, left: 4, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D5CBBD" />
                      <XAxis
                        dataKey="status"
                        interval={0}
                        tick={{ fontSize: 11, fill: '#1F2326' }}
                        label={{ value: 'Status', position: 'insideBottom', offset: -12, fontSize: 11, fill: '#545B61' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#1F2326' }}
                        label={{ value: 'Requisitions', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11, fill: '#545B61' } }}
                      />
                      <Tooltip
                        formatter={(val, name) =>
                          name === 'total' ? formatCurrency(val) : [`${val} reqs`, 'Count']
                        }
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {statusChartData.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_BAR_COLORS[entry.status] || '#5F6B4E'}
                          />
                        ))}
                        <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 700, fill: '#1F2326' }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </Paper>

            <Paper sx={{ p: '1.15rem' }}>
              <Typography variant="h2" sx={{ mb: '0.5rem' }}>
                By Department (₹)
              </Typography>
              {deptChartData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No departments configured.
                </Typography>
              ) : (
                <Box sx={{ width: '100%', height: 265 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={deptChartData} margin={{ top: 24, right: 12, left: 10, bottom: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D5CBBD" />
                      <XAxis
                        dataKey="name"
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={48}
                        tick={{ fontSize: 10, fill: '#1F2326' }}
                        label={{ value: 'Department', position: 'insideBottom', offset: -12, fontSize: 11, fill: '#545B61' }}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#1F2326' }}
                        label={{ value: 'Amount (₹)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11, fill: '#545B61' } }}
                      />
                      <Tooltip formatter={(val) => [formatCurrency(val), 'Total Value']} />
                      <Bar dataKey="total" fill="#B8775A" radius={[4, 4, 0, 0]}>
                        <LabelList
                          dataKey="total"
                          position="top"
                          formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`}
                          style={{ fontSize: 10, fontWeight: 700, fill: '#1F2326' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </Paper>

            <Paper sx={{ p: '1.15rem' }}>
              <Typography variant="h2" sx={{ mb: '0.5rem' }}>
                Received Per Week (Last 8 Weeks)
              </Typography>
              <Box sx={{ width: '100%', height: 250 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyChartData} margin={{ top: 24, right: 12, left: 4, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D5CBBD" />
                    <XAxis
                      dataKey="label"
                      interval={0}
                      tick={{ fontSize: 11, fill: '#1F2326' }}
                      label={{ value: 'Week Starting', position: 'insideBottom', offset: -12, fontSize: 11, fill: '#545B61' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#1F2326' }}
                      label={{ value: 'Received', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: 11, fill: '#545B61' } }}
                    />
                    <Tooltip formatter={(val) => [`${val} received`, 'Count']} />
                    <Bar dataKey="count" fill="#5F6B4E" radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 700, fill: '#1F2326' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Paper>
          </Box>

          {/* Clump 3: Stretch #4 Department Quarterly Budgets */}
          <Paper sx={{ p: '1.15rem' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '0.85rem' }}>
              <Typography variant="h2">Department Quarterly Budgets ({data.quarter})</Typography>
              <Typography variant="caption" color="text.secondary">
                Includes Approved + Ordered + Received
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' },
                gap: '0.875rem',
              }}
            >
              {data.departmentBudgets.map((b) => {
                const alloc = Number(b.allocated_amount || 0);
                const util = Number(b.utilized_amount || 0);
                const pct = alloc > 0 ? Math.min(100, Math.round((util / alloc) * 100)) : 0;
                const over = alloc > 0 && util > alloc;
                const warn = !over && pct >= 85;
                return (
                  <Box
                    key={b.department_id}
                    sx={{
                      p: '0.875rem',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '0.375rem',
                      border: '1px solid #D5CBBD',
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '0.35rem' }}>
                      <Typography sx={{ fontWeight: 700 }}>{b.department_name}</Typography>
                      <Typography
                        variant="caption"
                        className="tabular-nums"
                        sx={{ fontWeight: 700, color: over ? '#DC2626' : warn ? '#B08D57' : '#5F6B4E' }}
                      >
                        {alloc > 0 ? `${Math.round((util / alloc) * 100)}%` : 'No budget'}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: '0.5rem',
                        borderRadius: '0.25rem',
                        mb: '0.4rem',
                        backgroundColor: '#EFE8DD',
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: over ? '#DC2626' : warn ? '#B08D57' : '#5F6B4E',
                        },
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" className="tabular-nums">
                      {formatCurrency(util)} used of {formatCurrency(alloc)}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Paper>
        </Stack>
      )}
    </Box>
  );
}
