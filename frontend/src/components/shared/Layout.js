import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, IconButton, Button, Box, Drawer,
  List, ListItem, ListItemIcon, ListItemText, Avatar, Menu,
  MenuItem, Divider, Tooltip, Badge
} from '@mui/material';
import {
  Dashboard, CloudUpload, Share, AdminPanelSettings,
  Logout, Person, Menu as MenuIcon, FolderShared,
  History, ChevronRight
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';

const DRAWER_WIDTH = 240;

const navItems = [
  { label: 'Dashboard', icon: <Dashboard />, path: '/dashboard', roles: ['USER', 'ADMIN'] },
  { label: 'My Files', icon: <FolderShared />, path: '/dashboard', roles: ['USER', 'ADMIN'] },
  { label: 'Shared With Me', icon: <Share />, path: '/shared', roles: ['USER', 'ADMIN'] },
  { label: 'Activity Logs', icon: <History />, path: '/logs', roles: ['USER', 'ADMIN'] },
  { label: 'Admin Panel', icon: <AdminPanelSettings />, path: '/admin', roles: ['ADMIN'] },
];

const Layout = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleLogout = () => { logout(); navigate('/login'); };

  const filteredNav = navItems.filter(item =>
    item.roles.includes(user?.role || 'USER')
  );

  const Sidebar = () => (
    <Box sx={{ width: DRAWER_WIDTH }}>
      <Box sx={{
        p: 2, background: 'linear-gradient(135deg, #667eea, #764ba2)',
        display: 'flex', alignItems: 'center', gap: 1
      }}>
        <FolderShared sx={{ color: 'white', fontSize: 28 }} />
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="white" lineHeight={1.2}>
            SecureShare
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            File Management
          </Typography>
        </Box>
      </Box>
      <List sx={{ pt: 1 }}>
        {filteredNav.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItem
              key={item.label}
              component={Link} to={item.path}
              onClick={() => setDrawerOpen(false)}
              sx={{
                borderRadius: 2, mx: 1, mb: 0.5, width: 'auto',
                backgroundColor: active ? 'rgba(102,126,234,0.12)' : 'transparent',
                color: active ? 'primary.main' : 'text.primary',
                '&:hover': { backgroundColor: 'rgba(102,126,234,0.08)' }
              }}>
              <ListItemIcon sx={{ color: active ? 'primary.main' : 'text.secondary', minWidth: 36 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 600 : 400 }} />
              {active && <ChevronRight fontSize="small" color="primary" />}
            </ListItem>
          );
        })}
      </List>
      <Divider sx={{ mt: 'auto' }} />
      <Box p={2}>
        <Typography variant="caption" color="text.disabled" display="block" textAlign="center">
          by Ronit Sharma
        </Typography>
        <Typography variant="caption" color="text.disabled" display="block" textAlign="center">
          Vivek Jaglan, Vidhan Tyagi
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Desktop Drawer */}
      <Drawer variant="permanent" sx={{
        display: { xs: 'none', md: 'block' },
        width: DRAWER_WIDTH, flexShrink: 0,
        '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', borderRight: '1px solid', borderColor: 'divider' }
      }}>
        <Sidebar />
      </Drawer>

      {/* Mobile Drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} sx={{ display: { md: 'none' } }}>
        <Sidebar />
      </Drawer>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
          <Toolbar>
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ display: { md: 'none' }, mr: 1 }}>
              <MenuIcon />
            </IconButton>

            <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }}>
              Secure File Sharing System
            </Typography>

            <Box display="flex" alignItems="center" gap={1}>
              <Tooltip title="Upload File">
                <Button
                  variant="contained" startIcon={<CloudUpload />}
                  onClick={() => navigate('/upload')}
                  sx={{ background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        display: { xs: 'none', sm: 'flex' } }}>
                  Upload
                </Button>
              </Tooltip>

              <Tooltip title={user?.username}>
                <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
                  <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontSize: 14 }}>
                    {user?.username?.charAt(0).toUpperCase()}
                  </Avatar>
                </IconButton>
              </Tooltip>

              <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
                <MenuItem disabled>
                  <Box>
                    <Typography variant="subtitle2">{user?.username}</Typography>
                    <Typography variant="caption" color="text.secondary">{user?.role}</Typography>
                  </Box>
                </MenuItem>
                <Divider />
                <MenuItem onClick={() => { navigate('/profile'); setAnchorEl(null); }}>
                  <Person fontSize="small" sx={{ mr: 1 }} /> Profile
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                  <Logout fontSize="small" sx={{ mr: 1 }} /> Sign Out
                </MenuItem>
              </Menu>
            </Box>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, p: 3, backgroundColor: '#f8f9fa' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default Layout;
