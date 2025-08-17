// src/components/Sidebar.tsx
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';

import {
    Box, Drawer, List, ListItem, ListItemButton,
    ListItemIcon, ListItemText, Typography, useTheme
} from '@mui/material';

import {
    HiOutlineHome, HiOutlineBuildingOffice2, HiOutlineUserGroup, HiOutlineIdentification, HiOutlineTableCells,
    HiOutlineBriefcase, HiOutlineClipboardDocumentList, HiOutlineChartPie, HiOutlineShieldCheck,
    HiOutlineEye, HiOutlineArrowLeftOnRectangle, HiOutlineBuildingLibrary, HiOutlineCog, HiOutlineShoppingBag,
    HiOutlineBeaker
} from 'react-icons/hi2';

interface NavItemProps {
    to: string;
    icon: React.ReactNode;
    label: string;
}

const NavItem: React.FC<NavItemProps> = ({ to, icon, label }) => {
    const theme = useTheme();
    const { palette } = theme;
    const location = useLocation();
    const { isSidebarOpen } = useLayout();

    const isActive = (to === '/dashboard' && location.pathname === '/dashboard') || (to !== '/dashboard' && location.pathname.startsWith(to));

    return (
        <ListItem disablePadding>
            <ListItemButton
                component={NavLink}
                to={to}
                sx={{
                    py: 0.5, px: isSidebarOpen ? 3 : 2.5, my: 0.25,
                    color: (palette.primary as any).contrastText,
                    opacity: 0.8, position: 'relative',
                    transition: 'all 0.2s ease-in-out',
                    backgroundColor: isActive ? palette.primary.main : 'transparent',
                    ...(isActive && {
                        opacity: 1,
                        '&::after': {
                            content: '""', position: 'absolute', right: 0, top: 0,
                            height: '100%', width: '4px', backgroundColor: palette.primary.light,
                        }
                    }),
                    '&:hover': { backgroundColor: palette.action.hover, opacity: 1 },
                }}
            >
                <ListItemIcon sx={{ minWidth: 0, color: 'inherit', fontSize: '1.5rem' }}>
                    {icon}
                </ListItemIcon>
                {isSidebarOpen && (
                    <ListItemText
                        primary={label}
                        sx={{
                            whiteSpace: 'nowrap',
                            '& .MuiTypography-root': {
                                fontWeight: isActive ? '600' : '500',
                            }
                        }}
                    />
                )}
            </ListItemButton>
        </ListItem>
    );
};

const Sidebar: React.FC = () => {
    const theme = useTheme();
    const { palette } = theme;
    const { isSidebarOpen } = useLayout();
    const { logout, hasPermission } = useAuth();

    return (
        <Drawer
            variant="permanent"
            anchor="right"
            sx={{
                width: isSidebarOpen ? 256 : 80,
                flexShrink: 0,
                '& .MuiDrawer-paper': {
                    width: isSidebarOpen ? 256 : 80,
                    boxSizing: 'border-box',
                    border: 'none',
                    overflowX: 'hidden',
                    background: `linear-gradient(180deg, ${palette.primary.dark} 0%, #0a2d2e 100%)`,
                    color: (palette.primary as any).contrastText,
                    transition: theme.transitions.create('width', {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.enteringScreen,
                    }),
                },
            }}
        >
            <Box sx={{ textAlign: 'center', py: 3, px: 2, borderBottom: `1px solid ${(palette.primary as any).light}20` }}>
                <Typography
                    variant={isSidebarOpen ? 'h4' : 'h6'}
                    color="white" fontWeight="bold"
                    sx={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)', transition: 'font-size 0.3s' }}
                >
                    {isSidebarOpen ? 'دفاتر' : 'D'}
                </Typography>
                <Typography
                    variant="caption"
                    sx={{ color: `${(palette.primary as any).light}99`, mt: 0.5, display: isSidebarOpen ? 'block' : 'none' }}
                >
                    نظام إدارة علاقات العملاء
                </Typography>
            </Box>

            <List sx={{ flexGrow: 1, px: 1, overflowY: 'auto' }}>
                <NavItem to="/dashboard" icon={<HiOutlineHome />} label="نظرة عامة" />
                {hasPermission('reports', 'read') && <NavItem to="/dashboard/reports" icon={<HiOutlineChartPie />} label="التقارير" />}
                <NavItem to="/dashboard/analysis-studio/new" icon={<HiOutlineBeaker />} label="المحرر التحليلي" />
                <NavItem to="/dashboard/report-designer/new" icon={<HiOutlineTableCells />} label="مصمم التقارير" />
                <NavItem to="/dashboard/report-marketplace" icon={<HiOutlineShoppingBag />} label="متجر التقارير" />
                {hasPermission('audit_log', 'read') && <NavItem to="/dashboard/audit-log" icon={<HiOutlineEye />} label="السجل الرقابي" />}
                {hasPermission('offices', 'read') && <NavItem to="/dashboard/office-data" icon={<HiOutlineBuildingOffice2 />} label="بيانات المكتب" />}
                {hasPermission('clients', 'read') && <NavItem to="/dashboard/clients" icon={<HiOutlineUserGroup />} label="العملاء" />}
                {hasPermission('users', 'read') && <NavItem to="/dashboard/users" icon={<HiOutlineIdentification />} label="المستخدمين" />}
                {hasPermission('reps', 'read') && <NavItem to="/dashboard/reps" icon={<HiOutlineBriefcase />} label="المناديب" />}
                {hasPermission('auditOffices', 'read') && <NavItem to="/dashboard/audit-offices" icon={<HiOutlineBuildingLibrary />} label="مكاتب المراجعة" />}
                {hasPermission('tasks', 'read') && <NavItem to="/dashboard/tasks" icon={<HiOutlineClipboardDocumentList />} label="المهام" />}
                {hasPermission('services', 'write') && <NavItem to="/dashboard/services" icon={<HiOutlineCog />} label="الخدمات" />}
                {hasPermission('roles', 'write') && <NavItem to="/dashboard/roles-management" icon={<HiOutlineShieldCheck />} label="الأدوار والصلاحيات" />}
            </List>

            <Box sx={{ p: 2, mt: 'auto', borderTop: `1px solid ${(palette.primary as any).light}20` }}>
                 <ListItemButton
                    onClick={logout}
                    sx={{
                        justifyContent: isSidebarOpen ? 'initial' : 'center',
                        color: '#f87171',
                        '&:hover': {
                            backgroundColor: '#ef444420',
                            color: 'white',
                        },
                    }}
                 >
                    <ListItemIcon sx={{ minWidth: 0, color: 'inherit', fontSize: '1.5rem' }}>
                        <HiOutlineArrowLeftOnRectangle />
                    </ListItemIcon>
                    {isSidebarOpen && (
                        <ListItemText primary="تسجيل الخروج" />
                    )}
                </ListItemButton>
            </Box>
        </Drawer>
    );
};

export default Sidebar;