// src/layout/DashboardLayout.tsx
import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { useLayout } from '../context/LayoutContext';
import { Box, useTheme, Container } from '@mui/material'; // Import Container

const DashboardLayout: React.FC = () => {
    const { setIsSidebarOpen } = useLayout();
    const location = useLocation();
    const theme = useTheme();

    const headerVisiblePaths = [
        '/dashboard',
        '/dashboard/overview',
        '/dashboard/admin-dashboard'
    ];
    const showHeader = headerVisiblePaths.includes(location.pathname);

    return (
        <Box 
            sx={{ 
                display: 'flex', 
                height: '100vh', 
                bgcolor: theme.palette.background.default,
            }}
        >
            <Box
                onMouseEnter={() => setIsSidebarOpen(true)}
                onMouseLeave={() => setIsSidebarOpen(false)}
                sx={{
                    flexShrink: 0,
                    zIndex: 20
                }}
            >
                <Sidebar />
            </Box>

            <Box
                component="div"
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}
            >
                {showHeader && <Header />}
                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        overflowY: 'auto',
                        position: 'relative',
                        zIndex: 1,
                    }}
                >
                    {/* The Container now has its padding removed */}
                    <Container maxWidth={false} sx={{ p: 0, height: '100%' }}>
                        <Outlet />
                    </Container>
                </Box>
            </Box>
        </Box>
    );
};

export default DashboardLayout;