// src/components/Header.tsx
import React, { useState, useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // Import the translation hook
import { useAuth } from '../context/AuthContext';
import { ColorModeContext } from '../theme/theme';

// --- Material-UI Imports ---
import {
    Box,
    Typography,
    IconButton,
    Badge,
    Menu,
    MenuItem,
    Avatar,
    Divider,
    Tooltip,
    useTheme,
    Button
} from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language'; // Icon for the new menu

// --- MUI Icons ---
import { 
    NotificationsOutlined, 
    SettingsOutlined, 
    PersonOutlined, 
    ExpandMore,
    LightModeOutlined,
    DarkModeOutlined
} from '@mui/icons-material';


const Header: React.FC = () => {
    const { user, userProfile, logout, notifications, markNotificationAsRead, markAllNotificationsAsRead } = useAuth();
    const navigate = useNavigate();
    const theme = useTheme();
    const colorMode = useContext(ColorModeContext);
    const { i18n } = useTranslation(); // Get the i18n instance

    const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
    const [notificationMenuAnchor, setNotificationMenuAnchor] = useState<null | HTMLElement>(null);
    const [languageMenuAnchor, setLanguageMenuAnchor] = useState<null | HTMLElement>(null);

    const unreadCount = notifications.filter(n => !n.isRead).length;
    const displayName = userProfile?.nameAr || user?.displayName || 'المستخدم';

    const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => setUserMenuAnchor(event.currentTarget);
    const handleUserMenuClose = () => setUserMenuAnchor(null);

    const handleNotificationMenuOpen = (event: React.MouseEvent<HTMLElement>) => setNotificationMenuAnchor(event.currentTarget);
    const handleNotificationMenuClose = () => setNotificationMenuAnchor(null);

    const handleLanguageMenuOpen = (event: React.MouseEvent<HTMLElement>) => setLanguageMenuAnchor(event.currentTarget);
    const handleLanguageMenuClose = () => setLanguageMenuAnchor(null);
    
    const handleLanguageChange = (lang: string) => {
        i18n.changeLanguage(lang);
        handleLanguageMenuClose();
    };

    const handleLogoutClick = () => {
        logout();
        handleUserMenuClose();
    };

    const handleNotificationClick = async (id: string, link: string) => {
        await markNotificationAsRead(id);
        navigate(link);
        handleNotificationMenuClose();
    };

    return (
        <Box
            component="header"
            sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                py: 1, 
                px: 2,
                backgroundColor: theme.palette.background.paper,
                borderBottom: `1px solid ${theme.palette.divider}`,
                boxShadow: theme.shadows[1]
            }}
        >
            {/* WELCOME MESSAGE */}
            <Box>
                <Typography variant="h5" fontWeight="bold" color="text.primary">
                    مرحباً بك، {displayName}!
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    لنتفقد أعمالك اليوم.
                </Typography>
            </Box>

            {/* ICONS AND USER MENU */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                
                {/* --- LANGUAGE SWITCHER --- */}
                <Tooltip title="Language">
                    <Button
                        onClick={handleLanguageMenuOpen}
                        sx={{ color: 'text.primary', textTransform: 'none' }}
                        startIcon={<LanguageIcon />}
                    >
                        {i18n.language === 'ar' ? 'العربية' : 'English'}
                    </Button>
                </Tooltip>
                <Menu
                    anchorEl={languageMenuAnchor}
                    open={Boolean(languageMenuAnchor)}
                    onClose={handleLanguageMenuClose}
                >
                    <MenuItem onClick={() => handleLanguageChange('ar')} selected={i18n.language === 'ar'}>العربية</MenuItem>
                    <MenuItem onClick={() => handleLanguageChange('en')} selected={i18n.language === 'en'}>English</MenuItem>
                </Menu>

                {/* --- THEME TOGGLE BUTTON --- */}
                <Tooltip title="Toggle Theme">
                    <IconButton onClick={colorMode.toggleColorMode}>
                        {theme.palette.mode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
                    </IconButton>
                </Tooltip>

                {/* Settings Icon */}
                <Tooltip title="الإعدادات">
                    <IconButton onClick={() => navigate('/dashboard/settings')} color="inherit">
                        <SettingsOutlined />
                    </IconButton>
                </Tooltip>

                {/* Notification Menu */}
                <Tooltip title="الإشعارات">
                    <IconButton onClick={handleNotificationMenuOpen} color="inherit">
                        <Badge badgeContent={unreadCount} color="error">
                            <NotificationsOutlined />
                        </Badge>
                    </IconButton>
                </Tooltip>
                <Menu
                    anchorEl={notificationMenuAnchor}
                    open={Boolean(notificationMenuAnchor)}
                    onClose={handleNotificationMenuClose}
                    sx={{ '& .MuiPaper-root': { width: 360, mt: 1.5 } }}
                >
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
                        <Typography variant="subtitle1" fontWeight="bold">الإشعارات</Typography>
                        {unreadCount > 0 && <Button size="small" onClick={markAllNotificationsAsRead}>تعليم الكل كمقروء</Button>}
                    </Box>
                    <Box sx={{ maxHeight: 320, overflowY: 'auto' }}>
                        {notifications.length === 0 ? (
                            <Typography sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>لا توجد إشعارات</Typography>
                        ) : (
                            notifications.map(n => (
                                <MenuItem 
                                    key={n.id} 
                                    onClick={() => handleNotificationClick(n.id, n.link)}
                                    sx={{ 
                                        whiteSpace: 'normal', 
                                        borderBottom: 1, 
                                        borderColor: 'divider',
                                        backgroundColor: !n.isRead ? 'action.hover' : 'transparent'
                                    }}
                                >
                                    <Box>
                                        <Typography variant="body2">{n.message}</Typography>
                                        <Typography variant="caption" color="text.secondary">{new Date(n.createdAt?.toDate()).toLocaleString()}</Typography>
                                    </Box>
                                </MenuItem>
                            ))
                        )}
                    </Box>
                </Menu>

                {/* User Menu */}
                <Tooltip title="الحساب">
                    <Button onClick={handleUserMenuOpen} sx={{ borderRadius: '8px', p: 0.5, textTransform: 'none' }}>
                         <Avatar
                            src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'U'}&background=0F3D3E&color=fff`}
                            sx={{ width: 32, height: 32, border: `2px solid ${theme.palette.primary.light}` }}
                        />
                        <Typography sx={{ display: { xs: 'none', sm: 'block' }, mx: 1, color: 'text.primary' }}>
                            {displayName}
                        </Typography>
                        <ExpandMore sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary' }} />
                    </Button>
                </Tooltip>
                <Menu
                    anchorEl={userMenuAnchor}
                    open={Boolean(userMenuAnchor)}
                    onClose={handleUserMenuClose}
                    sx={{ mt: 1.5 }}
                >
                    <MenuItem component={NavLink} to="/dashboard/profile" onClick={handleUserMenuClose}>
                        <PersonOutlined sx={{ mr: 1 }} />
                        الملف الشخصي
                    </MenuItem>
                    <Divider />
                    <MenuItem onClick={handleLogoutClick} sx={{ color: 'error.main' }}>تسجيل الخروج</MenuItem>
                </Menu>
            </Box>
        </Box>
    );
};

export default Header;