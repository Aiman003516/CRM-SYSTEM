// src/components/ReportEditor.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

// MUI Imports
import {
    Box, Paper, Typography, TextField, Button, CircularProgress,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    IconButton, Divider, Stack, Drawer, FormControl, InputLabel, Select, MenuItem, Alert
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SettingsIcon from '@mui/icons-material/Settings';
import CloseIcon from '@mui/icons-material/Close';

// Define types for the editor's state
interface ReportColumn {
    id: string;
    header: string;
    logic: {
        type: 'direct' | 'formula' | 'none';
        dataSource?: string;
        field?: string;
        aggregation?: 'SUM' | 'AVG' | 'COUNT' | 'NONE';
        formula?: string;
    };
}

interface ReportData {
    reportName: string;
    description: string;
    status: 'draft' | 'completed';
    columns: ReportColumn[];
    executableDefinition?: any; // To store the result from the AI translator
}

interface ReportResult {
    [key: string]: string | number;
}

const DATA_SOURCES = ['clients', 'tasks', 'users', 'reps', 'services'];
const FIELDS_BY_DATASOURCE: { [key: string]: string[] } = {
    clients: ['nameAr', 'nameEn', 'city', 'legalEntity', 'contractType', 'totalSales', 'totalRefunds'],
    tasks: ['title', 'status', 'type', 'dueDate'],
    users: ['nameAr', 'nameEn', 'status', 'jobTitle'],
    reps: ['nameAr', 'nameEn', 'commission'],
    services: ['serviceName', 'price'],
};


const ReportEditor: React.FC = () => {
    const { reportId } = useParams<{ reportId: string }>();
    const navigate = useNavigate();
    const { user, hasPermission } = useAuth();

    // Component State
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isConfigDrawerOpen, setConfigDrawerOpen] = useState(false);
    const [selectedColumn, setSelectedColumn] = useState<ReportColumn | null>(null);
    
    // Action States
    const [isSaving, setIsSaving] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState('');

    // Report Results State
    const [reportResults, setReportResults] = useState<ReportResult[]>([]);
    const [reportHeaders, setReportHeaders] = useState<string[]>([]);

    useEffect(() => {
        if (!reportId) return;
        const docRef = doc(db, 'savedReports', reportId);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data() as ReportData;
                if (!data.columns) {
                    data.columns = [];
                }
                setReportData(data);
            } else {
                console.error("Report not found");
                navigate('/dashboard/reports');
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [reportId, navigate]);

    const handleReportNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!reportData) return;
        setReportData({ ...reportData, reportName: e.target.value });
    };

    const handleAddColumn = () => {
        if (!reportData) return;
        const newColumn: ReportColumn = {
            id: `col_${Date.now()}`,
            header: 'New Column',
            logic: { type: 'none' }
        };
        setReportData({ ...reportData, columns: [...reportData.columns, newColumn] });
    };
    
    const handleOpenConfig = (column: ReportColumn) => {
        setSelectedColumn(JSON.parse(JSON.stringify(column))); // Deep copy to avoid state mutation issues
        setConfigDrawerOpen(true);
    };

    const handleUpdateColumn = (updatedColumn: ReportColumn) => {
        if (!reportData || !selectedColumn) return;
        const newColumns = reportData.columns.map(c => c.id === updatedColumn.id ? updatedColumn : c);
        setReportData({ ...reportData, columns: newColumns });
    };
    
    const handleDeleteColumn = (columnId: string) => {
        if (!reportData) return;
        const newColumns = reportData.columns.filter(c => c.id !== columnId);
        setReportData({ ...reportData, columns: newColumns });
        setConfigDrawerOpen(false);
        setSelectedColumn(null);
    };

    const handleSaveReport = async () => {
        if (!reportId || !reportData) return;
        setIsSaving(true);
        setError('');
        try {
            const functions = getFunctions();
            const buildReportDefinition = httpsCallable(functions, 'buildReportDefinitionFromEditor');
            const result: any = await buildReportDefinition({ editorConfig: { columns: reportData.columns } });
            
            const executableDefinition = result.data;
            
            const reportRef = doc(db, "savedReports", reportId);
            await updateDoc(reportRef, {
                reportName: reportData.reportName,
                columns: reportData.columns,
                status: 'completed',
                executableDefinition: executableDefinition // Save the executable definition
            });

        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Failed to save the report definition.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRunReport = async () => {
        if (!reportData?.executableDefinition) {
            setError('You must save the report first to build its definition.');
            return;
        }
        setIsRunning(true);
        setError('');
        setReportResults([]);
        setReportHeaders([]);

        try {
            const token = await user?.getIdToken();
            const response = await fetch('https://us-central1-crm-c-6d7ef.cloudfunctions.net/generateCustomReport', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ data: reportData.executableDefinition })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error.message || 'Failed to generate report.');
            }

            const result = await response.json();
            const resultsData = result.data.results;
            
            if (resultsData && resultsData.length > 0) {
                setReportHeaders(Object.keys(resultsData[0]));
                setReportResults(resultsData);
            }

        } catch (err: any) {
            console.error(err);
            setError(err.message);
        } finally {
            setIsRunning(false);
        }
    };


    if (isLoading) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    if (!reportData || !hasPermission('reports', 'write')) {
        return <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="error">Report not found or permission denied.</Typography></Box>;
    }

    const renderLogicPreview = (col: ReportColumn) => {
        // --- UPDATED: This logic correctly handles the "NONE" aggregation case ---
        switch (col.logic.type) {
            case 'direct':
                const aggregationText = col.logic.aggregation && col.logic.aggregation !== 'NONE' 
                    ? `${col.logic.aggregation}(` 
                    : '';
                const fieldText = `${col.logic.dataSource || ''}.${col.logic.field || ''}`;
                const closingText = aggregationText ? ')' : '';
                return `${aggregationText}${fieldText}${closingText}`;
            case 'formula':
                return `Formula: ${col.logic.formula}`;
            default:
                return <Typography color="text.secondary" fontStyle="italic" variant="body2">Click settings to configure</Typography>;
        }
    };

    return (
        <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} mb={1.5}>
                    <TextField
                        value={reportData.reportName}
                        onChange={handleReportNameChange}
                        variant="standard"
                        sx={{ '& .MuiInput-underline:before': { borderBottom: '2px solid transparent' }, '& .MuiInput-underline:hover:not(.Mui-disabled):before': { borderBottom: '2px solid #ccc' }, '& .MuiInputBase-input': { fontSize: '1.5rem', fontWeight: 'bold' } }}
                    />
                     <Box>
                        <LoadingButton size="small" loading={isSaving} variant="outlined" sx={{ mr: 2 }} onClick={handleSaveReport}>Save Report</LoadingButton>
                        <LoadingButton size="small" loading={isRunning} variant="contained" color="primary" onClick={handleRunReport} disabled={reportData.status === 'draft'}>Run Report</LoadingButton>
                    </Box>
                </Stack>
                <Divider />
                {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            </Paper>

            <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
                <Table size="small">
                    <TableHead sx={{ bgcolor: 'grey.100' }}>
                        <TableRow>
                            {reportData.columns.map(col => (
                                <TableCell key={col.id} align="center" sx={{ fontWeight: 'bold', py: 0.5 }}>
                                    <Stack direction="row" alignItems="center" justifyContent="center" spacing={1}>
                                        <Typography variant="body2">{col.header}</Typography>
                                        <IconButton size="small" onClick={() => handleOpenConfig(col)}>
                                            <SettingsIcon sx={{ fontSize: '1rem' }} />
                                        </IconButton>
                                    </Stack>
                                </TableCell>
                            ))}
                            <TableCell align="center" sx={{ py: 0.5 }}>
                                <Button size="small" startIcon={<AddIcon />} onClick={handleAddColumn}>
                                    Add Column
                                </Button>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow>
                            {reportData.columns.map(col => (
                                <TableCell key={col.id} align="center">
                                    <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'grey.50' }}>
                                        {renderLogicPreview(col)}
                                    </Paper>
                                </TableCell>
                            ))}
                            <TableCell />
                        </TableRow>
                    </TableBody>
                </Table>
            </TableContainer>

            {reportResults.length > 0 && (
                <Paper variant='outlined' sx={{ mt: 4 }}>
                    <Typography variant='h6' sx={{ p: 2 }}>Report Results</Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    {reportHeaders.map(header => <TableCell key={header}>{header}</TableCell>)}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {reportResults.map((row, index) => (
                                    <TableRow key={index}>
                                        {reportHeaders.map(header => <TableCell key={header}>{row[header]}</TableCell>)}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            )}

            <Drawer anchor="right" open={isConfigDrawerOpen} onClose={() => setConfigDrawerOpen(false)}>
                {selectedColumn && (
                    <Box sx={{ width: 350, p: 3 }} role="presentation">
                        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                             <Typography variant="h6" fontWeight="bold">Configure Column</Typography>
                             <IconButton onClick={() => setConfigDrawerOpen(false)}><CloseIcon /></IconButton>
                        </Stack>
                        <Divider />
                        <Stack spacing={3} mt={3}>
                            <TextField
                                label="Column Header"
                                value={selectedColumn.header}
                                onChange={(e) => setSelectedColumn({ ...selectedColumn, header: e.target.value })}
                            />
                            <FormControl fullWidth>
                                <InputLabel>Logic Type</InputLabel>
                                <Select
                                    label="Logic Type"
                                    value={selectedColumn.logic.type}
                                    onChange={(e) => setSelectedColumn({ ...selectedColumn, logic: { type: e.target.value as any }})}
                                >
                                    <MenuItem value="none">None</MenuItem>
                                    <MenuItem value="direct">Direct Field</MenuItem>
                                    <MenuItem value="formula">Formula</MenuItem>
                                </Select>
                            </FormControl>
                            
                            {selectedColumn.logic.type === 'direct' && (
                                <Paper variant="outlined" sx={{ p: 2 }}>
                                    <Stack spacing={2}>
                                        <FormControl fullWidth>
                                            <InputLabel>Data Source</InputLabel>
                                            <Select label="Data Source" value={selectedColumn.logic.dataSource || ''} onChange={(e) => setSelectedColumn({...selectedColumn, logic: {...selectedColumn.logic, dataSource: e.target.value, field: ''}})}>
                                                {DATA_SOURCES.map(ds => <MenuItem key={ds} value={ds}>{ds}</MenuItem>)}
                                            </Select>
                                        </FormControl>
                                        <FormControl fullWidth disabled={!selectedColumn.logic.dataSource}>
                                            <InputLabel>Field</InputLabel>
                                            <Select label="Field" value={selectedColumn.logic.field || ''} onChange={(e) => setSelectedColumn({...selectedColumn, logic: {...selectedColumn.logic, field: e.target.value}})}>
                                                {(FIELDS_BY_DATASOURCE[selectedColumn.logic.dataSource || ''] || []).map(f => <MenuItem key={f} value={f}>{f}</MenuItem>)}
                                            </Select>
                                        </FormControl>
                                        <FormControl fullWidth>
                                            <InputLabel>Aggregation</InputLabel>
                                            <Select label="Aggregation" value={selectedColumn.logic.aggregation || 'NONE'} onChange={(e) => setSelectedColumn({...selectedColumn, logic: {...selectedColumn.logic, aggregation: e.target.value as any}})}>
                                                <MenuItem value="NONE">None (Group By)</MenuItem>
                                                <MenuItem value="SUM">Sum</MenuItem>
                                                <MenuItem value="AVG">Average</MenuItem>
                                                <MenuItem value="COUNT">Count</MenuItem>
                                            </Select>
                                        </FormControl>
                                    </Stack>
                                </Paper>
                            )}
                             {selectedColumn.logic.type === 'formula' && (
                                 <TextField
                                    label="Formula"
                                    placeholder="e.g., [Column A] - [Column B]"
                                    value={selectedColumn.logic.formula || ''}
                                    onChange={(e) => setSelectedColumn({...selectedColumn, logic: {...selectedColumn.logic, formula: e.target.value }})}
                                 />
                             )}
                             <Button fullWidth variant="contained" onClick={() => { handleUpdateColumn(selectedColumn); setConfigDrawerOpen(false); }}>Apply</Button>
                             <Button fullWidth variant="text" color="error" startIcon={<DeleteIcon />} onClick={() => handleDeleteColumn(selectedColumn.id)}>Delete Column</Button>
                        </Stack>
                    </Box>
                )}
            </Drawer>
        </Box>
    );
};

export default ReportEditor;