import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { apiRequest } from '../api/client.js';
import { API_ROUTES } from '../api/routes.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, getCurrentQuarter, getQuarterOptions } from '../utils/format.js';
import Icon from '../components/common/Icon.jsx';

export default function CatalogBudgetsPage() {
  const { user } = useAuth();
  const isApprover = user?.role === 'approver';
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [tab, setTab] = useState('catalog');
  const [quarter, setQuarter] = useState(getCurrentQuarter());
  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newVendorName, setNewVendorName] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newItem, setNewItem] = useState({
    vendor_id: '',
    item_description: '',
    negotiated_unit_price: '',
  });
  const [budgetForm, setBudgetForm] = useState({ department_id: '', allocated_amount: '' });

  const budgetCacheRef = useRef(new Map());

  const loadLookups = useCallback(async (signal) => {
    const [vRes, dRes] = await Promise.all([
      apiRequest(API_ROUTES.catalog.vendors(), { signal }),
      apiRequest(API_ROUTES.catalog.departments, { signal }),
    ]);
    setVendors(vRes.vendors || []);
    setDepartments(dRes.departments || []);
  }, []);

  const loadItems = useCallback(async (vendorId, signal) => {
    const res = await apiRequest(
      API_ROUTES.catalog.items({ vendorId }),
      { signal }
    );
    setItems(res.items || []);
  }, []);

  const loadBudgets = useCallback(async (q, signal) => {
    const res = await apiRequest(API_ROUTES.catalog.budgets(q), { signal });
    budgetCacheRef.current.set(q, res.budgets || []);
    setBudgets(res.budgets || []);
  }, []);

  // 1. Static lookups on mount
  useEffect(() => {
    const controller = new AbortController();
    loadLookups(controller.signal).catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, [loadLookups]);

  // 2. Vendor-scoped catalog items only when selectedVendorId changes
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    loadItems(selectedVendorId, controller.signal)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selectedVendorId, loadItems]);

  // 3. Quarter-scoped budgets only when quarter changes (with cache)
  useEffect(() => {
    const controller = new AbortController();
    const cached = budgetCacheRef.current.get(quarter);
    if (cached) setBudgets(cached);
    loadBudgets(quarter, controller.signal).catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => controller.abort();
  }, [quarter, loadBudgets]);

  const handleAddVendor = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(API_ROUTES.catalog.vendors(), { method: 'POST', body: { name: newVendorName } });
      setNewVendorName('');
      await loadLookups();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(API_ROUTES.catalog.items(), { method: 'POST', body: newItem });
      setNewItem({ vendor_id: '', item_description: '', negotiated_unit_price: '' });
      await loadItems(selectedVendorId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleItem = async (item) => {
    setError('');
    try {
      await apiRequest(API_ROUTES.catalog.itemActive(item.id), {
        method: 'PATCH',
        body: { is_active: !item.is_active },
      });
      await loadItems(selectedVendorId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddDept = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(API_ROUTES.catalog.departments, { method: 'POST', body: { name: newDeptName } });
      setNewDeptName('');
      await Promise.all([loadLookups(), loadBudgets(quarter)]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpsertBudget = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(API_ROUTES.catalog.budgets(), {
        method: 'PUT',
        body: { ...budgetForm, fiscal_quarter: quarter },
      });
      setBudgetForm({ department_id: '', allocated_amount: '' });
      await loadBudgets(quarter);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box className="page-shell">
      <Typography variant="h1" sx={{ mb: '0.35rem' }}>
        Catalog & Quarterly Budgets
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: '1rem' }}>
        {isApprover
          ? 'Manage preferred vendors, negotiated item pricing, departments, and quarterly budget allocations.'
          : 'Browse preferred vendor negotiated pricing and view department quarterly budget headroom.'}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: '1rem' }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ mb: '1.25rem', overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_e, v) => setTab(v)}
          sx={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #D5CBBD' }}
        >
          <Tab value="catalog" label="Vendor Catalog" sx={{ fontWeight: 600 }} />
          <Tab value="budgets" label="Quarterly Budgets & Departments" sx={{ fontWeight: 600 }} />
        </Tabs>

        {loading && items.length === 0 && tab === 'catalog' ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: '3rem' }}>
            <CircularProgress />
          </Box>
        ) : tab === 'catalog' ? (
          <Box sx={{ p: '1.25rem' }}>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '0.75rem',
                mb: '1rem',
              }}
            >
              <TextField
                select
                size="small"
                label="Filter by Vendor"
                value={selectedVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                sx={{ minWidth: '14rem' }}
              >
                <MenuItem value="">All Vendors</MenuItem>
                {vendors.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    {v.name}
                  </MenuItem>
                ))}
              </TextField>

              {isApprover && (
                <Box component="form" onSubmit={handleAddVendor} sx={{ display: 'flex', gap: '0.5rem' }}>
                  <TextField
                    size="small"
                    required
                    label="New Vendor Name"
                    value={newVendorName}
                    onChange={(e) => setNewVendorName(e.target.value)}
                  />
                  <Button type="submit" variant="outlined" startIcon={<Icon name="fi-rr-plus" size="0.85rem" />}>
                    Add Vendor
                  </Button>
                </Box>
              )}
            </Box>

            {isApprover && (
              <Box
                component="form"
                onSubmit={handleAddItem}
                sx={{
                  p: '1rem',
                  mb: '1rem',
                  backgroundColor: '#FAF8F4',
                  borderRadius: '0.5rem',
                  border: '1px solid #D5CBBD',
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1.6fr 0.8fr auto' },
                  gap: '0.65rem',
                  alignItems: 'center',
                }}
              >
                <TextField
                  select
                  size="small"
                  required
                  label="Vendor"
                  value={newItem.vendor_id}
                  onChange={(e) => setNewItem({ ...newItem, vendor_id: e.target.value })}
                >
                  {vendors.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {v.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  size="small"
                  required
                  label="Negotiated Item Description"
                  value={newItem.item_description}
                  onChange={(e) => setNewItem({ ...newItem, item_description: e.target.value })}
                />
                <TextField
                  size="small"
                  required
                  type="number"
                  label="Unit Price (₹)"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={newItem.negotiated_unit_price}
                  onChange={(e) => setNewItem({ ...newItem, negotiated_unit_price: e.target.value })}
                />
                <Button type="submit" variant="contained" color="secondary" startIcon={<Icon name="fi-rr-plus" size="0.85rem" />}>
                  Add Item
                </Button>
              </Box>
            )}

            {isMobile ? (
              <Stack spacing="0.65rem">
                {items.map((item) => (
                  <Card key={item.id} sx={{ backgroundColor: '#FFFFFF' }}>
                    <CardContent sx={{ p: '0.875rem !important' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <Typography sx={{ fontWeight: 700 }}>{item.item_description}</Typography>
                        <Typography className="tabular-nums" sx={{ fontWeight: 700 }}>
                          {formatCurrency(item.negotiated_unit_price)}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: '0.45rem' }}>
                        {item.vendor_name}
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Chip
                          size="small"
                          label={item.is_active ? 'Active' : 'Inactive'}
                          sx={{
                            backgroundColor: item.is_active ? '#5F6B4E' : '#EFE8DD',
                            color: item.is_active ? '#FAF8F4' : '#545B61',
                            fontWeight: 600,
                          }}
                        />
                        {isApprover && (
                          <Button
                            size="small"
                            variant="outlined"
                            color={item.is_active ? 'error' : 'secondary'}
                            onClick={() => handleToggleItem(item)}
                          >
                            {item.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            ) : (
              <TableContainer sx={{ border: '1px solid #D5CBBD', borderRadius: '0.5rem', backgroundColor: '#FFFFFF' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Vendor</TableCell>
                      <TableCell>Preferred Item</TableCell>
                      <TableCell align="right">Negotiated Price</TableCell>
                      <TableCell>Status</TableCell>
                      {isApprover && <TableCell align="right">Action</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={isApprover ? 5 : 4} align="center">
                          No catalog items found.
                        </TableCell>
                      </TableRow>
                    )}
                    {items.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>{item.vendor_name}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{item.item_description}</TableCell>
                        <TableCell align="right" className="tabular-nums" sx={{ fontWeight: 700 }}>
                          {formatCurrency(item.negotiated_unit_price)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={item.is_active ? 'Active' : 'Inactive'}
                            sx={{
                              backgroundColor: item.is_active ? '#5F6B4E' : '#EFE8DD',
                              color: item.is_active ? '#FAF8F4' : '#545B61',
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>
                        {isApprover && (
                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              color={item.is_active ? 'error' : 'secondary'}
                              onClick={() => handleToggleItem(item)}
                            >
                              {item.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        ) : (
          <Box sx={{ p: '1.25rem' }}>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '0.75rem',
                mb: '1rem',
              }}
            >
              <TextField
                select
                size="small"
                label="Fiscal Quarter"
                value={quarter}
                onChange={(e) => setQuarter(e.target.value)}
                sx={{ minWidth: '10rem' }}
              >
                {getQuarterOptions().map((q) => (
                  <MenuItem key={q} value={q}>
                    {q}
                  </MenuItem>
                ))}
              </TextField>

              {isApprover && (
                <Box component="form" onSubmit={handleAddDept} sx={{ display: 'flex', gap: '0.5rem' }}>
                  <TextField
                    size="small"
                    required
                    label="New Department"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                  />
                  <Button type="submit" variant="outlined" startIcon={<Icon name="fi-rr-plus" size="0.85rem" />}>
                    Add Department
                  </Button>
                </Box>
              )}
            </Box>

            {isApprover && (
              <Box
                component="form"
                onSubmit={handleUpsertBudget}
                sx={{
                  p: '1rem',
                  mb: '1rem',
                  backgroundColor: '#FAF8F4',
                  borderRadius: '0.5rem',
                  border: '1px solid #D5CBBD',
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr auto' },
                  gap: '0.65rem',
                  alignItems: 'center',
                }}
              >
                <TextField
                  select
                  size="small"
                  required
                  label="Department"
                  value={budgetForm.department_id}
                  onChange={(e) => setBudgetForm({ ...budgetForm, department_id: e.target.value })}
                >
                  {departments.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  size="small"
                  required
                  type="number"
                  label={`Allocation for ${quarter} (₹)`}
                  inputProps={{ min: 0, step: '0.01' }}
                  value={budgetForm.allocated_amount}
                  onChange={(e) => setBudgetForm({ ...budgetForm, allocated_amount: e.target.value })}
                />
                <Button type="submit" variant="contained" color="secondary">
                  Save Allocation
                </Button>
              </Box>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' },
                gap: '0.875rem',
              }}
            >
              {budgets.map((b) => {
                const alloc = Number(b.allocated_amount || 0);
                const util = Number(b.utilized_amount || 0);
                const remaining = alloc - util;
                const pct = alloc > 0 ? Math.min(100, Math.round((util / alloc) * 100)) : 0;
                const over = alloc > 0 && util > alloc;
                return (
                  <Card key={b.department_id} sx={{ backgroundColor: '#FFFFFF' }}>
                    <CardContent sx={{ p: '1rem !important' }}>
                      <Typography sx={{ fontWeight: 700, mb: '0.35rem' }}>{b.department_name}</Typography>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: '0.5rem',
                          borderRadius: '0.25rem',
                          mb: '0.5rem',
                          backgroundColor: '#EFE8DD',
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: over ? '#DC2626' : '#5F6B4E',
                          },
                        }}
                      />
                      <Typography variant="body2" className="tabular-nums">
                        Allocated: <strong>{formatCurrency(alloc)}</strong>
                      </Typography>
                      <Typography variant="body2" className="tabular-nums">
                        Utilized: <strong>{formatCurrency(util)}</strong>
                      </Typography>
                      <Typography
                        variant="caption"
                        className="tabular-nums"
                        sx={{ fontWeight: 700, color: remaining < 0 ? '#DC2626' : '#5F6B4E' }}
                      >
                        Remaining: {formatCurrency(remaining)}
                      </Typography>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
