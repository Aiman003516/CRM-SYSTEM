// src/components/OfficeDataContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import {
    collection, getDocs, query, where, writeBatch, doc, setDoc, getDoc,
    addDoc, updateDoc, serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logAction } from '../../utils/logHelper';

import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { Office, FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import { 
    Box, Button, Typography, CircularProgress, Paper, Avatar, Dialog, DialogActions, 
    DialogContent, DialogTitle, TextField, Stack, IconButton, LinearProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

// --- Data Fetching ---
const fetchOffices = async (firmId: string, filters: FilterRule[]): Promise<Office[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    
    const queryConstraints = [where("firmId", "==", firmId)];
    filters.forEach(filter => {
        if (filter.field && filter.operator && filter.value) {
            queryConstraints.push(where(filter.field, filter.operator, filter.value));
        }
    });
    
    const officesQuery = query(collection(db, "offices"), ...queryConstraints);
    const snapshot = await getDocs(officesQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office));
};

// --- Form Data Interfaces ---
interface OfficeFormData {
    nameAr: string;
    nameEn: string;
    addressAr: string;
    addressEn: string;
    email: string;
    contactNumbers: string[];
    logoUrl: string;
    logoPath: string;
}

const OfficeDataContent: React.FC = () => {
    const { user, userProfile, firmId, hasPermission } = useAuth();
    useLayout();
    const queryClient = useQueryClient();

    // --- State Management ---
    const [selectedOfficeIds, setSelectedOfficeIds] = useState<string[]>([]);
    const [selectedOfficeForDetails, setSelectedOfficeForDetails] = useState<Office | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [appliedFilters, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    // Form Modal State
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingOffice, setEditingOffice] = useState<Office | null>(null);
    const [isFormLoading, setIsFormLoading] = useState(false);
    const [formData, setFormData] = useState<OfficeFormData>({
        nameAr: '', nameEn: '', addressAr: '', addressEn: '', email: '', contactNumbers: [''], logoUrl: '', logoPath: ''
    });
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const [localFilePreview, setLocalFilePreview] = useState<string | null>(null);

    const canWrite = hasPermission('offices', 'write');
    const panelHeight = 145;

    // --- Data and Preferences Loading ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'officesTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    setVisibleColumnKeys(['logoUrl', 'nameAr', 'email', 'contactNumbers']);
                }
            });
        }
    }, [user]);

    const { data: offices, isLoading, error } = useQuery({
        queryKey: ['offices', firmId, appliedFilters],
        queryFn: () => fetchOffices(firmId!, appliedFilters),
        enabled: !!firmId,
    });

    // --- Effects and Memos ---
    useEffect(() => {
        if (selectedOfficeIds.length === 1) {
            const selectedOffice = offices?.find(o => o.id === selectedOfficeIds[0]);
            setSelectedOfficeForDetails(selectedOffice || null);
        } else {
            setSelectedOfficeForDetails(null);
        }
    }, [selectedOfficeIds, offices]);

    const allOfficeColumns: ColumnDefinition<Office>[] = useMemo(() => [
        { 
            key: 'logoUrl', 
            label: 'الشعار',
            render: (office: Office) => office.logoUrl 
                ? <Avatar src={office.logoUrl} sx={{ width: 40, height: 40, objectFit: 'contain' }} variant="rounded" /> 
                : <Avatar sx={{ width: 40, height: 40 }} variant="rounded" />
        },
        { key: 'nameAr', label: 'الاسم (عربي)' },
        { key: 'nameEn', label: 'الاسم (انجليزي)' },
        { key: 'email', label: 'البريد الإلكتروني' },
        { 
            key: 'contactNumbers', 
            label: 'أرقام التواصل',
            render: (office: Office) => <span>{office.contactNumbers?.join(', ')}</span>
        },
        { key: 'addressAr', label: 'العنوان' },
    ], []);
    
    const officeFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'nameAr', label: 'اسم المكتب', type: 'string' },
        { value: 'email', label: 'البريد الإلكتروني', type: 'string' },
    ], []);

    const filteredOffices = useMemo(() => {
        if (!offices) return [];
        if (!searchTerm) return offices;
        const lowercasedFilter = searchTerm.toLowerCase();
        return offices.filter(office => 
            Object.values(office).some(value => 
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [offices, searchTerm]);

    // --- Handlers ---
    const handleRowClick = (office: Office) => {
        const isSelected = selectedOfficeIds.length === 1 && selectedOfficeIds[0] === office.id;
        setSelectedOfficeIds(isSelected ? [] : [office.id]);
    };

    const handleRowDoubleClick = (office: Office) => {
        if (canWrite) openEditModal(office);
    };
    
    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'officesTable');
            try {
                await setDoc(prefDocRef, { visibleColumns: visibleColumnKeys });
            } catch (error) { console.error("Error saving preferences:", error); }
        }
    };
    
    const handleExport = () => alert('Exporting to CSV...');

    // --- Modal and Form Handlers ---
    const resetForm = () => {
        setFormData({ nameAr: '', nameEn: '', addressAr: '', addressEn: '', email: '', contactNumbers: [''], logoUrl: '', logoPath: '' });
        setLocalFilePreview(null);
        setUploadProgress(null);
    };
    
    const openAddNewModal = () => {
        setEditingOffice(null);
        resetForm();
        setIsFormOpen(true);
    };

    const openEditModal = (office: Office) => {
        setEditingOffice(office);
        setFormData({
            nameAr: office.nameAr || '',
            nameEn: office.nameEn || '',
            addressAr: office.addressAr || '',
            addressEn: office.addressEn || '',
            email: office.email || '',
            contactNumbers: office.contactNumbers?.length ? office.contactNumbers : [''],
            logoUrl: office.logoUrl || '',
            logoPath: office.logoPath || '',
        });
        setLocalFilePreview(null);
        setUploadProgress(null);
        setIsFormOpen(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleNameArChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        const arabicOnlyRegex = /^[\u0600-\u06FF\s]*$/;
        if (arabicOnlyRegex.test(value)) {
            setFormData({ ...formData, nameAr: value });
        }
    };

    const handleNameEnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        const englishOnlyRegex = /^[a-zA-Z\s]*$/;
        if (englishOnlyRegex.test(value)) {
            setFormData({ ...formData, nameEn: value });
        }
    };

        const handleContactChange = (index: number, value: string) => {
                // The regex validation has been removed to allow any character input.
                const updatedContacts = [...formData.contactNumbers];
                updatedContacts[index] = value;
                setFormData({ ...formData, contactNumbers: updatedContacts });
            };

    const addContactField = () => {
        setFormData({ ...formData, contactNumbers: [...formData.contactNumbers, ''] });
    };

    const removeContactField = (index: number) => {
        if (formData.contactNumbers.length > 1) {
            const updatedContacts = formData.contactNumbers.filter((_, i) => i !== index);
            setFormData({ ...formData, contactNumbers: updatedContacts });
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) return;
        setIsFormLoading(true);

        try {
            if (editingOffice) {
                const officeRef = doc(db, "offices", editingOffice.id);
                await updateDoc(officeRef, { ...formData, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Office', formData.nameAr);
            } else {
                await addDoc(collection(db, "offices"), { ...formData, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Office', formData.nameAr);
            }
            queryClient.invalidateQueries({ queryKey: ['offices', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error submitting form:", err);
        } finally {
            setIsFormLoading(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedOfficeIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedOfficeIds.length} office(s)?`)) {
            const batch = writeBatch(db);
            selectedOfficeIds.forEach(id => {
                const officeToDelete = offices?.find(o => o.id === id);
                if (officeToDelete) {
                    batch.delete(doc(db, "offices", id));
                    if (officeToDelete.logoPath) {
                        deleteObject(ref(storage, officeToDelete.logoPath)).catch(err => console.error("Error deleting logo:", err));
                    }
                }
            });
            try {
                await batch.commit();
                await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Office', `${selectedOfficeIds.length} office(s)`);
                setSelectedOfficeIds([]);
                queryClient.invalidateQueries({ queryKey: ['offices', firmId] });
            } catch (err) { console.error("Error deleting offices:", err); }
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !firmId) return;
        setLocalFilePreview(URL.createObjectURL(file));
        setUploadProgress(0);
        if (formData.logoPath) {
            try { await deleteObject(ref(storage, formData.logoPath)); } 
            catch (err) { console.error("Could not delete old logo:", err); }
        }
        const logoPath = `office_logos/${firmId}/${Date.now()}_${file.name}`;
        const uploadTask = uploadBytesResumable(ref(storage, logoPath), file);
        uploadTask.on('state_changed',
            (snapshot) => setUploadProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
            (error) => {
                console.error("Upload failed:", error);
                setUploadProgress(null);
                setLocalFilePreview(null); 
            },
            () => {
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    setFormData(prev => ({ ...prev, logoUrl: downloadURL, logoPath: logoPath }));
                    setUploadProgress(null);
                });
            }
        );
    };

    // --- Render ---
    if (!visibleColumnKeys || !hasPermission('offices', 'read')) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', p: 8 }}>
                {!hasPermission('offices', 'read') 
                    ? <Typography color="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Typography>
                    : <CircularProgress />
                }
            </Box>
        );
    }
    
    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ height: selectedOfficeForDetails ? `calc(100% - ${panelHeight}px)` : '100%', transition: 'height 0.3s ease-in-out', overflow: 'hidden' }}>
                <ResourceDataTable
                    resourceName="المكاتب"
                    resourceSubtitle="قائمة بجميع مكاتب الشركة المسجلة"
                    allColumns={allOfficeColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredOffices}
                    isLoading={isLoading}
                    error={error as Error | null}
                    selectedIds={selectedOfficeIds}
                    onSelectionChange={setSelectedOfficeIds}
                    onRowClick={handleRowClick}
                    onRowDoubleClick={handleRowDoubleClick}
                    onAdd={openAddNewModal}
                    onDelete={handleDeleteSelected}
                    onExport={handleExport}
                    canWrite={canWrite}
                    filterFieldOptions={officeFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                />
            </Box>

            {selectedOfficeForDetails && (
                <Paper square elevation={3} sx={{ height: `${panelHeight}px`, flexShrink: 0, p: 2, borderTop: 1, borderColor: 'divider', backgroundColor: 'background.paper', overflow: 'auto', transition: 'all 0.3s ease-in-out' }}>
                    <Box sx={{ position: 'relative' }}>
                        <IconButton onClick={() => setSelectedOfficeIds([])} sx={{ position: 'absolute', top: -12, right: -12 }}><CloseIcon /></IconButton>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>سجل بيانات المكتب: {selectedOfficeForDetails.nameAr}</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedOfficeForDetails.createdBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedOfficeForDetails.createdAt?.toDate().toLocaleString() || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedOfficeForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedOfficeForDetails.lastModifiedAt?.toDate().toLocaleString() || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>
                    {editingOffice ? `تعديل مكتب: ${editingOffice.nameAr}` : 'إضافة مكتب جديد'}
                </DialogTitle>
                <form onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, pt: 1 }}>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}>
                                <TextField 
                                    fullWidth 
                                    required 
                                    size="small" 
                                    label="اسم المكتب (عربي)" 
                                    name="nameAr" 
                                    value={formData.nameAr} 
                                    onChange={handleNameArChange} 
                                />
                            </Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}>
                                <TextField 
                                    fullWidth 
                                    size="small" 
                                    label="اسم المكتب (انجليزي)" 
                                    name="nameEn" 
                                    value={formData.nameEn} 
                                    onChange={handleNameEnChange} 
                                />
                            </Box>
                            <Box sx={{ p: 1.5, width: '100%' }}>
                                <TextField 
                                    fullWidth 
                                    size="small" 
                                    label="العنوان (عربي)" 
                                    name="addressAr" 
                                    value={formData.addressAr} 
                                    onChange={handleInputChange} 
                                    multiline 
                                    rows={2}
                                />
                            </Box>
                            <Box sx={{ p: 1.5, width: '100%' }}>
                                <TextField 
                                    fullWidth 
                                    size="small" 
                                    label="العنوان (انجليزي)" 
                                    name="addressEn" 
                                    value={formData.addressEn} 
                                    onChange={handleInputChange} 
                                    multiline 
                                    rows={2}
                                />
                            </Box>
                            <Box sx={{ p: 1.5, width: '100%' }}>
                                <TextField 
                                    fullWidth 
                                    required 
                                    size="small" 
                                    type="email" 
                                    label="البريد الإلكتروني" 
                                    name="email" 
                                    value={formData.email} 
                                    onChange={handleInputChange} 
                                />
                            </Box>
                            <Box sx={{ p: 1.5, width: '100%' }}>
                                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 1 }}>أرقام التواصل</Typography>
                            </Box>
                            {formData.contactNumbers.map((num, index) => (
                                <Box sx={{ p: 1.5, width: '100%', pt:0 }} key={index}>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <TextField 
                                            fullWidth 
                                            size="small" 
                                            label={`رقم #${index + 1}`} 
                                            value={num} 
                                            onChange={(e) => handleContactChange(index, e.target.value)}
                                            type="tel"
                                        />
                                        <IconButton onClick={() => removeContactField(index)} size="small" disabled={formData.contactNumbers.length <= 1}>
                                            <RemoveIcon />
                                        </IconButton>
                                    </Stack>
                                </Box>
                            ))}
                            <Box sx={{ px: 1.5, width: '100%' }}>
                                <Button startIcon={<AddIcon />} onClick={addContactField} size="small">إضافة رقم آخر</Button>
                            </Box>
                            <Box sx={{ p: 1.5, width: '100%' }}>
                                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2, mb: 1 }}>شعار المكتب</Typography>
                                <Button variant="outlined" component="label" size="small">
                                    اختر ملف
                                    <input type="file" hidden onChange={handleFileChange} accept="image/*" />
                                </Button>
                                {(localFilePreview || formData.logoUrl) && (
                                    <Box sx={{ mt: 2, border: '1px dashed grey', p: 1, width: 'fit-content', borderRadius: 1 }}>
                                        <img src={localFilePreview || formData.logoUrl} alt="Preview" style={{ height: 100, width: 'auto', objectFit: 'contain' }}/>
                                    </Box>
                                )}
                                {uploadProgress !== null && (
                                    <Box sx={{ width: '100%', mt: 1 }}>
                                        <LinearProgress variant="determinate" value={uploadProgress} />
                                        <Typography variant="body2" color="text.secondary" align="center">{`${Math.round(uploadProgress)}%`}</Typography>
                                    </Box>
                                )}
                            </Box>
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ p: '16px 24px' }}>
                        <Button onClick={() => setIsFormOpen(false)} variant="outlined" color="inherit">إلغاء</Button>
                        <Button type="submit" variant="contained" disabled={isFormLoading || uploadProgress !== null}>
                            {isFormLoading ? 'جاري الحفظ...' : 'حفظ'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </Box>
    );
};

export default OfficeDataContent;