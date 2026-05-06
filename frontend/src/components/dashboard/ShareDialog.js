import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Switch, FormControlLabel, Typography, Box, Divider,
  List, ListItem, ListItemText, ListItemSecondaryAction, IconButton,
  Chip, Alert, CircularProgress, Tooltip, InputAdornment
} from '@mui/material';
import { ContentCopy, Delete, Link, Email, Check } from '@mui/icons-material';
import { fileApi } from '../../services/api';
import { format } from 'date-fns';

const ShareDialog = ({ open, onClose, file }) => {
  const [form, setForm] = useState({
    sharedEmail: '', expiryHours: 24, maxDownloads: '', isPublic: true
  });
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (open && file) loadShares();
  }, [open, file]);

  const loadShares = async () => {
    setLoading(true);
    try {
      const res = await fileApi.getShares(file.id);
      setShares(res.data);
    } catch { setShares([]); }
    finally { setLoading(false); }
  };

  const handleCreate = async () => {
    setCreating(true); setError('');
    try {
      await fileApi.share({
        fileId: file.id,
        sharedEmail: form.sharedEmail || null,
        expiryHours: form.expiryHours ? parseInt(form.expiryHours) : null,
        maxDownloads: form.maxDownloads ? parseInt(form.maxDownloads) : null,
        isPublic: form.isPublic,
      });
      setForm({ sharedEmail: '', expiryHours: 24, maxDownloads: '', isPublic: true });
      loadShares();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create share link');
    } finally { setCreating(false); }
  };

  const handleRevoke = async (shareId) => {
    try {
      await fileApi.revokeShare(shareId);
      setShares(prev => prev.map(s => s.id === shareId ? { ...s, active: false } : s));
    } catch { /* silent */ }
  };

  const copyLink = (link, id) => {
    navigator.clipboard.writeText(link);
    setCopied(id);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Box display="flex" alignItems="center" gap={1}>
          <Link color="primary" />
          <Box>
            <Typography variant="h6" fontWeight={700}>Share File</Typography>
            <Typography variant="caption" color="text.secondary">{file?.originalName}</Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Typography variant="subtitle2" fontWeight={600} gutterBottom>Create Share Link</Typography>

        <TextField fullWidth label="Share with email (optional)" name="sharedEmail"
          value={form.sharedEmail} onChange={(e) => setForm({ ...form, sharedEmail: e.target.value })}
          size="small" margin="dense" type="email"
          InputProps={{ startAdornment: <InputAdornment position="start"><Email fontSize="small" /></InputAdornment> }} />

        <Box display="flex" gap={2} mt={1}>
          <TextField label="Expires in (hours)" type="number" size="small"
            value={form.expiryHours} onChange={(e) => setForm({ ...form, expiryHours: e.target.value })}
            inputProps={{ min: 1, max: 8760 }} sx={{ flex: 1 }} />
          <TextField label="Max downloads" type="number" size="small"
            value={form.maxDownloads} onChange={(e) => setForm({ ...form, maxDownloads: e.target.value })}
            inputProps={{ min: 1 }} placeholder="Unlimited" sx={{ flex: 1 }} />
        </Box>

        <FormControlLabel
          control={<Switch checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />}
          label={<Typography variant="body2">Public link (no login required)</Typography>}
          sx={{ mt: 1 }} />

        <Button fullWidth variant="contained" onClick={handleCreate} disabled={creating}
          startIcon={creating ? <CircularProgress size={16} /> : <Link />}
          sx={{ mt: 2, background: 'linear-gradient(135deg,#667eea,#764ba2)' }}>
          {creating ? 'Creating…' : 'Generate Share Link'}
        </Button>

        {shares.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" fontWeight={600} gutterBottom>
              Active Share Links ({shares.filter(s => s.active).length})
            </Typography>

            {loading ? <CircularProgress size={24} /> : (
              <List dense disablePadding>
                {shares.map((share) => (
                  <ListItem key={share.id} disablePadding
                    sx={{ mb: 1, p: 1.5, border: '1px solid', borderColor: 'divider',
                          borderRadius: 2, opacity: share.active ? 1 : 0.5 }}>
                    <ListItemText
                      primary={
                        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                          <Typography variant="caption" sx={{
                            fontFamily: 'monospace', fontSize: 11,
                            maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                          }}>
                            {share.shareLink}
                          </Typography>
                          {!share.active && <Chip label="Revoked" size="small" color="error" />}
                        </Box>
                      }
                      secondary={
                        <Box display="flex" gap={1} mt={0.5} flexWrap="wrap">
                          {share.expiresAt && (
                            <Chip label={`Expires ${format(new Date(share.expiresAt), 'MMM d, HH:mm')}`}
                              size="small" variant="outlined" />
                          )}
                          <Chip label={`${share.downloadCount} downloads`} size="small" variant="outlined" />
                          {share.sharedEmail && <Chip label={share.sharedEmail} size="small" variant="outlined" icon={<Email />} />}
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title={copied === share.id ? 'Copied!' : 'Copy link'}>
                        <IconButton size="small" onClick={() => copyLink(share.shareLink, share.id)}
                          disabled={!share.active}>
                          {copied === share.id ? <Check color="success" /> : <ContentCopy fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      {share.active && (
                        <Tooltip title="Revoke">
                          <IconButton size="small" color="error" onClick={() => handleRevoke(share.id)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ShareDialog;
