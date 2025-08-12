// src/components/WidgetPanel.tsx
import React from 'react';
import { useDraggable } from '@dnd-kit/core';

// MUI Imports
import {
    Box,
    Paper,
    Typography,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
} from '@mui/material';
import ViewQuiltIcon from '@mui/icons-material/ViewQuilt';
import LeaderboardIcon from '@mui/icons-material/Leaderboard';
import TableChartIcon from '@mui/icons-material/TableChart';

// Define the shape of an available widget
export interface AvailableWidget {
    id: string; // e.g., 'kpi', 'bar-chart'
    name: string;
    icon: React.ReactNode;
}

// List of widgets that can be added to the dashboard
const availableWidgets: AvailableWidget[] = [
    { id: 'kpi', name: 'KPI Card', icon: <ViewQuiltIcon /> },
    { id: 'bar-chart', name: 'Bar Chart', icon: <LeaderboardIcon /> },
    { id: 'data-table', name: 'Data Table', icon: <TableChartIcon /> },
];

// A small, draggable component for the list
const DraggableWidget: React.FC<{ widget: AvailableWidget }> = ({ widget }) => {
    const { attributes, listeners, setNodeRef } = useDraggable({
        id: `draggable-${widget.id}`,
        data: {
            widgetType: widget.id,
        },
    });

    return (
        <ListItem disablePadding>
            <ListItemButton ref={setNodeRef} {...listeners} {...attributes}>
                <ListItemIcon>{widget.icon}</ListItemIcon>
                <ListItemText primary={widget.name} />
            </ListItemButton>
        </ListItem>
    );
};

// The main panel component
export const WidgetPanel: React.FC = () => {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            <Typography variant="h6" fontWeight="bold" gutterBottom>
                Add Widgets
            </Typography>
            <Box sx={{ overflowY: 'auto' }}>
                <List>
                    {availableWidgets.map((widget) => (
                        <DraggableWidget key={widget.id} widget={widget} />
                    ))}
                </List>
            </Box>
        </Paper>
    );
};