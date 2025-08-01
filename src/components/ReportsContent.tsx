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
    IconButton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CloseIcon from '@mui/icons-material/Close';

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
            const functions = getFunctions();
            const interpretReportRequest = httpsCallable(functions, 'interpretReportRequest');
            const result: any = await interpretReportRequest({ prompt });
            
            const { reportName, suggestedColumns } = result.data;

            const newReport = {
                firmId,
                reportName: reportName || "AI Generated Report",
                description: prompt,
                status: "draft" as const,
                columns: suggestedColumns.map((col: string) => ({ header: col, logic: null })),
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
                    disabled={report.status === 'draft'}
                    onClick={(e) => {
                        e.stopPropagation();
                        alert(`Running report: ${report.reportName}`);
                    }}
                >
                    تشغيل
                </Button>
            )
        }
    ], []);


    if (!hasPermission('reports', 'read')) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="error">ليس لديك الصلاحية لعرض التقارير.</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, height: '100%', display: 'flex', flexDirection: 'column' }} dir="rtl">
            
            <Box sx={{ 
                flexGrow: 1, 
                overflow: 'hidden',
                height: selectedReportForDetails ? `calc(100% - ${panelHeight}px)` : '100%',
                transition: 'height 0.3s ease-in-out',
            }}>
                <ResourceDataTable
                    resourceName="مركز التقارير"
                    resourceSubtitle="انقر نقراً مزدوجاً على تقرير لتعديله"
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
                    // --- UPDATED: Pass props to hide the toolbar buttons ---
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
                                    إنشاء باستخدام الذكاء الاصطناعي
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

            <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>إنشاء تقرير باستخدام الذكاء الاصطناعي</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary" sx={{ mb: 2 }}>
                        صف التقرير الذي تريده، وسيقوم الذكاء الاصطناعي باقتراح الأعمدة لك في المحرر.
                    </Typography>
                    <TextField
                        autoFocus
                        multiline
                        rows={4}
                        margin="dense"
                        id="prompt"
                        label="وصف التقرير"
                        type="text"
                        fullWidth
                        variant="outlined"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="مثال: 'تقرير المبيعات الشهري مع صافي الربح لكل مندوب'"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsModalOpen(false)}>إلغاء</Button>
                    <LoadingButton
                        onClick={handleCreateWithAI}
                        loading={isCreatingWithAi}
                        variant="contained"
                    >
                        إنشاء مسودة التقرير
                    </LoadingButton>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default ReportsContent;