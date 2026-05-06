import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, IconButton, Chip, Avatar,
  Tooltip, Alert, CircularProgress, TextField, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Select, MenuItem, FormControl, InputLabel, Tab, Tabs
} from '@mui/material';
import {
  Delete, Block, CheckCircle, Search, AdminPanelSettings,
  Person, Storage, History
} from '@mui/icons-material';
import { adminApi } from '../services/api';
import Layout from '../components/shared/Layout';
import { format } from 'date-fns';

const formatBytes = (b) => {
  if (!b) return '0 B';
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

const AdminPage = () => {
  const [tab, setTab] = useState(0);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalLogs, setTotalLogs] = useState(0);
  const [search, setSearch] = useState('');

  const [roleDialogUser, setRoleDialogUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('USER');
  const [deleteDialogUser, setDeleteDialogUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (tab === 0) loadUsers();
    else loadLogs();
  }, [tab, page, rowsPerPage]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({ page, size: rowsPerPage });
      setUsers(res.data.content || []);
      setTotalUsers(res.data.totalElements || 0);
    } catch { setError('Failed to load users'); }
    finally { setLoading(false); }
  };

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getLogs({ page, size: rowsPerPage });
      setLogs(res.data.content || []);
      setTotalLogs(res.data.totalElements || 0);
    } catch { setError('Failed to load activity logs'); }
    finally { setLoading(false); }
  };

  const handleToggleStatus = async (userId) => {
    try {
      const res = await adminApi.toggleStatus(userId);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, enabled: res.data.enabled } : u));
    } catch { setError('Failed to update user status'); }
  };

  const handleUpdateRole = async () => {
    if (!roleDialogUser) return;
    setActionLoading(true);
    try {
      await adminApi.updateRole(roleDialogUser.id, selectedRole);
      setUsers(prev => prev.map(u => u.id === roleDialogUser.id ? { ...u, role: selectedRole } : u));
      setRoleDialogUser(null);
    } catch { setError('Failed to update role'); }
    finally { setActionLoading(false); }
  };

  const handleDeleteUser = async () => {
    if (!deleteDialogUser) return;
    setActionLoading(true);
    try {
      await adminApi.deleteUser(deleteDialogUser.id);
      setUsers(prev => prev.filter(u => u.id !== deleteDialogUser.id));
      setDeleteDialogUser(null);
    } catch { setError('Failed to delete user'); }
    finally { setActionLoading(false); }
  };

  const filteredUsers = users.filter(u =>
    !search || u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <Box mb={3}>
        <Typography variant="h5" fontWeight={700} display="flex" alignItems="center" gap={1}>
          <AdminPanelSettings color="primary" /> Admin Panel
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage users, files, and system activity
        </Typography>
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}

      <Paper variant="outlined" sx={{ borderRadius: 2 }}>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }}
          sx={{ borderBottom: '1px solid', borderColor: 'divider', px: 2, pt: 1 }}>
          <Tab label={`Users (${totalUsers})`} icon={<Person />} iconPosition="start" />
          <Tab label="Activity Logs" icon={<History />} iconPosition="start" />
        </Tabs>

        <Box p={2}>
          {tab === 0 && (
            <>
              <TextField
                placeholder="Search users…" value={search} onChange={(e) => setSearch(e.target.value)}
                size="small" sx={{ mb: 2, width: 300 }}
                InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
              />

              {loading ? (
                <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ '& th': { fontWeight: 700, backgroundColor: 'grey.50' } }}>
                        <TableCell>User</TableCell>
                        <TableCell>Email</TableCell>
                        <TableCell>Role</TableCell>
                        <TableCell>Files</TableCell>
                        <TableCell>Storage</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Joined</TableCell>
                        <TableCell align="center">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredUsers.map((u) => (
                        <TableRow key={u.id} hover>
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={1}>
                              <Avatar sx={{ width: 30, height: 30, fontSize: 13, bgcolor: 'primary.main' }}>
                                {u.username.charAt(0).toUpperCase()}
                              </Avatar>
                              <Typography variant="body2" fontWeight={500}>{u.username}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell><Typography variant="body2">{u.email}</Typography></TableCell>
                          <TableCell>
                            <Chip
                              label={u.role} size="small"
                              color={u.role === 'ADMIN' ? 'secondary' : 'default'}
                              variant="outlined" />
                          </TableCell>
                          <TableCell>{u.fileCount}</TableCell>
                          <TableCell>{formatBytes(u.totalStorageUsed)}</TableCell>
                          <TableCell>
                            <Chip
                              label={u.enabled ? 'Active' : 'Blocked'}
                              size="small"
                              color={u.enabled ? 'success' : 'error'} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">
                              {u.createdAt ? format(new Date(u.createdAt), 'MMM d, yyyy') : '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Tooltip title={u.enabled ? 'Block user' : 'Unblock user'}>
                              <IconButton size="small" onClick={() => handleToggleStatus(u.id)}>
                                {u.enabled ? <Block fontSize="small" color="warning" /> : <CheckCircle fontSize="small" color="success" />}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Change role">
                              <IconButton size="small" onClick={() => { setRoleDialogUser(u); setSelectedRole(u.role); }}>
                                <AdminPanelSettings fontSize="small" color="primary" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete user">
                              <IconButton size="small" color="error" onClick={() => setDeleteDialogUser(u)}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
              <TablePagination
                component="div" count={totalUsers} page={page} rowsPerPage={rowsPerPage}
                onPageChange={(_, p) => setPage(p)}
                onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value)); setPage(0); }}
                rowsPerPageOptions={[5, 10, 25, 50]} />
            </>
          )}

          {tab === 1 && (
            loading ? (
              <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
            ) : (
              <>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ '& th': { fontWeight: 700, backgroundColor: 'grey.50' } }}>
                        <TableCell>User</TableCell>
                        <TableCell>Action</TableCell>
                        <TableCell>Resource</TableCell>
                        <TableCell>Details</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} hover>
                          <TableCell>
                            <Typography variant="body2">{log.user?.username || 'System'}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={log.action} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">{log.resourceType} #{log.resourceId}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">{log.details}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={log.success ? 'OK' : 'FAIL'} size="small"
                              color={log.success ? 'success' : 'error'} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">
                              {log.createdAt ? format(new Date(log.createdAt), 'MMM d, HH:mm:ss') : '—'}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div" count={totalLogs} page={page} rowsPerPage={rowsPerPage}
                  onPageChange={(_, p) => setPage(p)}
                  onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value)); setPage(0); }}
                  rowsPerPageOptions={[10, 25, 50, 100]} />
              </>
            )
          )}
        </Box>
      </Paper>

      {/* Role Dialog */}
      <Dialog open={!!roleDialogUser} onClose={() => setRoleDialogUser(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Change Role — {roleDialogUser?.username}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Role</InputLabel>
            <Select value={selectedRole} label="Role" onChange={(e) => setSelectedRole(e.target.value)}>
              <MenuItem value="USER">User</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setRoleDialogUser(null)} variant="outlined">Cancel</Button>
          <Button onClick={handleUpdateRole} variant="contained" disabled={actionLoading}>
            {actionLoading ? <CircularProgress size={20} /> : 'Update Role'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={!!deleteDialogUser} onClose={() => setDeleteDialogUser(null)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700} color="error">Delete User?</DialogTitle>
        <DialogContent>
          <Typography>
            Permanently delete <strong>{deleteDialogUser?.username}</strong>? All their files and data will be lost.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setDeleteDialogUser(null)} variant="outlined">Cancel</Button>
          <Button onClick={handleDeleteUser} variant="contained" color="error" disabled={actionLoading}>
            {actionLoading ? <CircularProgress size={20} /> : 'Delete User'}
          </Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
};

export default AdminPage;
