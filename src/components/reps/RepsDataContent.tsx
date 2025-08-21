// src/components/RepsDataContent.tsx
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
import type { Rep, FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import {
    Box, Button, Typography, CircularProgress, Paper, Dialog, DialogActions,
    DialogContent, DialogTitle, TextField, IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// --- Data Fetching ---
const fetchReps = async (firmId: string): Promise<Rep[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const q = query(collection(db, "reps"), where("firmId", "==", firmId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Rep));
};

// --- Form Data Type ---
type RepFormData = Omit<Rep, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'>;

const RepsDataContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const queryClient = useQueryClient();

    // --- State Management ---
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedRepForDetails, setSelectedRepForDetails] = useState<Rep | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    // Form Modal State
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRep, setEditingRep] = useState<Rep | null>(null);
    const [isFormLoading, setIsFormLoading] = useState(false);
    const [formData, setFormData] = useState<RepFormData>({
        nameAr: '', nameEn: '', phone: '', email: '', commission: 0,
    });

    const canWrite = hasPermission('reps', 'write');
    const panelHeight = 145;

    // --- Data and Preferences Loading ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'repsTable');
            getDoc(prefDocRef).then(docSnap => {
                setVisibleColumnKeys(
                    docSnap.exists() ? docSnap.data().visibleColumns : ['nameAr', 'phone', 'email', 'commission']
                );
            });
        }
    }, [user]);

    const { data: reps, isLoading, error } = useQuery<Rep[], Error>({
        queryKey: ['reps', firmId],
        queryFn: () => fetchReps(firmId!),
        enabled: !!firmId,
    });

    // --- Effects and Memos ---
    useEffect(() => {
        if (selectedIds.length === 1 && reps) {
            setSelectedRepForDetails(reps.find(r => r.id === selectedIds[0]) || null);
        } else {
            setSelectedRepForDetails(null);
        }
    }, [selectedIds, reps]);

    const allRepColumns: ColumnDefinition<Rep>[] = useMemo(() => [
        { key: 'nameAr', label: 'الاسم (عربي)' },
        { key: 'nameEn', label: 'الاسم (انجليزي)' },
        { key: 'phone', label: 'رقم الهاتف' },
        { key: 'email', label: 'البريد الإلكتروني' },
        {
            key: 'commission',
            label: 'العمولة (%)',
            render: (rep) => `${rep.commission}%`
        },
    ], []);

    const repFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'nameAr', label: 'اسم المندوب', type: 'string' },
        { value: 'phone', label: 'رقم الهاتف', type: 'string' },
        { value: 'email', label: 'البريد الإلكتروني', type: 'string' },
    ], []);

    const filteredReps = useMemo(() => {
        if (!reps) return [];
        if (!searchTerm) return reps;
        const lowercasedFilter = searchTerm.toLowerCase();
        return reps.filter(rep =>
            Object.values(rep).some(value =>
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [reps, searchTerm]);

    // --- Handlers ---
    const handleRowClick = (rep: Rep) => {
        const isSelected = selectedIds.length === 1 && selectedIds[0] === rep.id;
        setSelectedIds(isSelected ? [] : [rep.id]);
    };

    const handleRowDoubleClick = (rep: Rep) => {
        if (canWrite) openEditModal(rep);
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'repsTable'), { visibleColumns: visibleColumnKeys });
        }
    };

    // --- Modal and Form Handlers ---
    const openAddNewModal = () => {
        setEditingRep(null);
        setFormData({ nameAr: '', nameEn: '', phone: '', email: '', commission: 0 });
        setIsFormOpen(true);
    };

    const openEditModal = (rep: Rep) => {
        setEditingRep(rep);
        setFormData({
            nameAr: rep.nameAr || '',
            nameEn: rep.nameEn || '',
            phone: rep.phone || '',
            email: rep.email || '',
            commission: rep.commission || 0,
        });
        setIsFormOpen(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    const handleNameArChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (/^[\u0600-\u06FF\s]*$/.test(value)) {
            setFormData(prev => ({ ...prev, nameAr: value }));
        }
    };

    const handleNameEnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (/^[a-zA-Z\s]*$/.test(value)) {
            setFormData(prev => ({ ...prev, nameEn: value }));
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile) return;
        setIsFormLoading(true);

        try {
            if (editingRep) {
                const docRef = doc(db, "reps", editingRep.id);
                await updateDoc(docRef, { ...formData, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Rep', formData.nameAr);
            } else {
                const docData = { ...formData, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
                await addDoc(collection(db, "reps"), docData);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Rep', formData.nameAr);
            }
            queryClient.invalidateQueries({ queryKey: ['reps', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error submitting form:", err);
        } finally {
            setIsFormLoading(false);
        }
    };

    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} delegate(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "reps", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Rep', `${selectedIds.length} rep(s)`);
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['reps', firmId] });
        }
    };

    // --- Render Logic ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    if (!hasPermission('reps', 'read')) {
        return <Box sx={{ p: 8, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Typography></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ height: selectedRepForDetails ? `calc(100% - ${panelHeight}px)` : '100%', transition: 'height 0.3s ease-in-out', overflow: 'hidden' }}>
                <ResourceDataTable
                    resourceName="المناديب"
                    resourceSubtitle="قائمة بجميع مناديب التسويق"
                    allColumns={allRepColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredReps}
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
                    filterFieldOptions={repFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                />
            </Box>

            {selectedRepForDetails && (
                <Paper square elevation={3} sx={{ height: `${panelHeight}px`, flexShrink: 0, p: 2, borderTop: 1, borderColor: 'divider', overflow: 'auto' }}>
                    <Box sx={{ position: 'relative' }}>
                        <IconButton onClick={() => setSelectedIds([])} sx={{ position: 'absolute', top: -12, right: -12 }}><CloseIcon /></IconButton>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>سجل بيانات: {selectedRepForDetails.nameAr}</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedRepForDetails.createdBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedRepForDetails.createdAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedRepForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedRepForDetails.lastModifiedAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>{editingRep ? `تعديل مندوب: ${editingRep.nameAr}` : 'إضافة مندوب جديد'}</DialogTitle>
                <form onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                            <TextField fullWidth required size="small" label="اسم المندوب (عربي)" name="nameAr" value={formData.nameAr} onChange={handleNameArChange} />
                            <TextField fullWidth size="small" label="اسم المندوب (انجليزي)" name="nameEn" value={formData.nameEn} onChange={handleNameEnChange} />
                            <TextField fullWidth required size="small" label="رقم الهاتف" name="phone" type="tel" value={formData.phone} onChange={handleInputChange} />
                            <TextField fullWidth required size="small" label="البريد الإلكتروني" name="email" type="email" value={formData.email} onChange={handleInputChange} />
                            <TextField fullWidth required size="small" label="العمولة (%)" name="commission" type="number" value={formData.commission} onChange={handleInputChange} inputProps={{ step: "0.01" }} />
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

export default RepsDataContent;