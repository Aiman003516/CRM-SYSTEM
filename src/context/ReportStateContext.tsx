// src/context/ReportStateContext.tsx
import React, { createContext, useContext, useState, useMemo, type ReactNode } from 'react';
import type { DashboardItem } from '../components/reports/DashboardGrid';

// --- TYPE DEFINITIONS (NOW EXPORTED) ---
export interface ReportRow { [key: string]: any; }
export interface PrimaryMetric { label: string; dataKey: string; value: number; format: 'currency' | 'integer'; }
export interface VisualizationInfo { xAxis: { dataKey: string; label: string }; yAxis: { dataKey: string; label: string }; }
export interface ApiResponse { reportTitle: string; originalDefinition: any; primaryMetrics: PrimaryMetric[]; mainVisualization: VisualizationInfo; data: ReportRow[]; availableFilters: any[]; }
export interface DrillDownFilter { field: string; value: string | number; }
export interface ReportDashboardItem extends DashboardItem { dataKey?: string; }

// --- CONTEXT TYPE DEFINITION ---
interface ReportStateContextType {
    reportData: ApiResponse | null;
    setReportData: React.Dispatch<React.SetStateAction<ApiResponse | null>>;
    filteredData: ReportRow[]; 
    drillDownFilter: DrillDownFilter | null;
    setDrillDownFilter: React.Dispatch<React.SetStateAction<DrillDownFilter | null>>;
}

const ReportStateContext = createContext<ReportStateContextType | undefined>(undefined);

// --- PROVIDER COMPONENT ---
export const ReportStateProvider: React.FC<{ initialData: ApiResponse, children: ReactNode }> = ({ initialData, children }) => {
    const [reportData, setReportData] = useState<ApiResponse | null>(initialData);
    const [drillDownFilter, setDrillDownFilter] = useState<DrillDownFilter | null>(null);

    const filteredData = useMemo(() => {
        if (!reportData) return [];
        return reportData.data;
    }, [reportData]);

    const value = { reportData, setReportData, filteredData, drillDownFilter, setDrillDownFilter };

    return (
        <ReportStateContext.Provider value={value}>
            {children}
        </ReportStateContext.Provider>
    );
};

// --- CUSTOM HOOK ---
export const useReportState = () => {
    const context = useContext(ReportStateContext);
    if (context === undefined) {
        throw new Error('useReportState must be used within a ReportStateProvider');
    }
    return context;
};