// src/components/UsersDataContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';
import type { Role } from './RolesManagementContent';

interface CrmUser {
    id: string;
    nameAr: string;
    nameEn: string;
    startDate?: string;
    endDate?: string;
    reasonForLeaving?: string;
    status: 'Active' | 'Inactive' | 'Pending';
    roleId: string;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

const getStatusChipClass = (status: CrmUser['status']) => {
    switch (status) {
        case 'Active': return 'bg-green-100 text-green-800';
        case 'Inactive': return 'bg-red-100 text-red-800';
        case 'Pending': return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const translateStatus = (status: CrmUser['status']) => {
    switch (status) {
        case 'Active': return 'فعال';
        case 'Inactive': return 'غير فعال';
        case 'Pending': return 'قيد التفعيل';
        default: return status;
    }
};

const UsersDataContent: React.FC = () => {
    const navigate = useNavigate();
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
    const [users, setUsers] = useState<CrmUser[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<CrmUser | null>(null);
    const [formData, setFormData] = useState<Omit<CrmUser, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'>>({
        nameAr: '', nameEn: '', startDate: '', endDate: '', reasonForLeaving: '', 
        status: 'Pending', roleId: ''
    });

    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('users', 'write');

    useEffect(() => {
        if (!firmId) return;
        const fetchData = async () => {
            const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
            const rolesQuery = query(collection(db, "roles"), where("firmId", "==", firmId));
            const [usersSnapshot, rolesSnapshot] = await Promise.all([getDocs(usersQuery), getDocs(rolesQuery)]);
            setUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
            setRoles(rolesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role)));
        };
        fetchData();
    }, [firmId]);

    useEffect(() => {
        const handleClickAway = (e: MouseEvent) => {
            if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) setIsOptionsOpen(false);
        };
        document.addEventListener('mousedown', handleClickAway);
        return () => document.removeEventListener('mousedown', handleClickAway);
    }, []);

    const selectedUser = useMemo(() => {
        if (selectedUserIds.length !== 1) return null;
        return users.find(u => u.id === selectedUserIds[0]) || null;
    }, [selectedUserIds, users]);
    
    const openAddNewModal = () => {
        setEditingUser(null);
        setFormData({ nameAr: '', nameEn: '', startDate: new Date().toISOString().split('T')[0], endDate: '', reasonForLeaving: '', status: 'Pending', roleId: '' });
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        if (selectedUserIds.length !== 1) return;
        const userToEdit = users.find(u => u.id === selectedUserIds[0]);
        if (userToEdit) {
            setEditingUser(userToEdit);
            const { id, firmId, createdBy, createdAt, lastModifiedBy, lastModifiedAt, ...editableData } = userToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDoubleClickEdit = (userId: string) => {
        if (!canWrite) return;
        const userToEdit = users.find(u => u.id === userId);
        if(userToEdit){
            setSelectedUserIds([userId]);
            openEditModal();
        }
    };

    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile) return;
        if (window.confirm(`Are you sure you want to delete ${selectedUserIds.length} user(s)? This action cannot be undone.`)) {
            const batch = writeBatch(db);
            selectedUserIds.forEach(id => batch.delete(doc(db, "users", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'User', `${selectedUserIds.length} user(s)`);
            setUsers(users.filter(u => !selectedUserIds.includes(u.id)));
            setSelectedUserIds([]);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) {
            alert("Error: User information is not available. Please refresh and try again.");
            return;
        }
        
        try {
            if (editingUser) {
                const dataToSave = { 
                    ...formData, 
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                await updateDoc(doc(db, "users", editingUser.id), dataToSave);
                
                const updatedUserForState = {
                    ...editingUser,
                    ...formData,
                    lastModifiedAt: Timestamp.now(),
                    lastModifiedBy: userProfile.nameAr
                };
                setUsers(users.map(u => u.id === editingUser.id ? updatedUserForState : u));
                 await logAction( user.uid, userProfile.nameAr, firmId, 'UPDATE', 'User', formData.nameAr );
            } else {
                 alert("Single user creation must be done via the 'Bulk Add' page to create a login account.");
                 return;
            }
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        }
    };

    const handleRowClick = (id: string) => {
        setSelectedUserIds([id]);
    };
    
    const handleCheckboxClick = (id: string) => {
        setSelectedUserIds(prev => 
            prev.includes(id) 
            ? prev.filter(pId => pId !== id)
            : [...prev, id]
        );
    };
    
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedUserIds(e.target.checked ? users.map(c => c.id) : []);
    const isAllSelected = users.length > 0 && selectedUserIds.length === users.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('users', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">المستخدمين</h2>
                        {selectedUserIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold text-primary-dark">
                                    <span>{`(${selectedUserIds.length}) خيارات`}</span>
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={openEditModal} disabled={selectedUserIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                     {/* --- THIS IS THE UPDATED PART --- */}
                    <div className="flex items-center gap-x-2">
                        <button onClick={() => navigate('/dashboard/users/bulk-add')} disabled={!canWrite} className="bg-primary-medium text-white py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold disabled:bg-gray-400">
                            <span>إضافة دفعة واحدة</span>
                        </button>
                         <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold disabled:bg-gray-400">
                            <span>إضافة مستخدم</span>
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} /></th>
                                <th className="text-right py-3 px-4">الاسم</th>
                                <th className="text-right py-3 px-4">تاريخ البدء</th>
                                <th className="text-right py-3 px-4">حالة المستخدم</th>
                                <th className="text-right py-3 px-4">الدور</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((crmUser) => (
                                <tr key={crmUser.id} 
                                    className={`border-b cursor-pointer ${selectedUserIds.includes(crmUser.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleRowClick(crmUser.id)}
                                    onDoubleClick={() => handleDoubleClickEdit(crmUser.id)}
                                >
                                    <td className="py-3 px-4 w-16 text-center" onClick={(e) => { e.stopPropagation(); handleCheckboxClick(crmUser.id); }}>
                                        <input type="checkbox" checked={selectedUserIds.includes(crmUser.id)} readOnly disabled={!canWrite} />
                                    </td>
                                    <td className="py-3 px-4">{crmUser.nameAr} / {crmUser.nameEn}</td>
                                    <td className="py-3 px-4">{crmUser.startDate?.split('T')[0] || 'N/A'}</td>
                                    <td className="py-3 px-4">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusChipClass(crmUser.status)}`}>
                                            {translateStatus(crmUser.status)}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4">{roles.find(r => r.id === crmUser.roleId)?.name || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedUser ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedUser && (
                     <div>
                        <button onClick={() => setSelectedUserIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">  {selectedUser.nameAr}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedUser.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedUser.createdAt ? `${selectedUser.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedUser.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedUser.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedUser.lastModifiedAt ? `${selectedUser.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedUser.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4 ">
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-xl border border-white/20 my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}</h2>
                        <form onSubmit={handleFormSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">الاسم (عربي)</label><input name="nameAr" value={formData.nameAr} onChange={(e) => setFormData({...formData, nameAr: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">الاسم (انجليزي)</label><input name="nameEn" value={formData.nameEn} onChange={(e) => setFormData({...formData, nameEn: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">تاريخ البدء</label><input type="date" name="startDate" value={formData.startDate} onChange={(e) => setFormData({...formData, startDate: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">تاريخ التوقف</label><input type="date" name="endDate" value={formData.endDate} onChange={(e) => setFormData({...formData, endDate: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" /></div>
                                <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">سبب التوقف</label><input name="reasonForLeaving" value={formData.reasonForLeaving} onChange={(e) => setFormData({...formData, reasonForLeaving: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" /></div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">حالة المستخدم</label>
                                    <select name="status" value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value as CrmUser['status']})} className="w-full mt-1 p-2 border rounded-lg bg-white">
                                        <option value="Pending">قيد التفعيل</option>
                                        <option value="Active">فعال</option>
                                        <option value="Inactive">غير فعال</option>
                                    </select>
                                </div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">الدور</label>
                                    <select name="roleId" value={formData.roleId} onChange={(e) => setFormData({...formData, roleId: e.target.value})} className="w-full mt-1 p-2 border rounded-lg bg-white" required>
                                        <option value="">اختر دور...</option>
                                        {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                                    </select>
                                </div>
                            </div>
                             <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-6 m-1 py-2 border rounded-lg">إلغاء</button>
                                <button type="submit" className="px-6 m-1 py-2 bg-primary-dark text-white rounded-lg">حفظ</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
export default UsersDataContent;