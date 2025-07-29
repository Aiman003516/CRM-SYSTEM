// src/components/ReportBuilder.tsx
import React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

// --- Material-UI Imports ---
import {
    Box,
    Typography,
    Paper,
    Button,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    TextField,
    Stack,
    IconButton,
    ToggleButtonGroup,
    ToggleButton,
    CircularProgress
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';

// --- MUI Icon Imports ---
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import BarChartIcon from '@mui/icons-material/BarChart';
import PieChartIcon from '@mui/icons-material/PieChart';
import TableChartIcon from '@mui/icons-material/TableChart';

// --- Type Definitions for the Report Builder ---
interface FilterRule {
  id: number;
  field: string;
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=';
  value: string;
}

// --- Configuration for Dynamic Fields ---
const dataSources = [
    { value: 'tasks', label: 'المهام' },
    { value: 'clients', label: 'العملاء' },
    { value: 'users', label: 'المستخدمين' },
];

const fieldOptions: { [key: string]: { value: string, label: string, type: 'string' | 'number' | 'date' }[] } = {
    tasks: [
        { value: 'status', label: 'الحالة', type: 'string' },
        { value: 'type', label: 'النوع', type: 'string' },
        { value: 'dueDate', label: 'تاريخ الاستحقاق', type: 'date' },
    ],
    clients: [
        { value: 'city', label: 'المدينة', type: 'string' },
        { value: 'legalEntity', label: 'الكيان القانوني', type: 'string' },
        { value: 'contractType', label: 'نوع التعاقد', type: 'string' },
    ],
    users: [
        { value: 'status', label: 'الحالة', type: 'string' },
        { value: 'jobTitle', label: 'المسمى الوظيفي', type: 'string' },
    ],
};


const ReportBuilder: React.FC = () => {
    const navigate = useNavigate();
    const { firmId, userProfile } = useAuth();
    const [isSaving, setIsSaving] = useState(false);

    // --- State for the entire report definition ---
    const [reportName, setReportName] = useState('');
    const [dataSource, setDataSource] = useState('');
    const [filters, setFilters] = useState<FilterRule[]>([]);
    const [groupBy, setGroupBy] = useState('');
    const [metric, setMetric] = useState('COUNT');
    const [visualization, setVisualization] = useState('table');

    const handleAddFilter = () => {
        setFilters([...filters, { id: Date.now(), field: '', operator: '==', value: '' }]);
    };

    const handleRemoveFilter = (id: number) => {
        setFilters(filters.filter(f => f.id !== id));
    };

    const handleFilterChange = (id: number, part: keyof Omit<FilterRule, 'id'>, value: string) => {
        setFilters(filters.map(f => f.id === id ? { ...f, [part]: value } : f));
    };
    
    const handleSaveReport = async () => {
        if (!reportName || !dataSource || !firmId || !userProfile) {
            alert("Please fill in all required fields.");
            return;
        }
        setIsSaving(true);
        try {
            const reportDefinition = {
                dataSource,
                filters: filters.filter(f => f.field && f.value),
                calculation: {
                    groupBy,
                    metric: { function: metric }
                },
                visualization
            };

            await addDoc(collection(db, "savedReports"), {
                reportName,
                firmId,
                definition: reportDefinition,
                createdBy: userProfile.nameAr,
                createdAt: serverTimestamp(),
            });
            
            navigate('/dashboard/reports');
        } catch (error) {
            console.error("Error saving report:", error);
            alert("Failed to save report. Please check the console for details.");
        } finally {
            setIsSaving(false);
        }
    };

    const currentFieldOptions = fieldOptions[dataSource] || [];

    return (
        <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: '900px', mx: 'auto' }} dir="rtl">
            <Typography variant="h4" fontWeight="bold" color="text.primary" gutterBottom>
                إنشاء تقرير مخصص
            </Typography>

            <Paper variant="outlined" sx={{ p: { xs: 2, md: 4 }, mt: 3 }}>
                <Stack spacing={4}>
                    {/* --- Step 1: Basic Info --- */}
                    <TextField
                        fullWidth
                        label="اسم التقرير"
                        value={reportName}
                        onChange={(e) => setReportName(e.target.value)}
                        required
                    />

                    {/* --- Step 2: Data Source --- */}
                    <FormControl fullWidth>
                        <InputLabel>مصدر البيانات</InputLabel>
                        <Select
                            value={dataSource}
                            label="مصدر البيانات"
                            onChange={(e: SelectChangeEvent) => setDataSource(e.target.value)}
                        >
                            {dataSources.map(ds => (
                                <MenuItem key={ds.value} value={ds.value}>{ds.label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* --- Step 3: Filters --- */}
                    {dataSource && (
                        <Box>
                            <Typography fontWeight="bold" gutterBottom>الفلاتر (اختياري)</Typography>
                            <Stack spacing={2}>
                                {filters.map(filter => (
                                    <Stack direction="row" spacing={1} key={filter.id} alignItems="center">
                                        <Select value={filter.field} onChange={(e) => handleFilterChange(filter.id, 'field', e.target.value)} sx={{ flex: 1 }}>
                                            {currentFieldOptions.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                                        </Select>
                                        <Select value={filter.operator} onChange={(e) => handleFilterChange(filter.id, 'operator', e.target.value as FilterRule['operator'])}>
                                            <MenuItem value="==">يساوي</MenuItem>
                                            <MenuItem value="!=">لا يساوي</MenuItem>
                                            <MenuItem value=">">أكبر من</MenuItem>
                                            <MenuItem value="<">أصغر من</MenuItem>
                                        </Select>
                                        <TextField value={filter.value} onChange={(e) => handleFilterChange(filter.id, 'value', e.target.value)} sx={{ flex: 1 }} />
                                        <IconButton onClick={() => handleRemoveFilter(filter.id)}><DeleteOutlineIcon /></IconButton>
                                    </Stack>
                                ))}
                                <Button onClick={handleAddFilter} variant="outlined" size="small" sx={{ alignSelf: 'flex-start' }}>
                                    إضافة فلتر
                                </Button>
                            </Stack>
                        </Box>
                    )}

                    {/* --- Step 4: Calculation --- */}
                    {dataSource && (
                         <Box>
                            <Typography fontWeight="bold" gutterBottom>الحسابات</Typography>
                            <Stack direction="row" spacing={2}>
                                <FormControl fullWidth>
                                    <InputLabel>تجميع حسب</InputLabel>
                                    <Select value={groupBy} label="تجميع حسب" onChange={(e: SelectChangeEvent) => setGroupBy(e.target.value)}>
                                        {currentFieldOptions.map(opt => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                                    </Select>
                                </FormControl>
                                <FormControl fullWidth>
                                    <InputLabel>احسب</InputLabel>
                                    <Select value={metric} label="احسب" onChange={(e: SelectChangeEvent) => setMetric(e.target.value)}>
                                        <MenuItem value="COUNT">عدد العناصر</MenuItem>
                                    </Select>
                                </FormControl>
                             </Stack>
                        </Box>
                    )}
                    
                    {/* --- Step 5: Visualization --- */}
                    <Box>
                         <Typography fontWeight="bold" gutterBottom>طريقة العرض</Typography>
                         <ToggleButtonGroup
                            value={visualization}
                            exclusive
                            onChange={(_event, newVal) => { if (newVal) setVisualization(newVal); }}
                            fullWidth
                         >
                            <ToggleButton value="table"><TableChartIcon sx={{ ml: 1 }}/> جدول</ToggleButton>
                            <ToggleButton value="bar_chart"><BarChartIcon sx={{ ml: 1 }}/> رسم بياني</ToggleButton>
                            <ToggleButton value="pie_chart"><PieChartIcon sx={{ ml: 1 }}/> رسم دائري</ToggleButton>
                         </ToggleButtonGroup>
                    </Box>
                </Stack>
            </Paper>

            {/* --- Actions --- */}
            <Stack direction="row" spacing={2} sx={{ mt: 4, justifyContent: 'flex-end' }}>
                <Button variant="outlined" color="inherit" onClick={() => navigate('/dashboard/reports')}>
                    إلغاء
                </Button>
                <Button variant="contained" onClick={handleSaveReport} disabled={isSaving || !reportName || !dataSource}>
                    {isSaving ? <CircularProgress size={24} color="inherit"/> : 'حفظ التقرير'}
                </Button>
            </Stack>
        </Box>
    );
};

export default ReportBuilder;