// src/components/ReportViewer.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { getFunctions } from 'firebase/functions'; // We still need getFunctions for other calls
import { useAuth } from '../../context/AuthContext';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import type { Layout } from 'react-grid-layout';

// MUI Imports
import { Box, Typography, Button, CircularProgress, Stack, Alert, Snackbar } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';

// Import the new architecture components
import { ReportStateProvider, type ApiResponse, type ReportDashboardItem } from '../../context/ReportStateContext';
import { DashboardGrid } from './DashboardGrid';
import { WidgetPanel } from './WidgetPanel';
import { KpiWidget } from '../widgets/KpiWidget';
import { BarChartWidget } from '../widgets/BarChartWidget';
import { DataTableWidget } from '../widgets/DataTableWidget';

const ReportViewer: React.FC = () => {
    const location = useLocation();
    const { user } = useAuth();
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reportData, setReportData] = useState<ApiResponse | null>(null);

    const [isEditMode, setIsEditMode] = useState(false);
    const [items, setItems] = useState<ReportDashboardItem[]>([]);
    const [layouts, setLayouts] = useState<ReactGridLayout.Layouts>({});
    
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
    
    const initialQuery = location.state?.query;

    const generateReport = useCallback(async (prompt: string) => {
        if (!prompt || !user) { setIsLoading(false); return; }
        setIsLoading(true);
        setError('');
        try {
            const token = await user.getIdToken();
            const interpretRequestUrl = 'https://us-central1-crm-c-647ef.cloudfunctions.net/interpretReportRequest';
            
            const interpretResponse = await fetch(interpretRequestUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ data: { prompt } })
            });

            if (!interpretResponse.ok) {
                const errorData = await interpretResponse.json();
                throw new Error(errorData.error.message || 'Failed to interpret request.');
            }
            const interpretationResult = await interpretResponse.json();
            const { definition, reportTitle, queryUsed } = interpretationResult.data;

            const reportFunctionUrl = 'https://us-central1-crm-c-647ef.cloudfunctions.net/generateCustomReport';
            const reportResponse = await fetch(reportFunctionUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ data: { definition, reportTitle, queryUsed } })
            });
            if (!reportResponse.ok) throw new Error((await reportResponse.json()).error.message);
            const result = await reportResponse.json();

            if (result.data) {
                setReportData(result.data);
                const defaultItems: ReportDashboardItem[] = [];
                const defaultLayout: Layout[] = [];
                result.data.primaryMetrics.forEach((metric: any, index: number) => {
                    const id = `kpi-${metric.dataKey}`;
                    defaultItems.push({ id, type: 'kpi', dataKey: metric.dataKey });
                    defaultLayout.push({ i: id, x: (index * 4) % 12, y: 0, w: 4, h: 3 });
                });
                defaultItems.push({ id: 'main-chart', type: 'bar-chart' });
                defaultLayout.push({ i: 'main-chart', x: 0, y: 3, w: 12, h: 9 });
                defaultItems.push({ id: 'data-table', type: 'data-table' });
                defaultLayout.push({ i: 'data-table', x: 0, y: 12, w: 12, h: 8 });
                setItems(defaultItems);
                setLayouts({ lg: defaultLayout });
            }
        } catch (err: any) { setError(err.message); } 
        finally { setIsLoading(false); }
    }, [user]);

    useEffect(() => {
        if (initialQuery) { generateReport(initialQuery); }
    }, [initialQuery, generateReport]);

    const handleLayoutChange = (_layout: Layout[], allLayouts: ReactGridLayout.Layouts) => setLayouts(allLayouts);
    const handleRemoveWidget = (id: string) => setItems(prev => prev.filter(item => item.id !== id));
    const handleDragEnd = (event: DragEndEvent) => {
        if (event.active.data.current?.widgetType) {
            const widgetType = event.active.data.current.widgetType;
            let newItem: ReportDashboardItem;
            if (widgetType === 'kpi' && reportData) {
                const existingKpiKeys = items.filter(i => i.type === 'kpi').map(i => i.dataKey);
                const nextMetric = reportData.primaryMetrics.find(m => !existingKpiKeys.includes(m.dataKey));
                if (!nextMetric) { 
                    setSnackbar({ open: true, message: 'All KPIs already added.', severity: 'error' }); 
                    return; 
                }
                newItem = { id: `kpi-${nextMetric.dataKey}-${Date.now()}`, type: 'kpi', dataKey: nextMetric.dataKey };
            } else { newItem = { id: `${widgetType}-${Date.now()}`, type: widgetType }; }
            setItems(prev => [...prev, newItem]);
        }
    };
    
    const renderWidget = useCallback((item: ReportDashboardItem) => {
        switch (item.type) {
            case 'kpi': return item.dataKey ? <KpiWidget dataKey={item.dataKey} /> : null;
            case 'bar-chart': return <BarChartWidget />;
            case 'data-table': return <DataTableWidget />;
            default: return <Typography>Unknown Widget Type</Typography>;
        }
    }, []);

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    if (error) return <Box sx={{ p: 3 }}><Alert severity="error">{error}</Alert></Box>;
    if (!reportData) return <Box sx={{ p: 3 }}><Alert severity="info">No report data to display.</Alert></Box>;

    return (
        <ReportStateProvider initialData={reportData}>
            <DndContext onDragEnd={handleDragEnd}>
                <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', overflow: 'hidden', bgcolor: 'background.default' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, justifyContent: 'space-between', flexShrink: 0 }}>
                        <Typography variant="h5" fontWeight="bold">{reportData.reportTitle}</Typography>
                        <Stack direction="row" spacing={1}>
                            {!isEditMode ? 
                                <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setIsEditMode(true)}>Edit Layout</Button>
                             : 
                                <>
                                    <Button variant="outlined" color="secondary" onClick={() => setIsEditMode(false)}>Cancel</Button>
                                    <LoadingButton variant="contained" startIcon={<SaveIcon />}>Save Layout</LoadingButton>
                                </>
                            }
                        </Stack>
                    </Box>
                    <Box sx={{ display: 'flex', flexGrow: 1, gap: 2, overflow: 'hidden' }}>
                        {isEditMode && (
                            <Box sx={{ width: '250px', flexShrink: 0, height: '100%', overflowY: 'auto' }}>
                                <WidgetPanel />
                            </Box>
                        )}
                        <Box id="dashboard-grid" sx={{ flexGrow: 1, height: '100%' }}>
                            <DashboardGrid
                                items={items}
                                layouts={layouts}
                                isEditMode={isEditMode}
                                onLayoutChange={handleLayoutChange}
                                onRemoveWidget={handleRemoveWidget}
                                renderWidget={renderWidget}
                            />
                        </Box>
                    </Box>
                </Box>
            </DndContext>
             <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })}><Alert severity={snackbar.severity} sx={{ width: '100%' }}>{snackbar.message}</Alert></Snackbar>
        </ReportStateProvider>
    );
};

export default ReportViewer;