// src/components/reports/ReportsContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { collection, query, where, onSnapshot, orderBy, doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { logAction } from '../../utils/logHelper';

import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { TableDensity } from '../shared/DensityMenu';

import {
    Box,
    Button,
    Typography,
    Chip,
    Stack,
    CircularProgress // Added for the loading indicator
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';

// Define the structure of a saved report document
interface SavedReport {
  id: string;
  reportName: string;
  status: 'draft' | 'completed';
  createdAt: {
    toDate: () => Date;
  } | null;
}

const ReportsContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth(); // Get authLoading state
    const navigate = useNavigate();
    
    const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Fetch user preferences for visible columns
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'reportsTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    setVisibleColumnKeys(['reportName', 'status', 'createdAt', 'actions']);
                }
            });
        }
    }, [user]);

    // Fetch saved reports from Firestore
    useEffect(() => {
        if (!firmId) return;
        setIsLoading(true);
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
        }, () => setIsLoading(false));

        return () => unsubscribe();
    }, [firmId]);
    
    const filteredReports = useMemo(() => {
        if (!searchTerm) return savedReports;
        return savedReports.filter(report =>
            report.reportName.toLowerCase().includes(searchTerm.toLowerCase())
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
                        alert(`Navigating to view/edit report: ${report.reportName}`);
                    }}
                >
                    عرض / تعديل
                </Button>
            )
        }
    ], []);
    
    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'reportsTable'), { visibleColumns: visibleColumnKeys });
        }
    };
    
    // --- FIX: New handler for the delete button ---
    const handleDeleteSelected = async () => {
        if (!hasPermission('reports', 'write') || !firmId || !user || !userProfile || selectedIds.length === 0) return;
        
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} report(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => {
                batch.delete(doc(db, "savedReports", id));
            });
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Report', `${selectedIds.length} report(s)`);
            setSelectedIds([]); // Clear selection
        }
    };

    // --- FIX: Show loading indicator while auth is loading ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }
    
    if (!hasPermission('reports', 'read')) {
        return <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لعرض التقارير.</Typography></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%' }}>
            <ResourceDataTable
                resourceName="التقارير المحفوظة"
                resourceSubtitle="مكتبة التقارير والتحليلات المحفوظة"
                allColumns={reportColumns}
                visibleColumnKeys={visibleColumnKeys}
                onVisibleColumnKeysChange={setVisibleColumnKeys}
                onSaveColumnPreferences={handleSaveColumnPreferences}
                data={filteredReports}
                isLoading={isLoading}
                error={null}
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                onAdd={() => {}}
                onRowDoubleClick={(item) => alert(`Navigating to view/edit report: ${item.reportName}`)}
                onDelete={handleDeleteSelected} // <-- FIX: Connect the delete handler
                onExport={() => alert("Export not implemented.")}
                canWrite={hasPermission('reports', 'write')}
                tableDensity={density}
                onDensityChange={setDensity}
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                filterFieldOptions={[]}
                onApplyFilters={() => {}}
                customToolbarActions={
                    <Stack direction="row" spacing={1}>
                        <Button
                            size="small"
                            variant="contained"
                            startIcon={<AddCircleOutlineIcon />}
                            onClick={() => navigate('/dashboard/report-editor/new')}
                        >
                            إنشاء تقرير جديد
                        </Button>
                    </Stack>
                }
            />
        </Box>
    );
};

export default ReportsContent;