// src/components/DashboardContent.tsx
import React from 'react';
import { NavLink } from 'react-router-dom';

// --- Material-UI Imports ---
import {
    Box,
    Paper,
    Typography,
    List,
    ListItem,
    ListItemText,
    Divider,
    useTheme
} from '@mui/material';

// --- Header Component for Page Titles ---
const PageHeader: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => {
    const theme = useTheme();
    return (
        <Box mb={4}>
            <Typography
                variant="h4"
                color={theme.palette.primary.dark}
                fontWeight="bold"
            >
                {title}
            </Typography>
            <Typography variant="body1" color="text.secondary">
                {subtitle}
            </Typography>
        </Box>
    );
};


const DashboardContent: React.FC = () => {
    const theme = useTheme();

    const quickStats = [
        { label: "المهام المفتوحة", value: "5", link: "/dashboard/tasks" },
        { label: "عملاء جدد", value: "2", link: "/dashboard/clients" },
        { label: "تقارير قيد الانتظار", value: "1", link: "/dashboard/tasks" },
    ];

    const recentActivities = [
        'تم إكمال مهمة "تقديم تقرير زيارة" للعميل أ.',
        'تم تحديث بيانات العميل ب.',
        'تم تسجيل الدخول.'
    ];

    return (
        <Box>
            <PageHeader title="لوحة التحكم" subtitle="مرحباً بك في لوحة التحكم الخاصة بك" />
            
            {/* --- CHANGE HERE: Replaced Grid container with a Box using flexbox --- */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, mb: 4 }}>
                {quickStats.map(stat => (
                    // --- CHANGE HERE: Replaced Grid item with a styled Box ---
                    <Box key={stat.label} sx={{ width: { xs: '100%', md: '33.333%' }, p: 1.5 }}>
                        <Paper
                            component={NavLink}
                            to={stat.link}
                            sx={{
                                p: 3,
                                textAlign: 'center',
                                textDecoration: 'none',
                                display: 'block', // Ensure the link fills the paper
                                boxShadow: theme.shadows[2],
                                transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                                '&:hover': {
                                    transform: 'translateY(-5px)',
                                    boxShadow: theme.shadows[6],
                                }
                            }}
                        >
                            <Typography variant="h6" color="text.secondary">{stat.label}</Typography>
                            <Typography variant="h3" fontWeight="bold" color="primary.dark" mt={1}>{stat.value}</Typography>
                        </Paper>
                    </Box>
                ))}
            </Box>

            {/* Recent Activities Card */}
            <Paper sx={{ p: 3, boxShadow: theme.shadows[2] }}>
                <Typography variant="h5" fontWeight="bold" color="primary.dark" mb={2}>
                    أنشطتي الأخيرة
                </Typography>
                <List disablePadding>
                    {recentActivities.map((activity, index) => (
                        <React.Fragment key={index}>
                            <ListItem>
                                <ListItemText primary={activity} />
                            </ListItem>
                            {index < recentActivities.length - 1 && <Divider />}
                        </React.Fragment>
                    ))}
                </List>
            </Paper>
        </Box>
    );
};

export default DashboardContent;