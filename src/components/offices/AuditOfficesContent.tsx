// src/components/offices/AuditOfficesContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import {
    collection, getDocs, addDoc, doc, updateDoc, writeBatch, query, where,
    serverTimestamp, setDoc, getDoc
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logAction } from '../../utils/logHelper';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';

import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { AuditOffice, FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import {
    Box, Button, Typography, CircularProgress, Paper, Dialog, DialogActions,
    DialogContent, DialogTitle, TextField, IconButton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import CloseIcon from '@mui/icons-material/Close';

// --- Data Fetching ---
const fetchAuditOffices = async (firmId: string): Promise<AuditOffice[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const q = query(collection(db, "auditOffices"), where("firmId", "==", firmId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditOffice));
};

// --- Validation Schema using Yup ---
const AuditOfficeSchema = Yup.object().shape({
    officeNameAr: Yup.string()
        .matches(/^[\u0600-\u06FF\s]+$/, 'هذا الحقل يجب أن يحتوي على حروف عربية فقط')
        .required('اسم المكتب (عربي) مطلوب'),
    officeNameEn: Yup.string()
        .matches(/^[a-zA-Z\s]*$/, 'This field should only contain English letters')
        .optional(),
    auditorName: Yup.string()
        .matches(/^[\u0600-\u06FF\s]+$/, 'هذا الحقل يجب أن يحتوي على حروف عربية فقط')
        .required('اسم المراجع مطلوب'),
    licenseNumber: Yup.string().optional(),
    licenseDate: Yup.date().nullable().optional(),
    commissionRate: Yup.number()
        .min(0, 'النسبة لا يمكن أن تكون أقل من 0')
        .max(100, 'النسبة لا يمكن أن تكون أكثر من 100')
        .required('نسبة العمولة مطلوبة'),
});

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
        setIsFormOpen(true);
    };

    const openEditModal = (office: AuditOffice) => {
        setEditingOffice(office);
        setIsFormOpen(true);
    };

    const handleFormSubmit = async (values: any, { setSubmitting }: { setSubmitting: (isSubmitting: boolean) => void }) => {
        if (!firmId || !user || !userProfile) return;
        
        try {
            // Convert empty string date to null for Firestore
            if (values.licenseDate === '') {
                values.licenseDate = null;
            }

            if (editingOffice) {
                const docRef = doc(db, "auditOffices", editingOffice.id);
                await updateDoc(docRef, { ...values, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Audit Office', values.officeNameAr);
            } else {
                const docData = { ...values, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
                await addDoc(collection(db, "auditOffices"), docData);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Audit Office', values.officeNameAr);
            }
            queryClient.invalidateQueries({ queryKey: ['auditOffices', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error submitting form:", err);
        } finally {
            setSubmitting(false);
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

    const initialValues = {
        officeNameAr: editingOffice?.officeNameAr || '',
        officeNameEn: editingOffice?.officeNameEn || '',
        auditorName: editingOffice?.auditorName || '',
        licenseNumber: editingOffice?.licenseNumber || '',
        licenseDate: editingOffice?.licenseDate || '',
        commissionRate: editingOffice?.commissionRate || 0,
    };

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
                <Formik
                    initialValues={initialValues}
                    validationSchema={AuditOfficeSchema}
                    onSubmit={handleFormSubmit}
                    enableReinitialize
                >
                    {({ isSubmitting, errors, touched, setFieldValue }) => (
                        <Form>
                            <DialogTitle>{editingOffice ? `تعديل مكتب: ${editingOffice.officeNameAr}` : 'إضافة مكتب مراجعة جديد'}</DialogTitle>
                            <DialogContent>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, pt: 1 }}>
                                    <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}>
                                       <Field name="officeNameAr">
                                            {({ field }: { field: any }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth required size="small" label="اسم المكتب (عربي)"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        const value = e.target.value;
                                                        if (/^[\u0600-\u06FF\s]*$/.test(value)) {
                                                            setFieldValue('officeNameAr', value);
                                                        }
                                                    }}
                                                    error={touched.officeNameAr && Boolean(errors.officeNameAr)}
                                                    helperText={touched.officeNameAr && errors.officeNameAr}
                                                />
                                            )}
                                        </Field>
                                    </Box>
                                     <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}>
                                        <Field name="officeNameEn">
                                            {({ field }: { field: any }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth size="small" label="اسم المكتب (انجليزي)"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        const value = e.target.value;
                                                        if(/^[a-zA-Z\s]*$/.test(value)) {
                                                            setFieldValue('officeNameEn', value);
                                                        }
                                                    }}
                                                    error={touched.officeNameEn && Boolean(errors.officeNameEn)}
                                                    helperText={touched.officeNameEn && errors.officeNameEn}
                                                />
                                            )}
                                        </Field>
                                    </Box>
                                    <Box sx={{ p: 1.5, width: '100%' }}>
                                        <Field name="auditorName">
                                            {({ field }: { field: any }) => (
                                                <TextField
                                                    {...field}
                                                    fullWidth required size="small" label="اسم المراجع"
                                                     onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        const value = e.target.value;
                                                        if (/^[\u0600-\u06FF\s]*$/.test(value)) {
                                                            setFieldValue('auditorName', value);
                                                        }
                                                    }}
                                                    error={touched.auditorName && Boolean(errors.auditorName)}
                                                    helperText={touched.auditorName && errors.auditorName}
                                                />
                                            )}
                                        </Field>
                                    </Box>
                                    <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><Field as={TextField} fullWidth size="small" label="رقم الترخيص" name="licenseNumber" error={touched.licenseNumber && Boolean(errors.licenseNumber)} helperText={touched.licenseNumber && errors.licenseNumber} /></Box>
                                    <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><Field as={TextField} fullWidth size="small" label="تاريخ الترخيص" name="licenseDate" type="date" InputLabelProps={{ shrink: true }} error={touched.licenseDate && Boolean(errors.licenseDate)} helperText={touched.licenseDate && errors.licenseDate} /></Box>
                                    <Box sx={{ p: 1.5, width: '100%' }}><Field as={TextField} fullWidth required size="small" label="نسبة العمولة (%)" name="commissionRate" type="number" error={touched.commissionRate && Boolean(errors.commissionRate)} helperText={touched.commissionRate && errors.commissionRate} /></Box>
                                </Box>
                            </DialogContent>
                            <DialogActions sx={{ p: '16px 24px' }}>
                                <Button onClick={() => setIsFormOpen(false)}>إلغاء</Button>
                                <LoadingButton type="submit" variant="contained" loading={isSubmitting}>حفظ</LoadingButton>
                            </DialogActions>
                        </Form>
                    )}
                </Formik>
            </Dialog>
        </Box>
    );
};

export default AuditOfficesContent;