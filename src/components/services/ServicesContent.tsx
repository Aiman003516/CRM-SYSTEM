// src/components/ServicesContent.tsx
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
import type { Service, FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import {
    Box, Button, Typography, CircularProgress, Paper, Dialog, DialogActions,
    DialogContent, DialogTitle, TextField, IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// --- Data Fetching ---
const fetchServices = async (firmId: string): Promise<Service[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const q = query(collection(db, "services"), where("firmId", "==", firmId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service));
};

// --- Form Data Type ---
type ServiceFormData = Omit<Service, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'>;

const ServicesContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const queryClient = useQueryClient();

    // --- State Management ---
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedServiceForDetails, setSelectedServiceForDetails] = useState<Service | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    // Form Modal State
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [isFormLoading, setIsFormLoading] = useState(false);
    const [formData, setFormData] = useState<ServiceFormData>({
        serviceCode: '', serviceName: '', price: 0, startDate: '', endDate: '', terminationReason: '',
    });

    const canWrite = hasPermission('services', 'write');
    const panelHeight = 145;

    // --- Data and Preferences Loading ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'servicesTable');
            getDoc(prefDocRef).then(docSnap => {
                setVisibleColumnKeys(
                    docSnap.exists() ? docSnap.data().visibleColumns : ['serviceCode', 'serviceName', 'price', 'startDate']
                );
            });
        }
    }, [user]);

    const { data: services, isLoading, error } = useQuery({
        queryKey: ['services', firmId],
        queryFn: () => fetchServices(firmId!),
        enabled: !!firmId,
    });

    // --- Effects and Memos ---
    useEffect(() => {
        if (selectedIds.length === 1 && services) {
            setSelectedServiceForDetails(services.find(s => s.id === selectedIds[0]) || null);
        } else {
            setSelectedServiceForDetails(null);
        }
    }, [selectedIds, services]);

    const allServiceColumns: ColumnDefinition<Service>[] = useMemo(() => [
        { key: 'serviceCode', label: 'كود الخدمة' },
        { key: 'serviceName', label: 'اسم الخدمة' },
        { key: 'price', label: 'السعر', render: (s) => s.price.toLocaleString() },
        { key: 'startDate', label: 'تاريخ البدء' },
        { key: 'endDate', label: 'تاريخ الانتهاء' },
    ], []);

    const serviceFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'serviceName', label: 'اسم الخدمة', type: 'string' },
        { value: 'serviceCode', label: 'كود الخدمة', type: 'string' },
    ], []);

    const filteredServices = useMemo(() => {
        if (!services) return [];
        if (!searchTerm) return services;
        const lowercasedFilter = searchTerm.toLowerCase();
        return services.filter(service =>
            Object.values(service).some(value => String(value).toLowerCase().includes(lowercasedFilter))
        );
    }, [services, searchTerm]);

    // --- Handlers ---
    const handleRowClick = (service: Service) => {
        setSelectedIds(selectedIds.includes(service.id) ? [] : [service.id]);
    };

    const handleRowDoubleClick = (service: Service) => {
        if (canWrite) openEditModal(service);
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'servicesTable'), { visibleColumns: visibleColumnKeys });
        }
    };
    
    // --- Modal and Form Handlers ---
    const openAddNewModal = () => {
        setEditingService(null);
        setFormData({
            serviceCode: `SER-${Date.now().toString().slice(-6)}`,
            serviceName: '', price: 0, startDate: '', endDate: '', terminationReason: '',
        });
        setIsFormOpen(true);
    };

    const openEditModal = (service: Service) => {
        setEditingService(service);
        setFormData({
            serviceCode: service.serviceCode, serviceName: service.serviceName, price: service.price,
            startDate: service.startDate, endDate: service.endDate, terminationReason: service.terminationReason,
        });
        setIsFormOpen(true);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile) return;
        setIsFormLoading(true);

        try {
            if (editingService) {
                await updateDoc(doc(db, "services", editingService.id), { ...formData, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Service', formData.serviceName);
            } else {
                await addDoc(collection(db, "services"), { ...formData, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Service', formData.serviceName);
            }
            queryClient.invalidateQueries({ queryKey: ['services', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error submitting form:", err);
        } finally {
            setIsFormLoading(false);
        }
    };

    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} service(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "services", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Service', `${selectedIds.length} service(s)`);
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['services', firmId] });
        }
    };
    
    // --- Render Logic ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }
    if (!hasPermission('services', 'read')) {
        return <Box sx={{ p: 8, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Typography></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ height: selectedServiceForDetails ? `calc(100% - ${panelHeight}px)` : '100%', transition: 'height 0.3s ease-in-out', overflow: 'hidden' }}>
                <ResourceDataTable
                    resourceName="الخدمات"
                    resourceSubtitle="قائمة رئيسية بجميع الخدمات التي تقدمها الشركة"
                    allColumns={allServiceColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredServices}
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
                    filterFieldOptions={serviceFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                />
            </Box>

            {selectedServiceForDetails && (
                <Paper square elevation={3} sx={{ height: `${panelHeight}px`, flexShrink: 0, p: 2, borderTop: 1, borderColor: 'divider', overflow: 'auto' }}>
                    <Box sx={{ position: 'relative' }}>
                        <IconButton onClick={() => setSelectedIds([])} sx={{ position: 'absolute', top: -12, right: -12 }}><CloseIcon /></IconButton>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>سجل بيانات: {selectedServiceForDetails.serviceName}</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                           <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedServiceForDetails.createdBy || '---'}</Box>
                           <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedServiceForDetails.createdAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                           <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedServiceForDetails.lastModifiedBy || '---'}</Box>
                           <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedServiceForDetails.lastModifiedAt?.toDate().toLocaleString('ar-SA') || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>{editingService ? `تعديل خدمة: ${editingService.serviceName}` : 'إضافة خدمة جديدة'}</DialogTitle>
                <form onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, pt: 1 }}>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth disabled size="small" label="كود الخدمة" name="serviceCode" value={formData.serviceCode} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth required size="small" label="اسم الخدمة" name="serviceName" value={formData.serviceName} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth required size="small" label="سعر الخدمة" name="price" type="number" value={formData.price} onChange={handleInputChange} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth required size="small" label="تاريخ بداية الخدمة" name="startDate" type="date" value={formData.startDate} onChange={handleInputChange} InputLabelProps={{ shrink: true }} /></Box>
                            <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth size="small" label="تاريخ انتهاء الخدمة" name="endDate" type="date" value={formData.endDate} onChange={handleInputChange} InputLabelProps={{ shrink: true }} /></Box>
                            <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth multiline rows={3} size="small" label="سبب الإنهاء" name="terminationReason" value={formData.terminationReason} onChange={handleInputChange} /></Box>
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ p: '16px 24px' }}>
                        <Button onClick={() => setIsFormOpen(false)} variant="outlined" color="inherit">إلغاء</Button>
                        <Button type="submit" variant="contained" disabled={isFormLoading}> {isFormLoading ? 'جاري الحفظ...' : 'حفظ'} </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </Box>
    );
};

export default ServicesContent;