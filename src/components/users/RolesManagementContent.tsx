// src/components/RolesManagementContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, query, where, writeBatch, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Component & Type Imports
import { ResourceDataTable } from '../shared/ResourceDataTable';
import type { ColumnDefinition } from '../shared/ResourceDataTable';
import type { TableDensity } from '../shared/DensityMenu';
import type { FieldOption, Role } from '../../types'; // Import Role type

// MUI Imports
import {
    Box, Button, Dialog, DialogActions,
    DialogContent, DialogTitle, TextField, FormControl,
    InputLabel, Select, MenuItem, CircularProgress, Alert
} from '@mui/material';
import { LoadingButton } from '@mui/lab';

// --- Reusable Fetch Function ---
const fetchRoles = async (firmId: string): Promise<Role[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const q = query(collection(db, "roles"), where("firmId", "==", firmId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role));
};

const initialPermissions: Role['permissions'] = {
    clients: 'none', users: 'none', reps: 'none',
    offices: 'none', auditOffices: 'none', tasks: 'none',
    services: 'none', reports: 'none', roles: 'none',
    audit_log: 'none',
};

const permissionOptions: { key: keyof Role['permissions']; label: string; levels: string[] }[] = [
    { key: 'reports', label: 'لوحة تحكم المدير والتقارير', levels: ['write', 'read', 'none'] },
    { key: 'clients', label: 'العملاء', levels: ['write', 'read', 'none'] },
    { key: 'services', label: 'الخدمات', levels: ['write', 'read', 'none'] },
    { key: 'users', label: 'المستخدمين', levels: ['write', 'read', 'none'] },
    { key: 'reps', label: 'المناديب', levels: ['write', 'read', 'none'] },
    { key: 'offices', label: 'بيانات المكتب', levels: ['write', 'read', 'none'] },
    { key: 'auditOffices', label: 'مكاتب المراجعة', levels: ['write', 'read', 'none'] },
    { key: 'tasks', label: 'المهام', levels: ['write', 'read', 'none'] },
    { key: 'roles', label: 'إدارة الأدوار', levels: ['write', 'read', 'none'] },
    { key: 'audit_log', label: 'السجل الرقابي', levels: ['read', 'none'] },
];

const permissionTranslations: { [key: string]: string } = {
    write: 'كتابة', read: 'قراءة', none: 'لا يوجد',
};

const RolesManagementContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const queryClient = useQueryClient();

    const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [formSubmitLoading, setFormSubmitLoading] = useState(false);
    const [formData, setFormData] = useState<{ name: string; permissions: Role['permissions'] }>({
        name: '', permissions: initialPermissions,
    });
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);
    const [searchTerm, setSearchTerm] = useState(''); // --- ADDED ---
    
    const canWrite = hasPermission('roles', 'write');

    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'rolesTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    setVisibleColumnKeys(['name', 'permissionsSummary']);
                }
            });
        }
    }, [user]);

    const { data: roles, isLoading: isTableLoading, error } = useQuery({
        queryKey: ['roles', firmId],
        queryFn: () => fetchRoles(firmId!),
        enabled: !!firmId,
    });

    const allRoleColumns: ColumnDefinition<Role>[] = useMemo(() => [
        { key: 'name', label: 'اسم الدور' },
        {
            key: 'permissionsSummary',
            label: 'أهم الصلاحيات',
            render: (role: Role) => (
                <span>
                    العملاء: {permissionTranslations[role.permissions.clients]}, المستخدمين: {permissionTranslations[role.permissions.users]}
                </span>
            )
        },
    ], []);

    const roleFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'name', label: 'اسم الدور', type: 'string' },
    ], []);

    // --- ADDED --- Client-side filtering based on search term
    const filteredRoles = useMemo(() => {
        if (!roles) return [];
        if (!searchTerm) return roles;
        const lowercasedFilter = searchTerm.toLowerCase();
        return roles.filter(role => 
            role.name.toLowerCase().includes(lowercasedFilter)
        );
    }, [roles, searchTerm]);

    const openForm = (role: Role | null = null) => {
        if (role) {
            setEditingRole(role);
            setFormData({ name: role.name, permissions: { ...initialPermissions, ...role.permissions } });
        } else {
            setEditingRole(null);
            setFormData({ name: '', permissions: initialPermissions });
        }
        setIsFormOpen(true);
    };
    
    // --- ADDED --- Row click handler to select a single item
    const handleRowClick = (role: Role) => {
        const isSelected = selectedRoleIds.length === 1 && selectedRoleIds[0] === role.id;
        setSelectedRoleIds(isSelected ? [] : [role.id]);
    };

    const handleRowDoubleClick = (role: Role) => {
        if (canWrite) {
            openForm(role);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile?.nameAr) return;
        setFormSubmitLoading(true);
        
        try {
            const dataToSave = { ...formData, firmId };
            if (editingRole) {
                const roleRef = doc(db, "roles", editingRole.id);
                await updateDoc(roleRef, dataToSave);
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Role', dataToSave.name);
            } else {
                await addDoc(collection(db, "roles"), dataToSave);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Role', dataToSave.name);
            }
            await queryClient.invalidateQueries({ queryKey: ['roles', firmId] });
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error saving role:", error);
        } finally {
            setFormSubmitLoading(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedRoleIds.length === 0) return;
        
        const rolesToDelete = roles?.filter(r => selectedRoleIds.includes(r.id) && r.name !== 'Super Admin') || [];
        if (rolesToDelete.length === 0) {
            alert("لا يمكن حذف دور Super Admin.");
            return;
        }

        if (window.confirm(`هل أنت متأكد من حذف ${rolesToDelete.length} دور؟`)) {
            const batch = writeBatch(db);
            rolesToDelete.forEach(role => batch.delete(doc(db, "roles", role.id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Role', `${rolesToDelete.length} role(s)`);
            setSelectedRoleIds([]);
            await queryClient.invalidateQueries({ queryKey: ['roles', firmId] });
        }
    };

    // --- ADDED --- Export handler function
    const handleExport = () => {
        if (!filteredRoles || !visibleColumnKeys) return;
        const visibleCols = allRoleColumns.filter(col => visibleColumnKeys.includes(col.key));
        const headers = visibleCols.map(c => c.label);
        const data = filteredRoles.map(role => {
            return visibleCols.map(col => {
                if (col.render) {
                    return `العملاء: ${permissionTranslations[role.permissions.clients]}, المستخدمين: ${permissionTranslations[role.permissions.users]}`;
                }
                return (role as any)[col.key] || '';
            });
        });
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF"
            + [headers.join(","), ...data.map(row => row.join(","))].join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "roles.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'rolesTable');
            await setDoc(prefDocRef, { visibleColumns: visibleColumnKeys });
        }
    };

    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    if (!hasPermission('roles', 'read')) {
        return <Box sx={{ p: 3 }}><Alert severity="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Alert></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%' }}>
            <ResourceDataTable<Role>
                resourceName="الأدوار والصلاحيات"
                resourceSubtitle="قائمة بجميع الأدوار والصلاحيات في النظام"
                allColumns={allRoleColumns}
                visibleColumnKeys={visibleColumnKeys}
                onVisibleColumnKeysChange={setVisibleColumnKeys}
                onSaveColumnPreferences={handleSaveColumnPreferences}
                data={filteredRoles}
                isLoading={isTableLoading}
                error={error as Error | null}
                selectedIds={selectedRoleIds}
                onSelectionChange={setSelectedRoleIds}
                onRowClick={handleRowClick} // --- ADDED ---
                onRowDoubleClick={handleRowDoubleClick}
                onAdd={() => openForm()}
                onDelete={handleDeleteSelected}
                onExport={handleExport} // --- ADDED ---
                canWrite={canWrite}
                filterFieldOptions={roleFieldOptions}
                onApplyFilters={() => {}} 
                tableDensity={density}
                onDensityChange={setDensity}
                searchTerm={searchTerm} // --- ADDED ---
                onSearchTermChange={setSearchTerm} // --- ADDED ---
            />

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle fontWeight="bold">{editingRole ? 'تعديل دور' : 'إضافة دور جديد'}</DialogTitle>
                <Box component="form" onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <TextField autoFocus margin="dense" label="اسم الدور" type="text" fullWidth variant="outlined" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} required sx={{ mb: 3 }} />
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1 }}>
                            {permissionOptions.map(option => (
                                <Box key={option.key} sx={{ width: { xs: '100%', sm: '50%', md: '33.33%' }, p: 1 }}>
                                    <FormControl fullWidth size="small">
                                        <InputLabel>{option.label}</InputLabel>
                                        <Select size="small" value={formData.permissions[option.key] || 'none'} label={option.label} onChange={e => setFormData(p => ({ ...p, permissions: { ...p.permissions, [option.key]: e.target.value as any } }))} >
                                            {option.levels.map(level => (
                                                <MenuItem key={level} value={level}>{permissionTranslations[level]}</MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Box>
                            ))}
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ p: '16px 24px' }}>
                        <Button onClick={() => setIsFormOpen(false)}>إلغاء</Button>
                        <LoadingButton type="submit" variant="contained" loading={formSubmitLoading}>حفظ</LoadingButton>
                    </DialogActions>
                </Box>
            </Dialog>
        </Box>
    );
};

export default RolesManagementContent;