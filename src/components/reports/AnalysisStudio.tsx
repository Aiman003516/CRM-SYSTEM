// src/components/reports/AnalysisStudio.tsx
import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, AppBar, Toolbar, IconButton, Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useParams } from 'react-router-dom';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';

// Import the new components and types
import DataPanel from './DataPanel';
import ConfigurationShelves, { type DroppedField } from './ConfigurationShelves';
import PreviewCanvas from './PreviewCanvas';

export const AnalysisStudio: React.FC = () => {
    const navigate = useNavigate();
    const { reportId } = useParams<{ reportId: string }>();

    // State to hold the fields that are dropped on each shelf
    const [rowFields, setRowFields] = useState<DroppedField[]>([]);
    const [valueFields, setValueFields] = useState<DroppedField[]>([]);
    const [filterFields, setFilterFields] = useState<DroppedField[]>([]);

    useEffect(() => {
        if (reportId && reportId !== 'new') {
            // In the future, this is where you would load the configuration
            // for the saved analysis with the ID of 'reportId' from Firestore.
            console.log("Loading existing analysis, ID:", reportId);
        } else {
            // This is a new, blank analysis. Clear any existing fields.
            console.log("Creating a new analysis.");
            setRowFields([]);
            setValueFields([]);
            setFilterFields([]);
        }
    }, [reportId]);

    // This function handles the logic when a drag operation ends
    const handleDragEnd = (event: DragEndEvent) => {
        const { over, active } = event;

        // Check if the item was dropped over a valid shelf
        if (over && over.id && active.data.current) {
            const shelfId = over.id as string;
            const fieldData = active.data.current;

            const newField: DroppedField = {
                id: `${fieldData.source}-${fieldData.fieldId}`,
                name: fieldData.fieldName,
                source: fieldData.source,
            };

            // Add the field to the correct shelf's state, avoiding duplicates
            if (shelfId === 'rows') {
                setRowFields(prev => prev.find(f => f.id === newField.id) ? prev : [...prev, newField]);
            } else if (shelfId === 'values') {
                setValueFields(prev => prev.find(f => f.id === newField.id) ? prev : [...prev, newField]);
            } else if (shelfId === 'filters') {
                setFilterFields(prev => prev.find(f => f.id === newField.id) ? prev : [...prev, newField]);
            }
        }
    };
    
    // This function handles removing a field "pill" from a shelf
    const handleRemoveField = (shelfId: string, fieldId: string) => {
        if (shelfId === 'rows') {
            setRowFields(prev => prev.filter(f => f.id !== fieldId));
        } else if (shelfId === 'values') {
            setValueFields(prev => prev.filter(f => f.id !== fieldId));
        } else if (shelfId === 'filters') {
            setFilterFields(prev => prev.filter(f => f.id !== fieldId));
        }
    };

    return (
        <DndContext onDragEnd={handleDragEnd}>
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: 'grey.100' }}>
                <AppBar position="static" color="default" elevation={1}>
                    <Toolbar variant="dense">
                        <IconButton edge="start" color="inherit" onClick={() => navigate('/dashboard/reports')} sx={{ mr: 2 }}>
                            <ArrowBackIcon />
                        </IconButton>
                        <Typography variant="h6" sx={{ flexGrow: 1 }}>
                            Analysis Studio
                        </Typography>
                        <Button variant="contained" color="primary">Save Analysis</Button>
                    </Toolbar>
                </AppBar>

                <Box sx={{ display: 'flex', flexGrow: 1, p: 2, gap: 2, overflow: 'hidden' }}>
                    <Paper variant="outlined" sx={{ width: '250px', flexShrink: 0, overflowY: 'auto' }}>
                        <DataPanel />
                    </Paper>

                    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, gap: 2 }}>
                        <Paper variant="outlined" sx={{ p: 2 }}>
                            <ConfigurationShelves
                                rowFields={rowFields}
                                valueFields={valueFields}
                                filterFields={filterFields}
                                onRemoveField={handleRemoveField}
                            />
                        </Paper>

                        <Paper variant="outlined" sx={{ flexGrow: 1, p: 2 }}>
                            <PreviewCanvas
                                rowFields={rowFields}
                                valueFields={valueFields}
                                filterFields={filterFields}
                            />
                        </Paper>
                    </Box>
                </Box>
            </Box>
        </DndContext>
    );
};

export default AnalysisStudio;