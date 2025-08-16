// src/components/reports/DataPanel.tsx
import React from 'react';
import { useDraggable } from '@dnd-kit/core';

// MUI Imports
import {
    Box,
    Typography,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import NumbersIcon from '@mui/icons-material/Numbers';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

// This object defines the "schema" of the data available for reporting.
// In the future, this could be fetched dynamically.
const DATA_SCHEMA = {
    clients: {
        displayName: 'Clients',
        fields: [
            { id: 'nameAr', displayName: 'Client Name (Arabic)', type: 'text' },
            { id: 'city', displayName: 'City', type: 'text' },
            { id: 'status', displayName: 'Status', type: 'text' },
            { id: 'totalSales', displayName: 'Total Sales', type: 'number' },
            { id: 'transactionCount', displayName: 'Transactions', type: 'number' },
            { id: 'startDate', displayName: 'Start Date', type: 'date' },
        ],
    },
    tasks: {
        displayName: 'Tasks',
        fields: [
            { id: 'title', displayName: 'Title', type: 'text' },
            { id: 'status', displayName: 'Status', type: 'text' },
            { id: 'type', displayName: 'Type', type: 'text' },
            { id: 'dueDate', displayName: 'Due Date', type: 'date' },
        ],
    },
};

// A small, reusable component to make each field in the list draggable
const DraggableField = ({ field, source }: { field: any, source: string }) => {
    const { attributes, listeners, setNodeRef } = useDraggable({
        id: `field-${source}-${field.id}`,
        data: {
            fieldId: field.id,
            fieldName: field.displayName,
            source: source,
            type: field.type,
        },
    });

    const getIcon = (type: string) => {
        switch (type) {
            case 'number': return <NumbersIcon fontSize="small" />;
            case 'date': return <CalendarMonthIcon fontSize="small" />;
            default: return <TextFieldsIcon fontSize="small" />;
        }
    };

    return (
        <ListItem
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            sx={{
                cursor: 'grab',
                py: 0.5,
                '&:hover': { bgcolor: 'action.hover' },
                borderRadius: 1,
            }}
        >
            <ListItemIcon sx={{ minWidth: '32px' }}>{getIcon(field.type)}</ListItemIcon>
            <ListItemText primary={field.displayName} />
        </ListItem>
    );
};

export const DataPanel: React.FC = () => {
    return (
        <Box>
            {Object.entries(DATA_SCHEMA).map(([sourceKey, sourceValue]) => (
                <Accordion key={sourceKey} defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography fontWeight="bold">{sourceValue.displayName}</Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ p: 0 }}>
                        <List dense>
                            {sourceValue.fields.map((field) => (
                                <DraggableField key={field.id} field={field} source={sourceKey} />
                            ))}
                        </List>
                    </AccordionDetails>
                </Accordion>
            ))}
        </Box>
    );
};

export default DataPanel;