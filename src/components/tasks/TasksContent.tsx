// src/components/TasksContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, serverTimestamp, writeBatch, setDoc, getDoc, orderBy, QueryConstraint } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Component & Type Imports
import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { TableDensity } from '../shared/DensityMenu';
import type { CrmUser, Task } from '../../types';

// MUI Imports
import {
    Box, Button, Chip, Typography, CircularProgress, Alert, Stack,
    Dialog, DialogActions, DialogContent, DialogTitle, TextField,
    FormControl, InputLabel, Select, MenuItem, Paper, IconButton
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import CloseIcon from '@mui/icons-material/Close';

// --- Reusable Fetch Functions ---
const fetchUsers = async (firmId: string): Promise<CrmUser[]> => {
    if (!firmId) return [];
    const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
    const snapshot = await getDocs(usersQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser));
};

const fetchTasks = async (firmId: string, userId: string, canReadUsers: boolean, userFilter: 'my_tasks' | 'all', employeeFilter: string, statusFilter: 'Pending' | 'Completed' | 'all'): Promise<Task[]> => {
    if (!firmId) throw new Error("Firm ID is required.");

    const constraints: QueryConstraint[] = [where("firmId", "==", firmId)];

    if (canReadUsers) {
        if (userFilter === 'all' && employeeFilter !== 'all') {
            constraints.push(where('assignedToId', '==', employeeFilter));
        } else if (userFilter === 'my_tasks') {
            constraints.push(where('assignedToId', '==', userId));
        }
    } else {
        constraints.push(where('assignedToId', '==', userId));
    }
    
    if (statusFilter !== 'all') {
        constraints.push(where('status', '==', statusFilter));
    }

    constraints.push(orderBy('dueDate', 'asc'));
    
    const tasksQuery = query(collection(db, 'tasks'), ...constraints);
    const snapshot = await getDocs(tasksQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
};


const TasksContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const queryClient = useQueryClient();

    // --- State Management ---
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedTaskForReport, setSelectedTaskForReport] = useState<Task | null>(null);
    const [reportData, setReportData] = useState({ visitDate: '', visitNotes: '' });
    const [reportSubmitLoading, setReportSubmitLoading] = useState(false);

    // Filters
    const [userFilter, setUserFilter] = useState<'my_tasks' | 'all'>('my_tasks');
    const [statusFilter, setStatusFilter] = useState<'Pending' | 'Completed' | 'all'>('Pending');
    const [employeeFilter, setEmployeeFilter] = useState<string>('all');
    
    // Table Appearance
    const [searchTerm, setSearchTerm] = useState('');
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    const canWrite = hasPermission('tasks', 'write');
    const canReadUsers = hasPermission('users', 'read');
    const panelHeight = 120; // Define panel height for consistency

    // --- Data Fetching with React Query ---
    const { data: users, isLoading: usersLoading } = useQuery({
        queryKey: ['users', firmId],
        queryFn: () => fetchUsers(firmId!),
        enabled: !!firmId && canReadUsers,
    });
    
    const { data: tasks, isLoading, error } = useQuery({
        queryKey: ['tasks', firmId, userFilter, employeeFilter, statusFilter],
        queryFn: () => fetchTasks(firmId!, user!.uid, canReadUsers, userFilter, employeeFilter, statusFilter),
        enabled: !!firmId && !!user,
    });

    // --- User Preferences ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'tasksTable');
            getDoc(prefDocRef).then(docSnap => {
                setVisibleColumnKeys(
                    docSnap.exists() && docSnap.data().visibleColumns 
                    ? docSnap.data().visibleColumns 
                    : ['title', 'clientName', 'dueDate', 'assignedToName', 'status', 'actions']
                );
            });
        }
    }, [user]);

    // --- Memoization and Lookups ---
    const userMap = useMemo(() => new Map(users?.map(u => [u.id, u.nameAr])), [users]);
    const filteredTasks = useMemo(() => {
        if (!tasks) return [];
        if (!searchTerm) return tasks;
        const lowercasedFilter = searchTerm.toLowerCase();
        return tasks.filter(task => 
            task.title.toLowerCase().includes(lowercasedFilter) ||
            task.clientName.toLowerCase().includes(lowercasedFilter)
        );
    }, [tasks, searchTerm]);
    
    // --- Handlers ---
    const handleStatusChange = async (task: Task, newStatus: 'Pending' | 'Completed') => {
        if (!firmId || !user || !userProfile) return;
        const updateData = { status: newStatus, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
        await updateDoc(doc(db, 'tasks', task.id), updateData);
        await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Task', `Status changed for: ${task.title}`);
        await queryClient.invalidateQueries({ queryKey: ['tasks'] });
    };

    const handleOpenReportModal = (task: Task) => {
        setSelectedTaskForReport(task);
        setReportData({
            visitDate: task.visitDate || new Date().toISOString().split('T')[0],
            visitNotes: task.visitNotes || ''
        });
        setIsReportModalOpen(true);
    };

    const handleSaveReport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedTaskForReport || !firmId || !user || !userProfile) return;
        setReportSubmitLoading(true);
        const dataToSave = { ...reportData, status: 'Completed' as const, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr };
        await updateDoc(doc(db, 'tasks', selectedTaskForReport.id), dataToSave);
        await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Task', `Report submitted for: ${selectedTaskForReport.title}`);
        await queryClient.invalidateQueries({ queryKey: ['tasks'] });
        setIsReportModalOpen(false);
        setReportSubmitLoading(false);
    };

    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile || selectedIds.length === 0) return;
        if (window.confirm(`هل أنت متأكد من حذف ${selectedIds.length} مهمة؟`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "tasks", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Task', `${selectedIds.length} task(s)`);
            setSelectedIds([]);
            await queryClient.invalidateQueries({ queryKey: ['tasks'] });
        }
    };

    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            await setDoc(doc(db, 'users', user.uid, 'preferences', 'tasksTable'), { visibleColumns: visibleColumnKeys });
        }
    };

    const handleRowDoubleClick = (task: Task) => {
        if (canWrite && task.type === 'Visit Report') {
            handleOpenReportModal(task);
        }
    };
    
    // --- Column Definitions for ResourceDataTable ---
    const allTaskColumns: ColumnDefinition<Task>[] = useMemo(() => [
        { key: 'title', label: 'المهمة', render: (task) => (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box sx={{ width: '4px', height: '24px', borderRadius: '2px', mr: 1.5,
                    bgcolor: task.type === 'Arrange Visit' ? 'info.main' : task.type === 'Visit Report' ? 'secondary.main' : 'success.main'
                }} />
                <Box>
                    <Typography variant="body2" fontWeight="500">{task.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{task.type}</Typography>
                </Box>
            </Box>
        )},
        { key: 'clientName', label: 'العميل' },
        { key: 'dueDate', label: 'تاريخ الإستحقاق' },
        { key: 'assignedToName', label: 'الموظف المسؤول', render: (task) => userMap.get(task.assignedToId) || 'N/A' },
        { key: 'status', label: 'الحالة', render: (task) => (
            <Chip 
                label={task.status === 'Pending' ? 'قيد الإنتظار' : 'مكتملة'} 
                color={task.status === 'Pending' ? 'warning' : 'success'} 
                size="small" 
                variant="outlined"
            />
        )},
        { key: 'actions', label: 'إجراء', render: (task) => (
            <Box onClick={(e) => e.stopPropagation()}>
                 {task.type === 'Visit Report' ? (
                    <Button size="small" variant="contained" disableElevation onClick={() => handleOpenReportModal(task)} disabled={!canWrite && task.status === 'Pending'}>
                        {task.status === 'Pending' ? 'إضافة تقرير' : 'عرض التقرير'}
                    </Button>
                ) : task.status === 'Pending' ? (
                    <Button size="small" variant="contained" color="success" disableElevation onClick={() => handleStatusChange(task, 'Completed')} disabled={!canWrite}>
                        وضع علامة كمكتمل
                    </Button>
                ) : null}
            </Box>
        )}
    ], [userMap, canWrite]);

    // --- Custom Toolbar Component ---
    const ToolbarFilters = () => (
        <Stack direction="row" spacing={2} alignItems="center">
            {canReadUsers && (
                <FormControl size="small" sx={{ minWidth: 120 }}>
                    <InputLabel>عرض</InputLabel>
                    <Select value={userFilter} label="عرض" onChange={e => setUserFilter(e.target.value as any)}>
                        <MenuItem value="my_tasks">مهامي فقط</MenuItem>
                        <MenuItem value="all">كل المهام</MenuItem>
                    </Select>
                </FormControl>
            )}
            {canReadUsers && userFilter === 'all' && (
                 <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>الموظف</InputLabel>
                    <Select value={employeeFilter} label="الموظف" onChange={e => setEmployeeFilter(e.target.value)}>
                        <MenuItem value="all">الكل</MenuItem>
                        {users?.map(u => <MenuItem key={u.id} value={u.id}>{u.nameAr}</MenuItem>)}
                    </Select>
                </FormControl>
            )}
            <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>الحالة</InputLabel>
                <Select value={statusFilter} label="الحالة" onChange={e => setStatusFilter(e.target.value as any)}>
                    <MenuItem value="Pending">قيد الإنتظار</MenuItem>
                    <MenuItem value="Completed">مكتملة</MenuItem>
                    <MenuItem value="all">الكل</MenuItem>
                </Select>
            </FormControl>
        </Stack>
    );

    // --- Render Logic ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }
    if (!hasPermission('tasks', 'read')) {
        return <Box sx={{ p: 3 }}><Alert severity="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Alert></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* --- CHANGE START: This Box now controls the table's height --- */}
            <Box sx={{
                height: selectedTask ? `calc(100% - ${panelHeight}px)` : '100%',
                transition: 'height 0.3s ease-in-out',
                overflow: 'hidden'
            }}>
                <ResourceDataTable<Task>
                    resourceName="قائمة المهام"
                    allColumns={allTaskColumns}
                    visibleColumnKeys={visibleColumnKeys}
                    onVisibleColumnKeysChange={setVisibleColumnKeys}
                    onSaveColumnPreferences={handleSaveColumnPreferences}
                    data={filteredTasks}
                    isLoading={isLoading || usersLoading}
                    error={error as Error | null}
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    onRowClick={setSelectedTask}
                    onRowDoubleClick={handleRowDoubleClick}
                    onAdd={() => alert("Navigate to Add Task page - not implemented")}
                    onDelete={handleDeleteSelected}
                    onExport={() => alert("Export function not implemented for tasks")}
                    canWrite={canWrite}
                    tableDensity={density}
                    onDensityChange={setDensity}
                    searchTerm={searchTerm}
                    onSearchTermChange={setSearchTerm}
                    customToolbarActions={<ToolbarFilters />}
                    filterFieldOptions={[]}
                    onApplyFilters={() => {}}
                />
            </Box>
            {/* --- CHANGE END --- */}
            
            {/* Report Modal */}
            {isReportModalOpen && selectedTaskForReport && (
                <Dialog open={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} maxWidth="sm" fullWidth>
                    <DialogTitle fontWeight="bold">تقرير الزيارة: {selectedTaskForReport.title}</DialogTitle>
                    <Box component="form" onSubmit={handleSaveReport}>
                        <DialogContent>
                            <Typography color="text.secondary" gutterBottom>للعميل: {selectedTaskForReport.clientName}</Typography>
                            <Stack spacing={2} mt={2}>
                                <TextField label="تاريخ الزيارة الفعلي" type="date" value={reportData.visitDate} onChange={e => setReportData({...reportData, visitDate: e.target.value})} required InputLabelProps={{ shrink: true }} />
                                <TextField label="الملاحظات" multiline rows={4} value={reportData.visitNotes} onChange={e => setReportData({...reportData, visitNotes: e.target.value})} placeholder="اكتب ملاحظاتك عن الزيارة هنا..." />
                            </Stack>
                        </DialogContent>
                        <DialogActions sx={{ p: 3 }}>
                            <Button onClick={() => setIsReportModalOpen(false)}>إلغاء</Button>
                            <LoadingButton type="submit" variant="contained" loading={reportSubmitLoading}>
                                {selectedTaskForReport.status === 'Pending' ? 'حفظ وإكمَال المهمة' : 'تحديث التقرير'}
                            </LoadingButton>
                        </DialogActions>
                    </Box>
                </Dialog>
            )}
            
            {/* --- CHANGE START: The History Panel now works within the flexbox layout --- */}
            {selectedTask && (
                 <Paper elevation={6} square sx={{
                    height: `${panelHeight}px`,
                    flexShrink: 0,
                    p: 2, 
                    overflow: 'auto',
                    position: 'relative'
                 }}>
                     <IconButton onClick={() => setSelectedTask(null)} sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon /></IconButton>
                     <Typography variant="h6" fontWeight="bold" gutterBottom>سجل المهمة: {selectedTask.title}</Typography>
                     <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 1 }}>
                        <Box><Typography component="span" fontWeight="bold" color="text.secondary">المدخل:</Typography> {selectedTask.createdBy || '---'}</Box>
                        <Box><Typography component="span" fontWeight="bold" color="text.secondary">تاريخ الإدخال:</Typography> {selectedTask.createdAt?.toDate().toLocaleString() || '---'}</Box>
                        <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر معدل:</Typography> {selectedTask.lastModifiedBy || '---'}</Box>
                        <Box><Typography component="span" fontWeight="bold" color="text.secondary">آخر تعديل:</Typography> {selectedTask.lastModifiedAt?.toDate().toLocaleString() || '---'}</Box>
                    </Box>
                 </Paper>
            )}
            {/* --- CHANGE END --- */}
        </Box>
    );
};

export default TasksContent;