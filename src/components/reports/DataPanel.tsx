// src/components/reports/DataPanel.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useDraggable } from '@dnd-kit/core';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { getFunctions, httpsCallable } from 'firebase/functions';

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
    Button,
    Divider,
    Skeleton,
    Stack
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import NumbersIcon from '@mui/icons-material/Numbers';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

// --- Type Definitions for Clarity and Safety ---
interface DataField {
    id: string;
    displayName: string;
    type: 'text' | 'number' | 'date';
    formula?: string; // For AI-suggested fields
}
interface DataSource {
    displayName: string;
    fields: DataField[];
}
interface DataSchema {
    [key: string]: DataSource;
}

// This object defines the schema of the data available for reporting.
const DATA_SCHEMA: DataSchema = {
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
const DraggableField: React.FC<{ field: DataField, source: string }> = ({ field, source }) => {
    const { attributes, listeners, setNodeRef } = useDraggable({
        id: `field-${source}-${field.id}`,
        data: {
            fieldId: field.id,
            fieldName: field.displayName,
            source: source,
            type: field.type,
            formula: field.formula, // Pass the formula if it exists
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
            sx={{ cursor: 'grab', py: 0.5, '&:hover': { bgcolor: 'action.hover' }, borderRadius: 1 }}
        >
            <ListItemIcon sx={{ minWidth: '32px' }}>{getIcon(field.type)}</ListItemIcon>
            <ListItemText primary={field.displayName} />
        </ListItem>
    );
};

// Type for uploaded data sources
interface ExternalSource {
    name: string;
    fields: DataField[];
}

export const DataPanel: React.FC = () => {
    const [externalData, setExternalData] = useState<ExternalSource | null>(null);
    const [aiSuggestions, setAiSuggestions] = useState<DataField[]>([]);
    const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(true);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const fetchSuggestions = async () => {
            setIsSuggestionsLoading(true);
            try {
                const functions = getFunctions();
                const getAiFieldSuggestions = httpsCallable(functions, 'getAiFieldSuggestions');
                
                const suggestionsPromises = Object.entries(DATA_SCHEMA).map(([sourceKey, sourceValue]) => 
                    getAiFieldSuggestions({
                        dataSourceName: sourceKey,
                        fields: sourceValue.fields,
                    })
                );

                const results = await Promise.all(suggestionsPromises);
                const allSuggestions = results.flatMap(result => (result.data as any[]).map((suggestion): DataField => ({
                    id: suggestion.name.replace(/\s+/g, ''), // Create a simple ID
                    displayName: suggestion.name,
                    formula: suggestion.formula,
                    type: 'number' // Calculated fields are usually numbers
                })));
                setAiSuggestions(allSuggestions);

            } catch (error) {
                console.error("Could not fetch AI suggestions:", error);
            } finally {
                setIsSuggestionsLoading(false);
            }
        };
        fetchSuggestions();
    }, []);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (fileExtension === 'csv') {
            reader.onload = (e) => {
                const text = e.target?.result;
                Papa.parse(text as string, {
                    header: true,
                    skipEmptyLines: true,
                    complete: (results) => {
                        const headers = results.meta.fields;
                        if (headers) {
                            setExternalData({
                                name: file.name,
                                fields: headers.map(h => ({ id: h, displayName: h, type: 'text' })),
                            });
                        }
                    },
                });
            };
            reader.readAsText(file);
        } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
            reader.onload = (e) => {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json<any>(worksheet);
                if (json.length > 0) {
                    const headers = Object.keys(json[0]);
                    setExternalData({
                        name: file.name,
                        fields: headers.map(h => ({ id: h, displayName: h, type: 'text' })),
                    });
                }
            };
            reader.readAsArrayBuffer(file);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <Box p={1}>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            />
            <Button fullWidth variant="outlined" startIcon={<UploadFileIcon />} onClick={handleUploadClick} sx={{ mb: 2 }}>
                Upload File
            </Button>
            <Divider />

            <Accordion defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Stack direction="row" spacing={1} alignItems="center">
                        <AutoAwesomeIcon color="primary" />
                        <Typography fontWeight="bold" color="primary">AI Suggestions</Typography>
                    </Stack>
                </AccordionSummary>
                <AccordionDetails sx={{ p: 0 }}>
                    <List dense>
                        {isSuggestionsLoading ? (
                            <>
                                <Skeleton variant="text" sx={{ m: 1, fontSize: '2rem' }} />
                                <Skeleton variant="text" sx={{ m: 1, fontSize: '2rem' }} />
                            </>
                        ) : aiSuggestions.length > 0 ? (
                            aiSuggestions.map((field) => (
                                <DraggableField key={field.id} field={field} source="ai_calculated" />
                            ))
                        ) : (
                            <ListItem><ListItemText secondary="No suggestions available." /></ListItem>
                        )}
                    </List>
                </AccordionDetails>
            </Accordion>
            
            {externalData && (
                <Accordion defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography fontWeight="bold" color="secondary">
                            {externalData.name}
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ p: 0 }}>
                        <List dense>
                            {externalData.fields.map((field) => (
                                <DraggableField key={field.id} field={field} source={externalData.name} />
                            ))}
                        </List>
                    </AccordionDetails>
                </Accordion>
            )}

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