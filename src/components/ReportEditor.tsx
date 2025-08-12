// src/components/ReportEditor.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// MUI Imports
import {
    Box, Paper, Typography, TextField, Button, CircularProgress,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    IconButton, Divider, Stack, Drawer, FormControl, InputLabel, Select, MenuItem, Alert,
    Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SettingsIcon from '@mui/icons-material/Settings';
import CloseIcon from '@mui/icons-material/Close';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';

interface FieldMapping {
    value: string;
    label: string;
}
const DATA_SOURCES = ['clients', 'tasks', 'users', 'reps', 'services'];
const FIELDS_BY_DATASOURCE: { [key: string]: FieldMapping[] } = {
    clients: [
        { value: 'nameAr', label: 'اسم العميل (عربي)' },
        { value: 'nameEn', label: 'الاسم (انجليزي)' },
        { value: 'city', label: 'المدينة' },
        { value: 'legalEntity', label: 'الكيان القانوني' },
        { value: 'contractType', label: 'نوع التعاقد' },
        { value: 'totalSales', label: 'إجمالي المبيعات' },
        { value: 'totalRefunds', label: 'إجمالي المرتجعات' }
    ],
    tasks: [
        { value: 'title', label: 'عنوان المهمة' },
        { value: 'status', label: 'الحالة' },
        { value: 'type', label: 'النوع' },
        { value: 'dueDate', label: 'تاريخ الاستحقاق' }
    ],
    users: [
        { value: 'nameAr', label: 'اسم المستخدم (عربي)' },
        { value: 'nameEn', label: 'اسم المستخدم (انجليزي)' },
        { value: 'status', label: 'الحالة' },
        { value: 'jobTitle', label: 'المسمى الوظيفي' }
    ],
    reps: [
        { value: 'nameAr', label: 'اسم المندوب (عربي)' },
        { value: 'nameEn', label: 'اسم المندوب (انجليزي)' },
        { value: 'commission', label: 'العمولة' }
    ],
    services: [
        { value: 'serviceName', label: 'اسم الخدمة' },
        { value: 'price', label: 'السعر' }
    ],
};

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
    executableDefinition?: any;
}

interface ReportResult {
    [key: string]: string | number;
}

const DraggableHeaderCell: React.FC<{ column: ReportColumn; onConfigure: (col: ReportColumn) => void }> = ({ column, onConfigure }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: column.id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        fontWeight: 'bold',
        py: 0.5,
        cursor: 'grab',
        touchAction: 'none',
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <TableCell ref={setNodeRef} style={style} align="center" sx={{ border: '1px solid #eee' }}>
            <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} {...attributes} {...listeners}>
                <DragIndicatorIcon sx={{ fontSize: '1.2rem', color: 'text.secondary', cursor: 'grab' }} />
                <Typography variant="body2" noWrap>{column.header}</Typography>
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); onConfigure(column); }}>
                    <SettingsIcon sx={{ fontSize: '1rem' }} />
                </IconButton>
            </Stack>
        </TableCell>
    );
};


const ReportEditor: React.FC = () => {
    const { reportId } = useParams<{ reportId: string }>();
    const navigate = useNavigate();
    const { user, hasPermission } = useAuth();

    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isConfigDrawerOpen, setConfigDrawerOpen] = useState(false);
    const [selectedColumn, setSelectedColumn] = useState<ReportColumn | null>(null);
    
    const [isSaving, setIsSaving] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState('');

    const [reportResults, setReportResults] = useState<ReportResult[]>([]);
    const [reportHeaders, setReportHeaders] = useState<string[]>([]);
    const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);

    useEffect(() => {
        if (!reportId) return;
        const docRef = doc(db, 'savedReports', reportId);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data() as ReportData;
                if (!data.columns) { data.columns = []; }
                setReportData(data);
            } else {
                console.error("Report not found");
                navigate('/dashboard/reports');
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [reportId, navigate]);
    
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id && reportData) {
            const oldIndex = reportData.columns.findIndex(c => c.id === active.id);
            const newIndex = reportData.columns.findIndex(c => c.id === over.id);
            setReportData(prev => prev ? { ...prev, columns: arrayMove(prev.columns, oldIndex, newIndex) } : null);
        }
    };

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
        setSelectedColumn(JSON.parse(JSON.stringify(column)));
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
                executableDefinition: executableDefinition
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
                setIsResultsModalOpen(true);
            } else {
                setReportHeaders([]);
                setReportResults([]);
                setIsResultsModalOpen(true);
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
        switch (col.logic.type) {
            case 'direct':
                const selectedDataSource = FIELDS_BY_DATASOURCE[col.logic.dataSource || ''] || [];
                const selectedField = selectedDataSource.find(f => f.value === col.logic.field);
                const fieldLabel = selectedField ? selectedField.label : (col.logic.field || '');
                const aggregationText = col.logic.aggregation && col.logic.aggregation !== 'NONE' ? `${col.logic.aggregation}(` : '';
                const closingText = aggregationText ? ')' : '';
                return `${aggregationText}${fieldLabel}${closingText}`;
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
            
            {/* --- CORRECTED: DndContext and SortableContext now wrap the TableContainer --- */}
            <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={reportData.columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
                    <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
                        <Table size="small">
                            <TableHead sx={{ bgcolor: 'grey.100' }}>
                                <TableRow>
                                    {/* --- CORRECTED: The map is now directly inside the TableRow --- */}
                                    {reportData.columns.map(col => (
                                        <DraggableHeaderCell key={col.id} column={col} onConfigure={handleOpenConfig} />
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
                                        <TableCell key={col.id} align="center" sx={{ p: 1, border: '1px solid #eee' }}>
                                            <Paper elevation={0} sx={{ p: 1.5, bgcolor: 'grey.50', height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {renderLogicPreview(col)}
                                            </Paper>
                                        </TableCell>
                                    ))}
                                    <TableCell />
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TableContainer>
                </SortableContext>
            </DndContext>

            <Dialog open={isResultsModalOpen} onClose={() => setIsResultsModalOpen(false)} fullWidth maxWidth="lg">
                <DialogTitle>
                    <Typography variant="h6" fontWeight="bold">
                        Report Results: {reportData.reportName}
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    {reportResults.length > 0 ? (
                        <TableContainer component={Paper} variant="outlined">
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        {reportHeaders.map(header => <TableCell key={header} sx={{ fontWeight: 'bold' }}>{header}</TableCell>)}
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {reportResults.map((row, index) => (
                                        <TableRow key={index} hover>
                                            {reportHeaders.map(header => <TableCell key={header}>{row[header]}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) : (
                        <Typography color="text.secondary" align="center" sx={{p: 4}}>No results found for this report.</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsResultsModalOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>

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
                                                {(FIELDS_BY_DATASOURCE[selectedColumn.logic.dataSource || ''] || []).map(f => <MenuItem key={f.value} value={f.value}>{f.label}</MenuItem>)}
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
                                    placeholder="e.g., [Total Sales] - [Total Refunds]"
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