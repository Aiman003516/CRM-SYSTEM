// src/components/widgets/KpiWidget.tsx
import React from 'react';
import { useReportState } from '../../context/ReportStateContext';
import { Stack, Typography, CircularProgress } from '@mui/material';

interface KpiWidgetProps {
    dataKey: string;
}

export const KpiWidget: React.FC<KpiWidgetProps> = ({ dataKey }) => {
    const { reportData } = useReportState();

    if (!reportData) return <CircularProgress />;
    const metric = reportData.primaryMetrics.find(m => m.dataKey === dataKey);
    if (!metric) return <Typography color="error">KPI '{dataKey}' not found.</Typography>;

    const formatValue = (val: number, fmt: string) => {
        if (fmt === 'currency') return val.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
        return val.toLocaleString();
    };

    return (
        <Stack sx={{ p: 2, textAlign: 'center', height: '100%', justifyContent: 'center', overflow: 'hidden' }}>
            <Typography noWrap variant="h6" color="text.secondary">{metric.label}</Typography>
            <Typography noWrap variant="h4" fontWeight="bold" color="primary.dark">{formatValue(metric.value, metric.format)}</Typography>
        </Stack>
    );
};