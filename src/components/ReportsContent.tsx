// src/components/ReportsContent.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db } from '../firebase';

import { ResourceDataTable, type ColumnDefinition } from './ResourceDataTable';
import type { TableDensity } from './DensityMenu';

import {
    Box,
    Button,
    Typography,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    TextField,
    DialogActions,
    Stack,
    Paper,
    IconButton,
    InputAdornment,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Divider
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArticleIcon from '@mui/icons-material/Article';

// Define the structure of a saved report document
interface SavedReport {
  id: string;
  reportName: string;
  description?: string;
  status: 'draft' | 'completed';
  createdBy?: string;
  ownerName?: string;
  createdAt: {
    toDate: () => Date;
  } | null;
  lastModifiedAt?: {
      toDate: () => Date;
  } | null;
  lastModifiedBy?: string;
}

// --- PLAN IMPLEMENTATION (Phase 1): Define type for gateway suggestions ---
interface ReportSuggestion extends SavedReport {
    similarity?: number;
}


const ReportsContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId } = useAuth();
    const navigate = useNavigate();
    
    const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[]>(['reportName', 'status', 'createdAt', 'actions']);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedReportForDetails, setSelectedReportForDetails] = useState<SavedReport | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [isCreatingWithAi, setIsCreatingWithAi] = useState(false);
    const [naturalLanguageQuery, setNaturalLanguageQuery] = useState('');
    
    // --- PLAN IMPLEMENTATION (Phase 1): New state for the Intelligent Gateway ---
    const [gatewaySuggestions, setGatewaySuggestions] = useState<ReportSuggestion[]>([]);
    const [isGatewayLoading, setIsGatewayLoading] = useState(false);
    const [isSuggestionsModalOpen, setIsSuggestionsModalOpen] = useState(false);
    
    const panelHeight = 145;

    useEffect(() => {
        if (!firmId) return;

        const reportsQuery = query(
            collection(db, "savedReports"),
            where("firmId", "==", firmId),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(reportsQuery, (snapshot) => {
            const reportsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as SavedReport));
            setSavedReports(reportsData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching saved reports:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [firmId]);
    
    useEffect(() => {
        if (selectedIds.length === 1) {
            const selectedReport = savedReports.find(r => r.id === selectedIds[0]);
            setSelectedReportForDetails(selectedReport || null);
        } else {
            setSelectedReportForDetails(null);
        }
    }, [selectedIds, savedReports]);

    const handleCreateBlankReport = async () => {
        if (!firmId || !user || !userProfile) return;
        const newReport = {
            firmId,
            reportName: "Untitled Report",
            description: "A new blank report.",
            status: "draft" as const,
            createdAt: serverTimestamp(),
            createdBy: user.uid,
            ownerName: userProfile.nameAr
        };
        const docRef = await addDoc(collection(db, "savedReports"), newReport);
        navigate(`/dashboard/reports/edit/${docRef.id}`);
    };
    
    const handleCreateWithAI = async () => {
        if (!prompt || !firmId || !user || !userProfile) return;
        setIsCreatingWithAi(true);
        try {
            // This logic can be enhanced later. For now, it creates a blank report.
            const newReport = {
                firmId,
                reportName: "AI Assisted Report",
                description: prompt,
                status: "draft" as const,
                columns: [],
                createdAt: serverTimestamp(),
                createdBy: user.uid,
                ownerName: userProfile.nameAr
            };

            const docRef = await addDoc(collection(db, "savedReports"), newReport);
            setIsModalOpen(false);
            setPrompt('');
            navigate(`/dashboard/reports/edit/${docRef.id}`);
            
        } catch (error) {
            console.error("Failed to create report with AI", error);
        } finally {
            setIsCreatingWithAi(false);
        }
    };

    // --- PLAN IMPLEMENTATION (Phase 1): Refactored function for Intelligent Gateway ---
    const handleGenerateDynamicReport = async () => {
        if (!naturalLanguageQuery.trim()) return;
        
        setIsGatewayLoading(true);
        setGatewaySuggestions([]);

        try {
            const functions = getFunctions();
            const findSimilarSavedReports = httpsCallable(functions, 'findSimilarSavedReports');
            const result: any = await findSimilarSavedReports({ query: naturalLanguageQuery });
            
            const suggestions = result.data.results;

            if (suggestions && suggestions.length > 0) {
                setGatewaySuggestions(suggestions);
                setIsSuggestionsModalOpen(true);
            } else {
                // No suggestions found, generate a new report
                navigate('/dashboard/reports/viewer', { state: { query: naturalLanguageQuery } });
            }

        } catch (error) {
            console.error("Error finding similar reports, generating new one.", error);
            // Fallback to generating a new report if the search fails
            navigate('/dashboard/reports/viewer', { state: { query: naturalLanguageQuery } });
        } finally {
            setIsGatewayLoading(false);
        }
    };
    
    const handleRowClick = (report: SavedReport) => {
        const isSelected = selectedIds.length === 1 && selectedIds[0] === report.id;
        setSelectedIds(isSelected ? [] : [report.id]);
    };
    
    const filteredReports = useMemo(() => {
        if (!savedReports) return [];
        if (!searchTerm) return savedReports;
        const lowercasedFilter = searchTerm.toLowerCase();
        return savedReports.filter(report =>
            report.reportName.toLowerCase().includes(lowercasedFilter)
        );
    }, [savedReports, searchTerm]);

    const reportColumns: ColumnDefinition<SavedReport>[] = useMemo(() => [
        { key: 'reportName', label: 'اسم التقرير' },
        { 
            key: 'status', 
            label: 'الحالة', 
            render: (report) => <Chip label={report.status === 'draft' ? 'مسودة' : 'مكتمل'} color={report.status === 'draft' ? 'warning' : 'success'} size="small" />
        },
        { 
            key: 'createdAt', 
            label: 'تاريخ الإنشاء', 
            render: (report) => report.createdAt?.toDate().toLocaleDateString() || '...' 
        },
        {
            key: 'actions',
            label: 'إجراء',
            render: (report) => (
                <Button
                    size="small"
                    variant="contained"
                    startIcon={<PlayArrowIcon />}
                    onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/dashboard/reports/edit/${report.id}`);
                    }}
                >
                    عرض / تعديل
                </Button>
            )
        }
    ], [navigate]);

    if (!hasPermission('reports', 'read')) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="error">ليس لديك الصلاحية لعرض التقارير.</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, height: '100%', display: 'flex', flexDirection: 'column' }} dir="rtl">
            
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" component="h2" fontWeight="bold">
                    مولد التقارير التفاعلية
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                    اطرح سؤالاً بلغة واضحة للحصول على تقرير تفاعلي فوري.
                </Typography>
                <Stack direction="row" spacing={1}>
                     <TextField
                        fullWidth
                        variant="outlined"
                        placeholder="مثال: 'اعرض لي إجمالي المبيعات حسب المدينة لأخر 3 أشهر'"
                        value={naturalLanguageQuery}
                        onChange={(e) => setNaturalLanguageQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGenerateDynamicReport()}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <AutoFixHighIcon color="primary" />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <LoadingButton 
                        variant="contained" 
                        size="large" 
                        onClick={handleGenerateDynamicReport}
                        disabled={!naturalLanguageQuery.trim()}
                        loading={isGatewayLoading} // <-- PLAN IMPLEMENTATION (Phase 1)
                        sx={{ px: 4, whiteSpace: 'nowrap' }}
                        endIcon={<ArrowForwardIcon />}
                    >
                        إنشاء
                    </LoadingButton>
                </Stack>
            </Paper>

            <Box sx={{ 
                flexGrow: 1, 
                overflow: 'hidden',
                height: selectedReportForDetails ? `calc(100% - ${panelHeight}px)` : '100%',
                transition: 'height 0.3s ease-in-out',
            }}>
                <ResourceDataTable
                    resourceName="التقارير المحفوظة"
                    // ... (rest of the data table props are unchanged)
                    resourceSubtitle="انقر نقراً مزدوجاً على تقرير لتعديله أو تشغيله"
                    allColumns={reportColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={() => { console.log("Pref saved"); }}
                    data={filteredReports}
                    isLoading={isLoading}
                    error={null}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    onRowClick={handleRowClick}
                    onRowDoubleClick={(item) => navigate(`/dashboard/reports/edit/${item.id}`)}
                    onAdd={() => {}} 
                    onDelete={() => {}}
                    onExport={() => alert("Export not implemented.")}
                    canWrite={false}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                    filterFieldOptions={[]}
                    onApplyFilters={() => {}}
                    showColumnManager={false}
                    showFilter={false}
                    showDensity={false}
                    showExport={false}
                    customToolbarActions={
                        hasPermission('reports', 'write') && (
                            <Stack direction="row" spacing={1}>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="primary"
                                    startIcon={<AutoFixHighIcon />}
                                    onClick={() => setIsModalOpen(true)}
                                >
                                    إنشاء باستخدام المحرر
                                </Button>
                                <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<AddCircleOutlineIcon />}
                                    onClick={handleCreateBlankReport}
                                >
                                    إنشاء تقرير فارغ
                                </Button>
                            </Stack>
                        )
                    }
                />
            </Box>
            
            {selectedReportForDetails && (
                 <Paper 
                    square
                    elevation={3}
                    sx={{
                        height: `${panelHeight}px`,
                        flexShrink: 0,
                        p: 2,
                        borderTop: 1,
                        borderColor: 'divider',
                        backgroundColor: 'background.paper',
                        overflow: 'auto'
                    }}
                >
                    <Box sx={{ position: 'relative' }}>
                        <IconButton onClick={() => setSelectedIds([])} sx={{ position: 'absolute', top: -12, right: -12 }}><CloseIcon /></IconButton>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>
                            سجل بيانات التقرير: {selectedReportForDetails.reportName}
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المنشئ:</Typography> {selectedReportForDetails.ownerName || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedReportForDetails.createdAt?.toDate().toLocaleString() || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedReportForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedReportForDetails.lastModifiedAt?.toDate().toLocaleString() || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            {/* --- Unchanged Modal for creating with AI editor --- */}
            <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>إنشاء تقرير باستخدام المحرر الموجه</DialogTitle>
                <DialogContent>
                     <Typography color="text.secondary" sx={{ mb: 2 }}>
                        صف التقرير الذي تريده، وسيقوم النظام بإنشاء مسودة أولية لك في المحرر.
                    </Typography>
                    <TextField autoFocus multiline rows={4} margin="dense" id="prompt" label="وصف التقرير" type="text" fullWidth variant="outlined" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsModalOpen(false)}>إلغاء</Button>
                    <LoadingButton onClick={handleCreateWithAI} loading={isCreatingWithAi} variant="contained">
                        إنشاء مسودة التقرير
                    </LoadingButton>
                </DialogActions>
            </Dialog>

            {/* --- PLAN IMPLEMENTATION (Phase 1): New Modal for showing suggestions --- */}
            <Dialog open={isSuggestionsModalOpen} onClose={() => setIsSuggestionsModalOpen(false)} fullWidth maxWidth="md">
                <DialogTitle fontWeight="bold">تقارير مقترحة</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary" sx={{ mb: 2 }}>
                        وجدنا بعض التقارير المحفوظة التي قد تجيب على سؤالك. يمكنك عرض أحدها أو المتابعة لإنشاء تقرير جديد.
                    </Typography>
                    <List>
                        {gatewaySuggestions.map((report) => (
                            <ListItem key={report.id} disablePadding>
                                <ListItemButton onClick={() => navigate(`/dashboard/reports/edit/${report.id}`)}>
                                    <ListItemIcon>
                                        <ArticleIcon />
                                    </ListItemIcon>
                                    <ListItemText primary={report.reportName} secondary={report.description} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </DialogContent>
                <Divider />
                <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
                    <Button onClick={() => setIsSuggestionsModalOpen(false)}>إغلاق</Button>
                    <Button 
                        variant="contained" 
                        onClick={() => {
                            setIsSuggestionsModalOpen(false);
                            navigate('/dashboard/reports/viewer', { state: { query: naturalLanguageQuery } });
                        }}
                    >
                        المتابعة لإنشاء تقرير جديد
                    </Button>
                </DialogActions>
            </Dialog>

        </Box>
    );
};

export default ReportsContent;