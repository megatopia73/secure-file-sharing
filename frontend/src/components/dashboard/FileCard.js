import React, { useState } from 'react';
import {
  Card, CardContent, CardActions, Typography, IconButton, Box,
  Chip, Tooltip, Menu, MenuItem, ListItemIcon
} from '@mui/material';
import {
  MoreVert, Download, Share, Delete, Visibility,
  PictureAsPdf, Image, InsertDriveFile, Description
} from '@mui/icons-material';
import { format } from 'date-fns';
import { fileApi } from '../../services/api';

const typeIcon = (contentType) => {
  if (!contentType) return <InsertDriveFile />;
  if (contentType.includes('pdf')) return <PictureAsPdf sx={{ color: '#d32f2f' }} />;
  if (contentType.includes('image')) return <Image sx={{ color: '#388e3c' }} />;
  if (contentType.includes('word') || contentType.includes('document')) return <Description sx={{ color: '#1565c0' }} />;
  return <InsertDriveFile />;
};

const typeColor = (contentType) => {
  if (!contentType) return 'default';
  if (contentType.includes('pdf')) return 'error';
  if (contentType.includes('image')) return 'success';
  if (contentType.includes('word') || contentType.includes('document')) return 'primary';
  return 'default';
};

const typeLabel = (contentType) => {
  if (!contentType) return 'FILE';
  if (contentType.includes('pdf')) return 'PDF';
  if (contentType.includes('image')) return contentType.split('/')[1].toUpperCase();
  if (contentType.includes('wordprocessingml')) return 'DOCX';
  if (contentType.includes('msword')) return 'DOC';
  if (contentType.includes('plain')) return 'TXT';
  if (contentType.includes('zip')) return 'ZIP';
  return contentType.split('/')[1]?.toUpperCase() || 'FILE';
};

const FileCard = ({ file, onDelete, onShare }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fileApi.download(file.id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = file.originalName;
      a.click(); window.URL.revokeObjectURL(url);
    } catch { /* silent */ }
    finally { setDownloading(false); }
  };

  const handlePreview = async () => {
    try {
      const res = await fileApi.preview(file.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: file.contentType }));
      window.open(url, '_blank');
    } catch { /* silent */ }
  };

  return (
    <Card variant="outlined" sx={{
      borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column',
      transition: 'box-shadow 0.2s, transform 0.2s',
      '&:hover': { boxShadow: '0 4px 20px rgba(0,0,0,0.1)', transform: 'translateY(-2px)' }
    }}>
      <CardContent sx={{ flex: 1, pb: 1 }}>
        <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={1}>
          <Box sx={{ fontSize: 36, lineHeight: 1 }}>{typeIcon(file.contentType)}</Box>
          <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)}>
            <MoreVert fontSize="small" />
          </IconButton>
        </Box>

        <Tooltip title={file.originalName}>
          <Typography variant="subtitle2" fontWeight={600} gutterBottom
            sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.originalName}
          </Typography>
        </Tooltip>

        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
          <Chip label={typeLabel(file.contentType)} size="small" color={typeColor(file.contentType)} variant="outlined" />
          <Typography variant="caption" color="text.secondary">{file.sizeFormatted}</Typography>
        </Box>

        <Typography variant="caption" color="text.disabled" display="block" mt={1}>
          {file.uploadedAt ? format(new Date(file.uploadedAt), 'MMM d, yyyy · HH:mm') : 'Unknown date'}
        </Typography>
      </CardContent>

      <CardActions sx={{ px: 2, pb: 1.5, pt: 0 }}>
        <Tooltip title="Download">
          <IconButton size="small" onClick={handleDownload} disabled={downloading} color="primary">
            <Download fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Preview">
          <IconButton size="small" onClick={handlePreview} color="default">
            <Visibility fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Share">
          <IconButton size="small" onClick={() => onShare(file)} color="secondary">
            <Share fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton size="small" onClick={() => onDelete(file)} color="error" sx={{ ml: 'auto' }}>
            <Delete fontSize="small" />
          </IconButton>
        </Tooltip>
      </CardActions>

      <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
        <MenuItem onClick={() => { handleDownload(); setAnchorEl(null); }}>
          <ListItemIcon><Download fontSize="small" /></ListItemIcon> Download
        </MenuItem>
        <MenuItem onClick={() => { handlePreview(); setAnchorEl(null); }}>
          <ListItemIcon><Visibility fontSize="small" /></ListItemIcon> Preview
        </MenuItem>
        <MenuItem onClick={() => { onShare(file); setAnchorEl(null); }}>
          <ListItemIcon><Share fontSize="small" /></ListItemIcon> Share
        </MenuItem>
        <MenuItem onClick={() => { onDelete(file); setAnchorEl(null); }} sx={{ color: 'error.main' }}>
          <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon> Delete
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default FileCard;
