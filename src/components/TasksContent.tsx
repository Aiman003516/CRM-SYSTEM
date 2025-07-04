// src/components/TasksContent.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs, orderBy, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

interface Task {
    id: string; 
    title: string; 
    clientId: string; 
    clientName: string;
    assignedToId: string; 
    dueDate: string; 
    status: 'Pending' | 'Completed';
    type: 'Arrange Visit' | 'Visit Report' | 'Monthly Report';
    notes?: string; 
    visitDate?: string; 
    visitNotes?: string;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

interface CrmUser { id: string; nameAr: string; }

const getTodayString = () => new Date().toISOString().split('T')[0];

const TasksContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
    const [allTasks, setAllTasks] = useState<Task[]>([]);
    const [groupedTasks, setGroupedTasks] = useState<{[date: string]: Task[]}>({});
    const [users, setUsers] = useState<CrmUser[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [userFilter, setUserFilter] = useState<'my_tasks' | 'all'>('my_tasks');
    const [statusFilter, setStatusFilter] = useState<'Pending' | 'Completed' | 'all'>('Pending');
    const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
    
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedTaskForReport, setSelectedTaskForReport] = useState<Task | null>(null);
    const [reportData, setReportData] = useState({ visitDate: '', visitNotes: '' });

    // --- NEW: State for the floating history panel ---
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);

    const todayString = getTodayString();
    const canWrite = hasPermission('tasks', 'write');

    useEffect(() => {
        if (!firmId) return;

        if (hasPermission('users', 'read')) {
            const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
            getDocs(usersQuery).then(snapshot => {
                setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
            });
        }
    }, [firmId, hasPermission]);

    useEffect(() => {
        if (!user || !firmId) return;
        setIsLoading(true);
        let q;
        const tasksCollection = collection(db, 'tasks');
        const baseQuery = where('firmId', '==', firmId);

        if (hasPermission('users', 'read')) {
            if (userFilter === 'all' && selectedEmployee === 'all') {
                q = query(tasksCollection, baseQuery, orderBy('dueDate', 'asc'));
            } else if (userFilter === 'all' && selectedEmployee !== 'all') {
                q = query(tasksCollection, baseQuery, where('assignedToId', '==', selectedEmployee), orderBy('dueDate', 'asc'));
            } else {
                q = query(tasksCollection, baseQuery, where('assignedToId', '==', user.uid), orderBy('dueDate', 'asc'));
            }
        } else {
            q = query(tasksCollection, baseQuery, where('assignedToId', '==', user.uid), orderBy('dueDate', 'asc'));
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
            setAllTasks(fetchedTasks);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching tasks:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, firmId, hasPermission, userFilter, selectedEmployee]);

    useEffect(() => {
        const tasksToProcess = statusFilter === 'all' ? allTasks : allTasks.filter(task => task.status === statusFilter);
        const groups = tasksToProcess.reduce((acc, task) => {
            const date = task.dueDate;
            (acc[date] = acc[date] || []).push(task);
            return acc;
        }, {} as {[date: string]: Task[]});
        setGroupedTasks(groups);
    }, [allTasks, statusFilter]);

    const handleStatusChange = async (taskId: string, newStatus: 'Pending' | 'Completed') => {
        if (!firmId || !user || !userProfile) return;
        const taskRef = doc(db, 'tasks', taskId);
        const taskToUpdate = allTasks.find(t => t.id === taskId);
        if(!taskToUpdate) return;
        
        const updateData = { 
            status: newStatus,
            lastModifiedAt: serverTimestamp(),
            lastModifiedBy: userProfile.nameAr
        };
        await updateDoc(taskRef, updateData);
        await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Task', `Status changed for: ${taskToUpdate.title}`);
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
        
        const dataToSave = { 
            ...reportData, 
            status: 'Completed' as const,
            lastModifiedAt: serverTimestamp(),
            lastModifiedBy: userProfile.nameAr
        };
        await updateDoc(doc(db, 'tasks', selectedTaskForReport.id), dataToSave);
        await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Task', `Report submitted for: ${selectedTaskForReport.title}`);
        
        setIsReportModalOpen(false);
    };

    const getStatusChipClass = (status: string) => status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800';
    const getTaskTypeClass = (type: string) => ({
        'Arrange Visit': 'border-blue-500',
        'Visit Report': 'border-purple-500',
        'Monthly Report': 'border-teal-500'
    })[type] || 'border-gray-300';
    
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('tasks', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg border border-card-border flex flex-col h-full overflow-hidden mb-40">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                        <h2 className="text-xl font-semibold text-primary-dark">قائمة المهام</h2>
                        <div className="flex items-center gap-4 flex-wrap">
                            {hasPermission('users', 'read') && (
                                <>
                                    <div className="flex items-center gap-2">
                                        <label className="text-sm font-medium">عرض:</label>
                                        <select value={userFilter} onChange={e => setUserFilter(e.target.value as any)} className="p-2 border rounded-md bg-white">
                                            <option value="my_tasks">مهامي فقط</option>
                                            <option value="all">كل المهام</option>
                                        </select>
                                    </div>
                                    {userFilter === 'all' && (
                                        <div className="flex items-center gap-2">
                                            <label className="text-sm font-medium">الموظف:</label>
                                            <select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)} className="p-2 border rounded-md bg-white">
                                                <option value="all">الكل</option>
                                                {users.map(u => <option key={u.id} value={u.id}>{u.nameAr}</option>)}
                                            </select>
                                        </div>
                                    )}
                                </>
                            )}
                            <div className="flex items-center gap-2">
                                <label className="text-sm font-medium">الحالة:</label>
                                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="p-2 border rounded-md bg-white">
                                    <option value="Pending">قيد الإنتظار</option>
                                    <option value="Completed">مكتملة</option>
                                    <option value="all">الكل</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="overflow-y-auto flex-1 custom-scrollbar">
                    <table className="min-w-full bg-white border-collapse">
                        <thead className="bg-gray-100 sticky top-0 z-10">
                             <tr>
                                <th className="text-right p-3 font-semibold text-sm">المهمة</th>
                                <th className="text-right p-3 font-semibold text-sm">العميل</th>
                                <th className="text-center p-3 font-semibold text-sm">الحالة</th>
                                <th className="text-center p-3 font-semibold text-sm">إجراء</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={4} className="text-center p-8">جاري تحميل المهام...</td></tr>
                            ) : Object.keys(groupedTasks).length === 0 ? (
                                <tr><td colSpan={4} className="text-center p-8 text-gray-500">لا توجد مهام تطابق الفلتر الحالي.</td></tr>
                            ) : (
                                Object.keys(groupedTasks).map(date => (
                                    <React.Fragment key={date}>
                                        <tr className={`sticky top-0 z-10 ${date === todayString ? 'bg-primary-medium text-white' : 'bg-gray-200'}`}>
                                            <td colSpan={4} className="p-2 font-bold">
                                                {date === todayString ? `اليوم - ${new Date(date + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}` : new Date(date + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                            </td>
                                        </tr>
                                        {groupedTasks[date].map(task => (
                                            <tr key={task.id} className={`border-b border-r-4 ${getTaskTypeClass(task.type)} cursor-pointer hover:bg-gray-50`} onClick={() => setSelectedTask(task)}>
                                                <td className="p-3">
                                                    <div className="font-semibold text-primary-dark">{task.title}</div>
                                                    <div className="text-xs text-gray-500">{task.type}</div>
                                                </td>
                                                <td className="p-3">{task.clientName}</td>
                                                <td className="p-3 text-center">
                                                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusChipClass(task.status)}`}>
                                                        {task.status === 'Pending' ? 'قيد الإنتظار' : 'مكتملة'}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-center">
                                                    {task.type === 'Visit Report' ? (
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); handleOpenReportModal(task); }} 
                                                            disabled={!canWrite && task.status === 'Pending'}
                                                            className="text-xs py-1 px-3 rounded-lg transition-colors bg-primary-dark text-white hover:bg-primary-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                                                        >
                                                            {task.status === 'Pending' ? 'إضافة تقرير' : 'عرض التقرير'}
                                                        </button>
                                                    ) : task.status === 'Pending' ? (
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); handleStatusChange(task.id, 'Completed'); }} 
                                                            disabled={!canWrite}
                                                            className="bg-primary-dark text-white text-xs py-1 px-3 rounded-lg hover:bg-primary-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                                                        >
                                                            وضع علامة كمكتمل
                                                        </button>
                                                    ) : null}
                                                </td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {isReportModalOpen && selectedTaskForReport && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-lg" dir="rtl">
                            <h2 className="text-2xl font-bold text-primary-dark mb-2">تقرير الزيارة</h2>
                            <p className="text-gray-600 mb-6">للعميل: {selectedTaskForReport.clientName}</p>
                            <form onSubmit={handleSaveReport}>
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="visitDate" className="block text-sm font-medium text-gray-700 mb-1">تاريخ الزيارة الفعلي</label>
                                        <input
                                            id="visitDate" type="date" value={reportData.visitDate}
                                            onChange={e => setReportData({...reportData, visitDate: e.target.value})}
                                            className="w-full mt-1 p-2 border rounded-lg"
                                            required
                                            readOnly={!canWrite && selectedTaskForReport.status === 'Pending'}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="visitNotes" className="block text-sm font-medium text-gray-700 mb-1">الملاحظات</label>
                                        <textarea
                                            id="visitNotes" rows={4} value={reportData.visitNotes}
                                            onChange={e => setReportData({...reportData, visitNotes: e.target.value})}
                                            placeholder="اكتب ملاحظاتك عن الزيارة هنا..."
                                            className="w-full mt-1 p-2 border rounded-lg"
                                            readOnly={!canWrite && selectedTaskForReport.status === 'Pending'}
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                    <button type="button" onClick={() => setIsReportModalOpen(false)} className="px-6 py-2 border rounded-lg">إلغاء</button>
                                    <button type="submit" className="px-6 py-2 bg-primary-dark text-white rounded-lg disabled:bg-gray-400" disabled={!canWrite && selectedTaskForReport.status === 'Pending'}>
                                        {selectedTaskForReport.status === 'Pending' ? 'حفظ التقرير وإكمَال المهمة' : 'تحديث التقرير'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
            
            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedTask ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedTask && (
                     <div>
                        <button onClick={() => setSelectedTask(null)} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">  {selectedTask.title}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedTask.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedTask.createdAt ? `${selectedTask.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedTask.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedTask.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedTask.lastModifiedAt ? `${selectedTask.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedTask.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
export default TasksContent;