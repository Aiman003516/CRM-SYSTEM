// src/components/UsersDataContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, query, where, writeBatch, doc, setDoc, getDoc, updateDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logAction } from '../../utils/logHelper';

import { ResourceDataTable } from '../shared/ResourceDataTable';
import type { CrmUser, FilterRule, FieldOption, Role } from '../../types'; // <-- CORRECTED IMPORT
import type { ColumnDefinition } from '../shared/ResourceDataTable';
import type { TableDensity } from '../shared/DensityMenu';

import { 
    Box, Button, Typography, CircularProgress, Paper, Chip, Stack,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';

// Helper function to get styling for status chips
const getStatusChipProps = (status: CrmUser['status']) => {
    switch (status) {
        case 'Active': return { label: 'فعال', color: 'success' as const };
        case 'Inactive': return { label: 'غير فعال', color: 'error' as const };
        case 'Pending': return { label: 'قيد التفعيل', color: 'warning' as const };
        default: return { label: status, color: 'default' as const };
    }
};

// --- React Query Fetching Functions ---
const fetchUsers = async (firmId: string, filters: FilterRule[]): Promise<CrmUser[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    const constraints = [where("firmId", "==", firmId)];
    filters.forEach(f => {
        if (f.field && f.operator && f.value) constraints.push(where(f.field, f.operator, f.value));
    });
    const usersQuery = query(collection(db, "users"), ...constraints);
    const snapshot = await getDocs(usersQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser));
};

const fetchRoles = async (firmId: string): Promise<Role[]> => {
    if (!firmId) return [];
    const rolesQuery = query(collection(db, "roles"), where("firmId", "==", firmId));
    const snapshot = await getDocs(rolesQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role));
};

const UsersDataContent: React.FC = () => {
    const navigate = useNavigate();
    const { user, userProfile, firmId, hasPermission } = useAuth();
    const queryClient = useQueryClient();

    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedUserForDetails, setSelectedUserForDetails] = useState<CrmUser | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [appliedFilters, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<CrmUser | null>(null);
    // --- CHANGE START: Add email and password to formData state ---
    const [formData, setFormData] = useState({
        nameAr: '', nameEn: '', email: '', password: '', startDate: '', endDate: '', reasonForLeaving: '', 
        status: 'Pending' as CrmUser['status'], roleId: '', jobTitle: ''
    });
    // --- CHANGE END ---

    const canWrite = hasPermission('users', 'write');
    const panelHeight = 145;

    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'usersTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    setVisibleColumnKeys(['nameAr', 'status', 'roleName', 'startDate', 'jobTitle']);
                }
            });
        }
    }, [user]);

    const { data: users, isLoading, error } = useQuery({
        queryKey: ['users', firmId, appliedFilters],
        queryFn: () => fetchUsers(firmId!, appliedFilters),
        enabled: !!firmId,
    });

    const { data: roles } = useQuery({
        queryKey: ['roles', firmId],
        queryFn: () => fetchRoles(firmId!),
        enabled: !!firmId,
    });
    
    useEffect(() => {
        if (selectedIds.length === 1) {
            const selectedUser = users?.find(u => u.id === selectedIds[0]);
            setSelectedUserForDetails(selectedUser || null);
        } else {
            setSelectedUserForDetails(null);
        }
    }, [selectedIds, users]);

    const rolesMap = useMemo(() => {
        if (!roles) return new Map<string, string>();
        return new Map(roles.map(r => [r.id, r.name]));
    }, [roles]);

    const openAddNewModal = () => {
        setEditingUser(null);
        setFormData({
            nameAr: '', nameEn: '', email: '', password: '', status: 'Pending', roleId: '',
            startDate: new Date().toISOString().split('T')[0],
            endDate: '', reasonForLeaving: '', jobTitle: ''
        });
        setIsFormOpen(true);
    };

    const openEditModal = (userToEdit: CrmUser) => {
        setEditingUser(userToEdit);
        setFormData({
            nameAr: userToEdit.nameAr || '',
            nameEn: userToEdit.nameEn || '',
            email: (userToEdit as any).email || '', // Add email
            password: '', // Password is not edited here
            status: userToEdit.status,
            roleId: userToEdit.roleId,
            startDate: userToEdit.startDate || '',
            endDate: userToEdit.endDate || '',
            reasonForLeaving: userToEdit.reasonForLeaving || '',
            jobTitle: userToEdit.jobTitle || ''
        });
        setIsFormOpen(true);
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile) return;
        
        // --- CHANGE START: Remove password from the data to be saved to Firestore ---
        const { password, ...dataToSaveToFirestore } = formData;
        // --- CHANGE END ---

        try {
            if (editingUser) {
                const dataToSave = { ...dataToSaveToFirestore, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
                await updateDoc(doc(db, "users", editingUser.id), dataToSave);
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'User', formData.nameAr);
            } else {
                // NOTE: This creates the user profile in Firestore, but the actual login must be created
                // via Firebase Authentication, which is what the "Bulk Add" feature does.
                const dataToSave = { ...dataToSaveToFirestore, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr };
                await addDoc(collection(db, "users"), dataToSave);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'User', formData.nameAr);
            }
            await queryClient.invalidateQueries({ queryKey: ['users', firmId] });
            setIsFormOpen(false);
        } catch (err) {
            console.error("Error saving user data:", err);
        }
    };

    const allUserColumns: ColumnDefinition<CrmUser>[] = useMemo(() => [
        { key: 'nameAr', label: 'الاسم (عربي)' },
        { key: 'nameEn', label: 'الاسم (انجليزي)' },
        { key: 'email', label: 'البريد الإلكتروني' },
        { 
            key: 'status', 
            label: 'الحالة',
            render: (user) => <Chip size="small" {...getStatusChipProps(user.status)} />
        },
        { 
            key: 'roleName', 
            label: 'الدور',
            render: (user) => <span>{rolesMap.get(user.roleId) || 'N/A'}</span>
        },
        { key: 'jobTitle', label: 'المسمى الوظيفي' },
        { key: 'startDate', label: 'تاريخ البدء' },
    ], [rolesMap]);
    
    const userFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'nameAr', label: 'الاسم', type: 'string' },
        { value: 'email', label: 'البريد الإلكتروني', type: 'string' },
        { value: 'status', label: 'الحالة', type: 'string' },
        { value: 'jobTitle', label: 'المسمى الوظيفي', type: 'string' },
    ], []);

    const filteredUsers = useMemo(() => {
        if (!users) return [];
        if (!searchTerm) return users;
        const lowercasedFilter = searchTerm.toLowerCase();
        return users.filter(user => 
            (user.nameAr && user.nameAr.toLowerCase().includes(lowercasedFilter)) ||
            (user.nameEn && user.nameEn.toLowerCase().includes(lowercasedFilter)) ||
            ((user as any).email && (user as any).email.toLowerCase().includes(lowercasedFilter))
        );
    }, [users, searchTerm]);

    const handleRowClick = (user: CrmUser) => {
        setSelectedIds(prev => (prev.length === 1 && prev[0] === user.id) ? [] : [user.id]);
    };

    const handleRowDoubleClick = (user: CrmUser) => {
        if (canWrite) openEditModal(user);
    };

    const handleDeleteSelected = async () => {
        if (!canWrite || !firmId || !user || !userProfile || selectedIds.length === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} user(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "users", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'User', `${selectedIds.length} user(s)`);
            setSelectedIds([]);
            await queryClient.invalidateQueries({ queryKey: ['users', firmId] });
        }
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'usersTable'), { visibleColumns: visibleColumnKeys });
        }
    };
    
    if (!visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ height: selectedUserForDetails ? `calc(100% - ${panelHeight}px)` : '100%', transition: 'height 0.3s ease-in-out', overflow: 'hidden' }}>
                <ResourceDataTable
                    resourceName="المستخدمين"
                    resourceSubtitle="قائمة بجميع المستخدمين المسجلين في النظام"
                    allColumns={allUserColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredUsers}
                    isLoading={isLoading}
                    error={error as Error | null}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    onRowClick={handleRowClick}
                    onRowDoubleClick={handleRowDoubleClick}
                    onAdd={() => {}}
                    onDelete={handleDeleteSelected}
                    onExport={() => { /* Implement export logic */ }}
                    canWrite={canWrite}
                    filterFieldOptions={userFieldOptions}
                    onApplyFilters={setAppliedFilters}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                    customToolbarActions={
                        <Stack direction="row" spacing={1}>
                            <Button variant="contained" onClick={() => navigate('/dashboard/users/bulk-add')} disabled={!canWrite} size="small" color="secondary">
                                إضافة دفعة واحدة
                            </Button>
                            <Button variant="contained" onClick={openAddNewModal} disabled={!canWrite} size="small" startIcon={<AddIcon />}>
                                إضافة مستخدم
                            </Button>
                        </Stack>
                    }
                />
            </Box>

            {selectedUserForDetails && (
                <Paper square elevation={3} sx={{ height: `${panelHeight}px`, flexShrink: 0, p: 2, borderTop: 1, borderColor: 'divider', backgroundColor: 'background.paper', overflow: 'auto' }}>
                    <Box sx={{ position: 'relative' }}>
                        <Button onClick={() => setSelectedIds([])} sx={{ position: 'absolute', top: -8, right: -8, minWidth: 'auto', p: 0.5 }}><CloseIcon /></Button>
                        <Typography variant="h6" fontWeight="bold" color="text.primary" mb={2} borderBottom={1} borderColor="divider" pb={1}>
                            بيانات المستخدم: {selectedUserForDetails.nameAr}
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 24px', fontSize: '0.875rem' }}>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedUserForDetails.createdBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedUserForDetails.createdAt?.toDate().toLocaleString() || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedUserForDetails.lastModifiedBy || '---'}</Box>
                            <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedUserForDetails.lastModifiedAt?.toDate().toLocaleString() || '---'}</Box>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Dialog open={isFormOpen} onClose={() => setIsFormOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>
                    {editingUser ? `تعديل المستخدم: ${editingUser.nameAr}` : 'إضافة مستخدم جديد'}
                </DialogTitle>
                <form onSubmit={handleFormSubmit}>
                    <DialogContent>
                        <Stack spacing={2} sx={{ pt: 1 }}>
                            <TextField size="small" label="الاسم (عربي)" value={formData.nameAr} onChange={(e) => setFormData(p => ({...p, nameAr: e.target.value}))} required fullWidth />
                            <TextField size="small" label="الاسم (انجليزي)" value={formData.nameEn} onChange={(e) => setFormData(p => ({...p, nameEn: e.target.value}))} required fullWidth />
                            
                            {/* --- CHANGE START: Added Email and conditional Password fields --- */}
                            <TextField size="small" type="email" label="البريد الإلكتروني" value={formData.email} onChange={(e) => setFormData(p => ({...p, email: e.target.value}))} required fullWidth />
                            {!editingUser && (
                                <TextField size="small" type="password" label="كلمة المرور" value={formData.password} onChange={(e) => setFormData(p => ({...p, password: e.target.value}))} required fullWidth />
                            )}
                            {/* --- CHANGE END --- */}

                            <TextField size="small" label="المسمى الوظيفي" value={formData.jobTitle} onChange={(e) => setFormData(p => ({...p, jobTitle: e.target.value}))} fullWidth />
                            <TextField size="small" label="تاريخ البدء" type="date" value={formData.startDate} onChange={(e) => setFormData(p => ({...p, startDate: e.target.value}))} required fullWidth InputLabelProps={{ shrink: true }} />
                            <TextField size="small" label="تاريخ التوقف" type="date" value={formData.endDate} onChange={(e) => setFormData(p => ({...p, endDate: e.target.value}))} fullWidth InputLabelProps={{ shrink: true }} />
                            <TextField size="small" label="سبب التوقف" value={formData.reasonForLeaving} onChange={(e) => setFormData(p => ({...p, reasonForLeaving: e.target.value}))} fullWidth multiline rows={2} />
                            <FormControl fullWidth size="small">
                                <InputLabel>حالة المستخدم</InputLabel>
                                <Select label="حالة المستخدم" value={formData.status} onChange={(e) => setFormData(p => ({...p, status: e.target.value as CrmUser['status']}))}>
                                    <MenuItem value="Pending">قيد التفعيل</MenuItem>
                                    <MenuItem value="Active">فعال</MenuItem>
                                    <MenuItem value="Inactive">غير فعال</MenuItem>
                                </Select>
                            </FormControl>
                             <FormControl fullWidth required size="small">
                                <InputLabel>الدور</InputLabel>
                                <Select label="الدور" value={formData.roleId} onChange={(e) => setFormData(p => ({...p, roleId: e.target.value}))}>
                                    {roles?.map(role => <MenuItem key={role.id} value={role.id}>{role.name}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: '16px 24px' }}>
                        <Button onClick={() => setIsFormOpen(false)}>إلغاء</Button>
                        <Button type="submit" variant="contained">حفظ</Button>
                    </DialogActions>
                </form>
            </Dialog>
        </Box>
    );
};

export default UsersDataContent;