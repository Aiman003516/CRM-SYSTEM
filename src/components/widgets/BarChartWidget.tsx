// src/components/widgets/BarChartWidget.tsx
import React from 'react';
import { useReportState } from '../../context/ReportStateContext';
import { ResponsiveBar } from '@nivo/bar';
import { useTheme, CircularProgress } from '@mui/material';

export const BarChartWidget: React.FC = () => {
    const { reportData, filteredData, setDrillDownFilter } = useReportState();
    const theme = useTheme();

    if (!reportData) return <CircularProgress />;

    const { xAxis, yAxis } = reportData.mainVisualization;
    const chartData = filteredData.map(d => ({
        id: String(d[xAxis.dataKey] ?? ''),
        value: Number(d[yAxis.dataKey] ?? 0)
    }));

    return (
        <ResponsiveBar
            data={chartData}
            keys={['value']}
            indexBy="id"
            margin={{ top: 10, right: 10, bottom: 40, left: 60 }}
            padding={0.3}
            axisBottom={{ legend: xAxis.label, legendPosition: 'middle', legendOffset: 32 }}
            axisLeft={{ legend: yAxis.label, legendPosition: 'middle', legendOffset: -50 }}
            theme={{
                axis: { ticks: { text: { fill: theme.palette.text.secondary } }, legend: { text: { fill: theme.palette.text.primary, fontWeight: 'bold' } } },
                tooltip: { container: { background: theme.palette.background.paper, color: theme.palette.text.primary, border: `1px solid ${theme.palette.divider}` } }
            }}
            onClick={(datum) => {
                setDrillDownFilter({ field: xAxis.dataKey, value: datum.indexValue });
            }}
        />
    );
};