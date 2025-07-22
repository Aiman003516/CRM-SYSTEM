// src/layout/DashboardLayout.tsx
import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header'; // Assuming Header component exists
import { useLayout } from '../context/LayoutContext';

// --- Material-UI Imports ---
import { Box, useTheme } from '@mui/material';

const DashboardLayout: React.FC = () => {
    const { setIsSidebarOpen } = useLayout();
    const location = useLocation();
    const theme = useTheme();

    // --- Logic to conditionally show the header (Unchanged) ---
    const headerVisiblePaths = [
        '/dashboard', // Updated to match the index route
        '/dashboard/overview',
        '/dashboard/admin-dashboard'
    ];
    const showHeader = headerVisiblePaths.includes(location.pathname);

    return (
        // Main container using MUI Box for theme integration
        <Box sx={{ 
            display: 'flex', 
            height: '100vh', 
            bgcolor: theme.palette.background.default 
        }}>
            
            {/* Wrapper for the Sidebar to handle mouse events */}
            <Box
                onMouseEnter={() => setIsSidebarOpen(true)}
                onMouseLeave={() => setIsSidebarOpen(false)}
                sx={{
                    flexShrink: 0,
                    zIndex: 20 // Keep sidebar on top
                }}
            >
                <Sidebar />
            </Box>

            {/* Main content area */}
            <Box
                component="div"
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}
            >
                {/* Conditionally render the Header */}
                {showHeader && <Header />}

                {/* The <Outlet> renders the current page's content */}
                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        p: { xs: 2, sm: 3 }, // Responsive padding
                        overflowY: 'auto',
                        // Applying custom scrollbar styles from index.css
                        '&::-webkit-scrollbar': { width: '8px' },
                        '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
                        '&::-webkit-scrollbar-thumb': { 
                            background: theme.palette.primary.main,
                            borderRadius: '10px'
                        },
                        '&::-webkit-scrollbar-thumb:hover': { background: theme.palette.primary.dark },
                    }}
                >
                    <Outlet />
                </Box>
            </Box>
        </Box>
    );
};

export default DashboardLayout;