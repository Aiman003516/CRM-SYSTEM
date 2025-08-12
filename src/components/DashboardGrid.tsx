// src/components/DashboardGrid.tsx
import React, { type ReactNode } from 'react';
import { Responsive, WidthProvider, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { WidgetWrapper } from './WidgetWrapper';
import { Box } from '@mui/material';

const ResponsiveGridLayout = WidthProvider(Responsive);

export interface DashboardItem {
    id: string; // Unique identifier for the widget
    type: string; // e.g., 'kpi', 'bar-chart', 'data-table'
}

interface DashboardGridProps {
    items: DashboardItem[];
    layouts: ReactGridLayout.Layouts;
    isEditMode: boolean;
    // --- FIX IS HERE: Updated signature to accept both arguments ---
    onLayoutChange: (layout: Layout[], allLayouts: ReactGridLayout.Layouts) => void;
    onRemoveWidget: (id: string) => void;
    renderWidget: (item: DashboardItem) => ReactNode;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
    items,
    layouts,
    isEditMode,
    onLayoutChange,
    onRemoveWidget,
    renderWidget,
}) => {
    return (
        <Box sx={{ height: '100%', width: '100%', overflow: 'auto' }}>
            <ResponsiveGridLayout
                className="layout"
                layouts={layouts}
                breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
                cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
                rowHeight={30}
                // --- FIX IS HERE: Pass the arguments directly ---
                onLayoutChange={onLayoutChange}
                isDraggable={isEditMode}
                isResizable={isEditMode}
                draggableHandle=".MuiSvgIcon-root"
            >
                {items.map((item) => (
                    <Box key={item.id} data-grid={{ i: item.id, x: 0, y: Infinity, w: 4, h: 5 }}>
                        <WidgetWrapper
                            id={item.id}
                            isEditMode={isEditMode}
                            onRemoveWidget={onRemoveWidget}
                        >
                            {renderWidget(item)}
                        </WidgetWrapper>
                    </Box>
                ))}
            </ResponsiveGridLayout>
        </Box>
    );
};