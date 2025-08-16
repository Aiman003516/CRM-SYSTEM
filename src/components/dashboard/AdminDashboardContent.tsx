// src/components/AdminDashboardContent.tsx
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { ResponsiveBar } from '@nivo/bar';

// --- Material-UI Imports ---
import { Box, Paper, Typography, Button, List, ListItem, ListItemText, useTheme } from '@mui/material';
import { DownloadOutlined } from '@mui/icons-material';
import { HiOutlineUserGroup, HiOutlineClock, HiOutlineTrendingUp, HiOutlineShieldCheck } from 'react-icons/hi';

// --- Reusable KPI StatBox Component ---
const StatBox: React.FC<{ title: string; value: string | number; icon: React.ReactNode; }> = ({ title, value, icon }) => {
    const theme = useTheme();
    return (
        <Paper elevation={2} sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <Box>
                <Typography variant="h4" fontWeight="bold" color="primary.dark">{value}</Typography>
                <Typography color="text.secondary">{title}</Typography>
            </Box>
            <Box sx={{ color: theme.palette.primary.main, fontSize: '2.5rem' }}>
                {icon}
            </Box>
        </Paper>
    );
};

// --- Interface for our aggregated stats document ---
interface FirmStats {
    totalClients: number;
    openTasks: number;
    overdueTasks: number;
    salesPipelineValue: number;
    topUsers: { name: string; completedTasks: number; }[];
    pipelineByStage: { stage: string; count: number; value: number; }[];
}

const AdminDashboardContent: React.FC = () => {
    const { firmId } = useAuth();
    // --- FIX: Removed unused 'theme' variable from this component scope ---
    const [stats, setStats] = useState<FirmStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!firmId) {
            setIsLoading(false);
            return;
        };
        const statsDocRef = doc(db, 'firm_stats', firmId);
        const unsubscribe = onSnapshot(statsDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setStats(docSnap.data() as FirmStats);
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [firmId]);

    // --- FIX: Added loading and null checks before rendering ---
    if (isLoading) {
        return <Typography p={4} textAlign="center">جاري تحميل لوحة التحكم...</Typography>;
    }
    if (!stats) {
        return <Typography p={4} textAlign="center">لا توجد بيانات إحصائية لعرضها.</Typography>;
    }

    const pipelineChartData = stats.pipelineByStage.map(p => ({
        stage: p.stage,
        "قيمة الصفقة": p.value
    }));

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* HEADER */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" fontWeight="bold" color="primary.dark">لوحة التحكم الرئيسية</Typography>
                    <Typography color="text.secondary">مرحباً بك في لوحة التحكم الإدارية</Typography>
                </Box>
                <Button variant="contained" startIcon={<DownloadOutlined />}>
                    تحميل التقارير
                </Button>
            </Box>

            {/* TOP KPI CARDS BOX-BASED GRID */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, mb: 1.5 }}>
                <Box sx={{ width: { xs: '100%', sm: '50%', md: '25%' }, p: 1.5 }}>
                    <StatBox title="إجمالي العملاء" value={stats.totalClients} icon={<HiOutlineUserGroup />} />
                </Box>
                <Box sx={{ width: { xs: '100%', sm: '50%', md: '25%' }, p: 1.5 }}>
                    <StatBox title="الصفقات المحتملة" value={`$${stats.salesPipelineValue.toLocaleString()}`} icon={<HiOutlineTrendingUp />} />
                </Box>
                <Box sx={{ width: { xs: '100%', sm: '50%', md: '25%' }, p: 1.5 }}>
                    <StatBox title="المهام المفتوحة" value={stats.openTasks} icon={<HiOutlineClock />} />
                </Box>
                <Box sx={{ width: { xs: '100%', sm: '50%', md: '25%' }, p: 1.5 }}>
                    <StatBox title="المهام المتأخرة" value={stats.overdueTasks} icon={<HiOutlineShieldCheck />} />
                </Box>
            </Box>

            {/* CHARTS AND TABLES BOX-BASED GRID */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5 }}>
                {/* SALES OVERVIEW CHART */}
                <Box sx={{ width: { xs: '100%', lg: 2/3 }, p: 1.5 }}>
                    <Paper elevation={2} sx={{ p: 2, height: 400 }}>
                        <Typography variant="h6" fontWeight="600" mb={2}>إجمالي الإيرادات المتوقعة</Typography>
                        <ResponsiveBar
                            data={pipelineChartData}
                            keys={['قيمة الصفقة']}
                            indexBy="stage"
                            margin={{ top: 50, right: 60, bottom: 50, left: 80 }}
                            padding={0.3}
                            valueScale={{ type: 'linear' }}
                            indexScale={{ type: 'band', round: true }}
                            colors={{ scheme: 'nivo' }}
                            borderColor={{ from: 'color', modifiers: [['darker', 1.6]] }}
                            axisTop={null}
                            axisRight={null}
                            axisBottom={{
                                tickSize: 5,
                                tickPadding: 5,
                                tickRotation: 0,
                                legend: 'مرحلة الصفقة',
                                legendPosition: 'middle',
                                legendOffset: 32,
                            }}
                            axisLeft={{
                                tickSize: 5,
                                tickPadding: 5,
                                tickRotation: 0,
                                legend: 'قيمة الصفقة المتوقعة',
                                legendPosition: 'middle',
                                legendOffset: -60,
                                format: d => `$${d.toLocaleString()}`,
                            }}
                            labelSkipWidth={12}
                            labelSkipHeight={12}
                            labelTextColor={{ from: 'color', modifiers: [['darker', 1.6]] }}
                            animate={true}
                        />
                    </Paper>
                </Box>

                {/* RECENT ACTIVITY */}
                <Box sx={{ width: { xs: '100%', lg: 1/3 }, p: 1.5 }}>
                    <Paper elevation={2} sx={{ p: 2, height: 400, overflowY: 'auto' }}>
                        <Typography variant="h6" fontWeight="600" mb={2}>آخر الأنشطة</Typography>
                        <List dense>
                            {/* Placeholder */}
                            <ListItem divider><ListItemText primary="تم إنشاء عميل جديد: شركة س" secondary="منذ 5 دقائق" /></ListItem>
                            <ListItem divider><ListItemText primary="تم تحديث حالة مهمة: الاتصال بالعميل ص" secondary="منذ 30 دقيقة" /></ListItem>
                            <ListItem divider><ListItemText primary="تم إرسال عرض سعر للعميل ع" secondary="منذ ساعة واحدة" /></ListItem>
                        </List>
                    </Paper>
                </Box>

                {/* TOP PERFORMERS */}
                <Box sx={{ width: { xs: '100%', md: '50%' }, p: 1.5 }}>
                    <Paper elevation={2} sx={{ p: 2 }}>
                        <Typography variant="h6" fontWeight="600" mb={2}>أفضل الموظفين أداءً</Typography>
                        <List dense>
                            {stats.topUsers.map((user, index) => (
                                <ListItem key={index} divider={index < stats.topUsers.length -1}>
                                    <ListItemText primary={user.name} />
                                    <Typography>{user.completedTasks} مهمة منجزة</Typography>
                                </ListItem>
                            ))}
                        </List>
                    </Paper>
                </Box>

                {/* OVERDUE TASKS */}
                <Box sx={{ width: { xs: '100%', md: '50%' }, p: 1.5 }}>
                    <Paper elevation={2} sx={{ p: 2 }}>
                        <Typography variant="h6" fontWeight="600" mb={2}>المهام المتأخرة</Typography>
                        <Typography color="text.secondary">هنا سيتم عرض قائمة بالمهام المتأخرة لتسهيل المتابعة.</Typography>
                    </Paper>
                </Box>
            </Box>
        </Box>
    );
};

export default AdminDashboardContent;