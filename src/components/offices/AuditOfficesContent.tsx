// src/components/AuditOfficesContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import {
    collection, getDocs, addDoc, doc, updateDoc, writeBatch, query, where,
    serverTimestamp, setDoc, getDoc
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logAction } from '../../utils/logHelper';

import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { AuditOffice, FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import {
    Box, Button, Typography, CircularProgress, Paper, Dialog, DialogActions,
    DialogContent, DialogTitle, TextField, IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// --- Data Fetching ---
const fetchAuditOffices = async (firmId: string): Promise<AuditOffice[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const q = query(collection(db, "auditOffices"), where("firmId", "==", firmId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditOffice));
};

// --- Form Data Type ---
type AuditOfficeFormData = Omit<AuditOffice, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'>;

const AuditOfficesContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const queryClient = useQueryClient();

    // --- State Management ---
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedOfficeForDetails, setSelectedOfficeForDetails] = useState<AuditOffice | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    // Form Modal State
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingOffice, setEditingOffice] = useState<AuditOffice | null>(null);
    const [isFormLoading, setIsFormLoading] = useState(false);
    const [formData, setFormData] = useState<AuditOfficeFormData>({
        officeNameAr: '', officeNameEn: '', auditorName: '', licenseNumber: '', licenseDate: '', commissionRate: 0,
    });

    const canWrite = hasPermission('auditOffices', 'write');
    const panelHeight = 145;

    // --- Data and Preferences Loading ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'auditOfficesTable');
            getDoc(prefDocRef).then(docSnap => {
                setVisibleColumnKeys(
                    docSnap.exists() ? docSnap.data().visibleColumns : ['officeNameAr', 'auditorName', 'licenseNumber', 'commissionRate']
                );
            });
        }
    }, [user]);

    const { data: auditOffices, isLoading, error } = useQuery({
        queryKey: ['auditOffices', firmId],
        queryFn: () => fetchAuditOffices(firmId!),
        enabled: !!firmId,
    });

    // --- Effects and Memos ---
    useEffect(() => {
        if (selectedIds.length === 1 && auditOffices) {
            setSelectedOfficeForDetails(auditOffices.find(o => o.id === selectedIds[0]) || null);
        } else {
            setSelectedOfficeForDetails(null);
        }
    }, [selectedIds, auditOffices]);

    const allAuditOfficeColumns: ColumnDefinition<AuditOffice>[] = useMemo(() => [
        { key: 'officeNameAr', label: 'اسم المكتب (عربي)' },
        { key: 'officeNameEn', label: 'اسم المكتب (انجليزي)' },
        { key: 'auditorName', label: 'اسم المراجع' },
        { key: 'licenseNumber', label: 'رقم الترخيص' },
        { key: 'licenseDate', label: 'تاريخ الترخيص' },
        { key: 'commissionRate', label: 'نسبة العمولة (%)' },
    ], []);
    
    const auditOfficeFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'officeNameAr', label: 'اسم المكتب', type: 'string' },
        { value: 'auditorName', label: 'اسم المراجع', type: 'string' },
        { value: 'licenseNumber', label: 'رقم الترخيص', type: 'string' },
    ], []);

    const filteredAuditOffices = useMemo(() => {
        if (!auditOffices) return [];
        if (!searchTerm) return auditOffices;
        const lowercasedFilter = searchTerm.toLowerCase();
        return auditOffices.filter(office =>
            Object.values(office).some(value =>
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [auditOffices, searchTerm]);

    // --- Handlers ---
    const handleRowClick = (office: AuditOffice) => {
        const isSelected = selectedIds.length === 1 && selectedIds[0] === office.id;
        setSelectedIds(isSelected ? [] : [office.id]);
    };

    const handleRowDoubleClick = (office: AuditOffice) => {
        if (canWrite) openEditModal(office);
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'auditOfficesTable'), { visibleColumns: visibleColumnKeys });
        }
    };
    
    // --- Modal and Form Handlers ---
    const openAddNewModal = () => {
        setEditingOffice(null);
        setFormData({ officeNameAr: '', officeNameEn: '', auditorName: '', licenseNumber: '', licenseDate: '', commissionRate: 0 });
        setIsFormOpen(true);
    };

    const openEditModal = (office: AuditOffice) => {
        setEditingOffice(office);
        setFormData({
            officeNameAr: office.officeNameAr || '',
            officeNameEn: office.officeNameEn || '',
            auditorName: office.auditorName || '',
            licenseNumber: office.licenseNumber || '',
            licenseDate: office.licenseDate || '',
            commissionRate: office.commissionRate || 0,
        });
        setIsFormOpen(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile) return;
        setIsFormLoading(true);

        try {
            if (editingOffice) {
                const docRef = doc(db, "auditOffices", editingOffice.id);
                await updateDoc(docRef, { ...formData, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Audit Office', formData.officeNameAr);
            } else {
                const docData = { ...formData, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
                await addDoc(collection(db, "auditOffices"), docData);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Audit Office', formData.officeNameAr);
            }
            queryClient.invalidateQueries({ queryKey: ['auditOffices', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error submitting form:", err);
        } finally {
            setIsFormLoading(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} office(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "auditOffices", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Audit Office', `${selectedIds.length} office(s)`);
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['auditOffices', firmId] });
        }
    };

    // --- Render Logic ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    if (!hasPermission('auditOffices', 'read')) {
        return <Box sx={{ p: 8, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Typography></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ height: selectedOfficeForDetails ? `calc(100% - ${panelHeight}px)` : '100%', transition: 'height 0.3s ease-in-out', overflow: 'hidden' }}>
                <ResourceDataTable
                    resourceName="مكاتب المراجعة"
                    resourceSubtitle="قائمة بجميع مكاتب المراجعة الخارجية"
                    allColumns={allAuditOfficeColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredAuditOffices}
                    isLoading={isLoading}
                    error={error as Error | null}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    onRowClick={handleRowClick}
                    onRowDoubleClick={handleRowDoubleClick}
                    onAdd={openAddNewModal}
                    onDelete={handleDeleteSelected}
                    onExport={() => alert("Export not implemented.")}
                    canWrite={canWrite}
                    filterFieldOptions={auditOfficeFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                />
            </Box>

            {selectedOfficeForDetails && (
                <Paper square elevation={3} sx={{ height: `${panelHeight}px`, flexShrink: 0, p: 2, borderTop: 1, borderColor: 'divider', overflow: 'auto' }}>
                    <Box sx={{ position: 'relative' }}>
                        <IconButton onClick={() => setSelectedIds([])} sx={{ position: 'absolute', top: -12, right: -12 }}><CloseIcon /></IconButton>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>سجل بيانات: {selectedOfficeForDetails.officeNameAr}</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedOfficeForDetails.createdBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedOfficeForDetails.createdAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedOfficeForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedOfficeForDetails.lastModifiedAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>{editingOffice ? `تعديل مكتب: ${editingOffice.officeNameAr}` : 'إضافة مكتب مراجعة جديد'}</DialogTitle>
                <form onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, pt: 1 }}>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth required size="small" label="اسم المكتب (عربي)" name="officeNameAr" value={formData.officeNameAr} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth size="small" label="اسم المكتب (انجليزي)" name="officeNameEn" value={formData.officeNameEn} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth required size="small" label="اسم المراجع" name="auditorName" value={formData.auditorName} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth size="small" label="رقم الترخيص" name="licenseNumber" value={formData.licenseNumber} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth size="small" label="تاريخ الترخيص" name="licenseDate" type="date" value={formData.licenseDate} onChange={handleInputChange} InputLabelProps={{ shrink: true }} /></Box>
                            <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth size="small" label="نسبة العمولة (%)" name="commissionRate" type="number" value={formData.commissionRate} onChange={handleInputChange} inputProps={{ step: "0.01" }} /></Box>
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ p: '16px 24px' }}>
                        <Button onClick={() => setIsFormOpen(false)} variant="outlined" color="inherit">إلغاء</Button>
                        <Button type="submit" variant="contained" disabled={isFormLoading}>
                            {isFormLoading ? 'جاري الحفظ...' : 'حفظ'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </Box>
    );
};

export default AuditOfficesContent;