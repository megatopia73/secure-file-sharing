import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import {
  Box, Card, CardContent, Typography, Button, LinearProgress,
  List, ListItem, ListItemIcon, ListItemText, ListItemSecondaryAction,
  IconButton, Chip, Alert, Paper
} from '@mui/material';
import {
  CloudUpload, InsertDriveFile, PictureAsPdf, Image,
  CheckCircle, Error, Delete, ArrowBack
} from '@mui/icons-material';
import { fileApi } from '../services/api';
import Layout from '../components/shared/Layout';

const ALLOWED_TYPES = {
  'application/pdf': { icon: <PictureAsPdf color="error" />, label: 'PDF' },
  'application/msword': { icon: <InsertDriveFile color="primary" />, label: 'DOC' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: <InsertDriveFile color="primary" />, label: 'DOCX' },
  'image/jpeg': { icon: <Image color="success" />, label: 'JPEG' },
  'image/png': { icon: <Image color="success" />, label: 'PNG' },
  'image/gif': { icon: <Image color="success" />, label: 'GIF' },
  'text/plain': { icon: <InsertDriveFile />, label: 'TXT' },
  'application/zip': { icon: <InsertDriveFile color="warning" />, label: 'ZIP' },
};

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileUploadPage = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [globalError, setGlobalError] = useState('');

  const onDrop = useCallback((accepted, rejected) => {
    const newFiles = accepted.map(f => ({
      file: f, id: Math.random().toString(36).slice(2),
      progress: 0, status: 'pending', error: null
    }));
    setFiles(prev => [...prev, ...newFiles]);

    if (rejected.length > 0) {
      setGlobalError(`${rejected.length} file(s) rejected — check type and size limits.`);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: Object.keys(ALLOWED_TYPES).reduce((acc, t) => ({ ...acc, [t]: [] }), {}),
    maxSize: 50 * 1024 * 1024,
    multiple: true,
  });

  const removeFile = (id) => setFiles(prev => prev.filter(f => f.id !== id));

  const uploadAll = async () => {
    const pending = files.filter(f => f.status === 'pending');
    if (!pending.length) return;
    setUploading(true);
    setGlobalError('');

    for (const item of pending) {
      setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'uploading' } : f));
      try {
        const formData = new FormData();
        formData.append('file', item.file);
        await fileApi.upload(formData, (progress) => {
          setFiles(prev => prev.map(f => f.id === item.id ? { ...f, progress } : f));
        });
        setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'done', progress: 100 } : f));
      } catch (err) {
        const msg = err.response?.data?.message || 'Upload failed';
        setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'error', error: msg } : f));
      }
    }
    setUploading(false);
  };

  const allDone = files.length > 0 && files.every(f => f.status === 'done');

  return (
    <Layout>
      <Box maxWidth={720} mx="auto">
        <Box display="flex" alignItems="center" gap={1} mb={3}>
          <IconButton onClick={() => navigate('/dashboard')}><ArrowBack /></IconButton>
          <Typography variant="h5" fontWeight={700}>Upload Files</Typography>
        </Box>

        {globalError && <Alert severity="warning" onClose={() => setGlobalError('')} sx={{ mb: 2 }}>{globalError}</Alert>}

        {/* Drop Zone */}
        <Paper
          {...getRootProps()}
          elevation={0}
          sx={{
            border: '2px dashed', borderColor: isDragActive ? 'primary.main' : 'divider',
            borderRadius: 3, p: 6, textAlign: 'center', cursor: 'pointer', mb: 3,
            backgroundColor: isDragActive ? 'rgba(102,126,234,0.05)' : 'background.paper',
            transition: 'all 0.2s ease',
            '&:hover': { borderColor: 'primary.main', backgroundColor: 'rgba(102,126,234,0.03)' }
          }}>
          <input {...getInputProps()} />
          <CloudUpload sx={{ fontSize: 64, color: isDragActive ? 'primary.main' : 'text.disabled', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            {isDragActive ? 'Drop files here…' : 'Drag & drop files here'}
          </Typography>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            or click to browse your files
          </Typography>
          <Box mt={2} display="flex" flexWrap="wrap" gap={0.5} justifyContent="center">
            {Object.values(ALLOWED_TYPES).map(t => (
              <Chip key={t.label} label={t.label} size="small" variant="outlined" />
            ))}
          </Box>
          <Typography variant="caption" color="text.disabled" display="block" mt={1}>
            Maximum file size: 50 MB
          </Typography>
        </Paper>

        {/* File List */}
        {files.length > 0 && (
          <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
            <List disablePadding>
              {files.map((item, idx) => {
                const typeInfo = ALLOWED_TYPES[item.file.type] || { icon: <InsertDriveFile />, label: 'FILE' };
                return (
                  <React.Fragment key={item.id}>
                    {idx > 0 && <Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}
                    <ListItem sx={{ py: 1.5 }}>
                      <ListItemIcon sx={{ minWidth: 40 }}>{typeInfo.icon}</ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography variant="body2" fontWeight={500} noWrap sx={{ maxWidth: 320 }}>
                            {item.file.name}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Typography variant="caption" color="text.secondary">
                              {formatSize(item.file.size)} · {typeInfo.label}
                            </Typography>
                            {item.status === 'uploading' && (
                              <LinearProgress variant="determinate" value={item.progress} sx={{ mt: 0.5, height: 4, borderRadius: 2 }} />
                            )}
                            {item.status === 'error' && (
                              <Typography variant="caption" color="error.main" display="block">{item.error}</Typography>
                            )}
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        {item.status === 'done' && <CheckCircle color="success" />}
                        {item.status === 'error' && <Error color="error" />}
                        {(item.status === 'pending') && (
                          <IconButton size="small" onClick={() => removeFile(item.id)} disabled={uploading}>
                            <Delete fontSize="small" />
                          </IconButton>
                        )}
                        {item.status === 'uploading' && (
                          <Typography variant="caption" color="primary">{item.progress}%</Typography>
                        )}
                      </ListItemSecondaryAction>
                    </ListItem>
                  </React.Fragment>
                );
              })}
            </List>
          </Card>
        )}

        {/* Actions */}
        <Box display="flex" gap={2}>
          {!allDone ? (
            <Button
              variant="contained" size="large" startIcon={<CloudUpload />}
              onClick={uploadAll} disabled={!files.filter(f => f.status === 'pending').length || uploading}
              sx={{ background: 'linear-gradient(135deg,#667eea,#764ba2)', px: 4 }}>
              {uploading ? 'Uploading…' : `Upload ${files.filter(f => f.status === 'pending').length} File(s)`}
            </Button>
          ) : (
            <Button variant="contained" color="success" onClick={() => navigate('/dashboard')} sx={{ px: 4 }}>
              Done — Go to Dashboard
            </Button>
          )}
          <Button variant="outlined" onClick={() => setFiles([])} disabled={uploading}>
            Clear All
          </Button>
        </Box>
      </Box>
    </Layout>
  );
};

export default FileUploadPage;
