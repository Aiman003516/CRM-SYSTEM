// src/components/ClientsDataContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, query, where, writeBatch, doc, QueryConstraint, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logAction } from '../../utils/logHelper';

import { ResourceDataTable } from '../shared/ResourceDataTable';
import type { Client, Office, FilterRule, FieldOption } from '../../types';
import type { ColumnDefinition } from '../shared/ResourceDataTable';
import type { TableDensity } from '../shared/DensityMenu';

import { Box, Button, Typography, CircularProgress, Paper } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

const fetchClients = async (firmId: string, filters: FilterRule[]): Promise<Client[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    
    const queryConstraints: QueryConstraint[] = [where("firmId", "==", firmId)];

    filters.forEach(filter => {
        if (filter.field && filter.operator && filter.value) {
            queryConstraints.push(where(filter.field, filter.operator, filter.value));
        }
    });
    
    const clientsQuery = query(collection(db, "clients"), ...queryConstraints);
    const snapshot = await getDocs(clientsQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
};

const fetchOffices = async (firmId: string): Promise<Office[]> => {
    if (!firmId) return [];
    const officesQuery = query(collection(db, "offices"), where("firmId", "==", firmId));
    const snapshot = await getDocs(officesQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office));
};

const ClientsDataContent: React.FC = () => {
    const navigate = useNavigate();
    const { user, userProfile, firmId, hasPermission } = useAuth();
    useLayout();
    const queryClient = useQueryClient();

    const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
    const [selectedClientForDetails, setSelectedClientForDetails] = useState<Client | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [appliedFilters, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    const canWrite = hasPermission('clients', 'write');
    const panelHeight = 145; // Define panel height for consistency

    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'clientsTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    setVisibleColumnKeys(['nameAr', 'city', 'officeName', 'contractType']);
                }
            });
        }
    }, [user]);

    const { data: clients, isLoading, error } = useQuery({
        queryKey: ['clients', firmId, appliedFilters],
        queryFn: () => fetchClients(firmId!, appliedFilters),
        enabled: !!firmId,
    });

    const { data: offices } = useQuery({
        queryKey: ['offices', firmId],
        queryFn: () => fetchOffices(firmId!),
        enabled: !!firmId,
    });
    
    useEffect(() => {
        if (selectedClientIds.length === 1) {
            const selectedClient = clients?.find(c => c.id === selectedClientIds[0]);
            setSelectedClientForDetails(selectedClient || null);
        } else {
            setSelectedClientForDetails(null);
        }
    }, [selectedClientIds, clients]);

    const officeMap = useMemo(() => {
        if (!offices) return new Map<string, string>();
        return new Map(offices.map(o => [o.id, o.nameAr]));
    }, [offices]);

    const allClientColumns: ColumnDefinition<Client>[] = useMemo(() => [
        { key: 'nameAr', label: 'اسم العميل' },
        { key: 'nameEn', label: 'الاسم (انجليزي)' },
        { key: 'clientCode', label: 'كود العميل' },
        { key: 'city', label: 'المدينة' },
        { key: 'address', label: 'العنوان' },
        {
            key: 'officeName',
            label: 'المكتب المسؤول',
            render: (client: Client) => <span>{officeMap.get(client.officeId) || 'N/A'}</span>
        },
        { key: 'taxNumber', label: 'الرقم الضريبي' },
        { key: 'commercialRegNo', label: 'رقم السجل التجاري' },
        { key: 'legalEntity', label: 'الكيان القانوني' },
        { key: 'contractType', label: 'نوع التعاقد' },
        { key: 'startDate', label: 'تاريخ البدء' },
        { key: 'endDate', label: 'تاريخ الانتهاء' },
    ], [officeMap]);
    
    const clientFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'nameAr', label: 'اسم العميل', type: 'string' },
        { value: 'clientCode', label: 'كود العميل', type: 'string' },
        { value: 'city', label: 'المدينة', type: 'string' },
        { value: 'legalEntity', label: 'الكيان القانوني', type: 'string' },
        { value: 'contractType', label: 'نوع التعاقد', type: 'string' },
        { value: 'taxNumber', label: 'الرقم الضريبي', type: 'string' },
        { value: 'commercialRegNo', label: 'رقم السجل التجاري', type: 'string' },
    ], []);

    const filteredClients = useMemo(() => {
        if (!clients) return [];
        if (!searchTerm) return clients;
        const lowercasedFilter = searchTerm.toLowerCase();
        return clients.filter(client => 
            Object.values(client).some(value => 
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [clients, searchTerm]);

    const handleRowClick = (client: Client) => {
        const isSelected = selectedClientIds.length === 1 && selectedClientIds[0] === client.id;
        setSelectedClientIds(isSelected ? [] : [client.id]);
    };

    const handleRowDoubleClick = (client: Client) => {
        if (canWrite) {
            navigate(`/dashboard/clients/edit/${client.id}`);
        }
    };

    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedClientIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedClientIds.length} client(s)?`)) {
            try {
                const batch = writeBatch(db);
                selectedClientIds.forEach(id => {
                    batch.delete(doc(db, "clients", id));
                });
                await batch.commit();
                await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Client', `${selectedClientIds.length} client(s)`);
                setSelectedClientIds([]);
                await queryClient.invalidateQueries({ queryKey: ['clients', firmId, appliedFilters] });
            } catch (err) {
                console.error("Error deleting clients:", err);
            }
        }
    };

    const handleExport = () => {
        if (!filteredClients || !visibleColumnKeys) return;
        const visibleCols = allClientColumns.filter(col => visibleColumnKeys.includes(col.key));
        const headers = visibleCols.map(c => c.label);
        const data = filteredClients.map(client => {
            return visibleCols.map(col => {
                if (col.render) {
                    return officeMap.get(client.officeId) || 'N/A';
                }
                return (client as any)[col.key] || '';
            });
        });
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
            + [headers.join(","), ...data.map(row => row.join(","))].join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "clients.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'clientsTable');
            try {
                await setDoc(prefDocRef, { visibleColumns: visibleColumnKeys });
            } catch (error) {
                console.error("Error saving preferences:", error);
            }
        }
    };
    
    if (!visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* --- CHANGE START --- */}
            {/* The table container now uses calc() for its height for better control. */}
            <Box sx={{ 
                height: selectedClientForDetails ? `calc(100% - ${panelHeight}px)` : '100%',
                transition: 'height 0.3s ease-in-out',
                overflow: 'hidden'
            }}>
            {/* --- CHANGE END --- */}
                <ResourceDataTable
                    resourceName="العملاء"
                    resourceSubtitle="قائمة بجميع العملاء المسجلين في النظام"
                    allColumns={allClientColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredClients}
                    isLoading={isLoading}
                    error={error as Error | null}
                    selectedIds={selectedClientIds}
                    onSelectionChange={setSelectedClientIds}
                    onRowClick={handleRowClick}
                    onRowDoubleClick={handleRowDoubleClick}
                    onAdd={() => navigate('/dashboard/clients/add')}
                    onDelete={handleDeleteSelected}
                    onExport={() => handleExport()}
                    canWrite={canWrite}
                    filterFieldOptions={clientFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                />
            </Box>

            {selectedClientForDetails && (
                <Paper 
                    square
                    elevation={3}
                    sx={{
                        // --- CHANGE START ---
                        // Giving the panel a fixed height that matches the calc() function above.
                        height: `${panelHeight}px`,
                        flexShrink: 0,
                        // --- CHANGE END ---
                        p: 2,
                        borderTop: 1,
                        borderColor: 'divider',
                        backgroundColor: 'background.paper',
                        overflow: 'auto'
                    }}
                >
                    <Box sx={{ position: 'relative' }}>
                        <Button onClick={() => setSelectedClientIds([])} sx={{ position: 'absolute', top: -8, right: -8, minWidth: 'auto', p: 0.5 }}>
                            <CloseIcon />
                        </Button>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>
                            سجل بيانات العميل: {selectedClientForDetails.nameAr}
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedClientForDetails.createdBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedClientForDetails.createdAt?.toDate().toLocaleString() || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedClientForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedClientForDetails.lastModifiedAt?.toDate().toLocaleString() || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}
        </Box>
    );
};

export default ClientsDataContent;