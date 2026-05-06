import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Typography, TextField, Button, InputAdornment,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, Pagination, Select, MenuItem,
  FormControl, InputLabel, Skeleton, Paper
} from '@mui/material';
import {
  Search, CloudUpload, Folder, Storage, Share
} from '@mui/icons-material';
import { fileApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/shared/Layout';
import FileCard from '../components/dashboard/FileCard';
import ShareDialog from '../components/dashboard/ShareDialog';

const StatCard = ({ icon, label, value, color }) => (
  <Paper elevation={0} variant="outlined" sx={{ borderRadius: 2, p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
    <Box sx={{
      width: 48, height: 48, borderRadius: 2, display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: `${color}18`
    }}>
      {React.cloneElement(icon, { sx: { color, fontSize: 24 } })}
    </Box>
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="h6" fontWeight={700}>{value}</Typography>
    </Box>
  </Paper>
);

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [totalFiles, setTotalFiles] = useState(0);
  const [totalStorage, setTotalStorage] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [shareTarget, setShareTarget] = useState(null);

  const loadFiles = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fileApi.list({ query: query || undefined, page: page - 1, size: pageSize });
      const data = res.data;
      setFiles(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalFiles(data.totalElements || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load files');
    } finally { setLoading(false); }
  }, [query, page, pageSize]);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  const handleSearch = (e) => {
    setQuery(e.target.value);
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fileApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      loadFiles();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    } finally { setDeleting(false); }
  };

  const formatStorage = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  return (
    <Layout>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Welcome back, {user?.firstName || user?.username} 👋
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your files securely
          </Typography>
        </Box>
        <Button
          variant="contained" startIcon={<CloudUpload />}
          onClick={() => navigate('/upload')}
          sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)', px: 3 }}>
          Upload File
        </Button>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={4}>
          <StatCard icon={<Folder />} label="Total Files" value={totalFiles} color="#667eea" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard icon={<Storage />} label="Storage Used" value={formatStorage(user?.totalStorageUsed)} color="#f093fb" />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard icon={<Share />} label="Shared Files" value="—" color="#4facfe" />
        </Grid>
      </Grid>

      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>{error}</Alert>}

      {/* Search & Filter Bar */}
      <Box display="flex" gap={2} mb={3} flexWrap="wrap" alignItems="center">
        <TextField
          placeholder="Search files…" value={query} onChange={handleSearch}
          size="small" sx={{ flex: 1, minWidth: 200 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
        />
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Per page</InputLabel>
          <Select value={pageSize} label="Per page" onChange={(e) => { setPageSize(e.target.value); setPage(1); }}>
            {[6, 12, 24, 48].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
          </Select>
        </FormControl>
      </Box>

      {/* File Grid */}
      {loading ? (
        <Grid container spacing={2}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={i}>
              <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      ) : files.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Folder sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {query ? 'No files match your search' : 'No files yet'}
          </Typography>
          <Typography variant="body2" color="text.disabled" gutterBottom>
            {query ? 'Try a different keyword' : 'Upload your first file to get started'}
          </Typography>
          {!query && (
            <Button variant="contained" startIcon={<CloudUpload />} onClick={() => navigate('/upload')}
              sx={{ mt: 2, background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
              Upload File
            </Button>
          )}
        </Box>
      ) : (
        <>
          <Grid container spacing={2}>
            {files.map(file => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={file.id}>
                <FileCard
                  file={file}
                  onDelete={(f) => setDeleteTarget(f)}
                  onShare={(f) => setShareTarget(f)}
                />
              </Grid>
            ))}
          </Grid>

          {totalPages > 1 && (
            <Box display="flex" justifyContent="center" mt={4}>
              <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)}
                color="primary" shape="rounded" />
            </Box>
          )}
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle fontWeight={700}>Delete File?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deleteTarget?.originalName}</strong>?
            This action cannot be undone and all share links will be invalidated.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setDeleteTarget(null)} variant="outlined">Cancel</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={deleting}>
            {deleting ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Share Dialog */}
      {shareTarget && (
        <ShareDialog
          open={!!shareTarget}
          onClose={() => setShareTarget(null)}
          file={shareTarget}
        />
      )}
    </Layout>
  );
};

export default DashboardPage;
