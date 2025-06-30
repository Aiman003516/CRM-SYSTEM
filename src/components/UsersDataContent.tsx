// src/components/UsersDataContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom'; // IMPORT ADDED
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import type { Role } from './RolesManagementContent';

interface CrmUser {
    id: string;
    nameAr: string;
    nameEn: string;
    startDate: string;
    endDate?: string;
    reasonForLeaving?: string;
    status: 'Active' | 'Inactive';
    roleId: string;
    firmId: string;
}

const UsersDataContent: React.FC = () => {
    const navigate = useNavigate(); // HOOK ADDED
    const { hasPermission, firmId, authLoading } = useAuth();
    const [users, setUsers] = useState<CrmUser[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<CrmUser | null>(null);
    const [formData, setFormData] = useState<Omit<CrmUser, 'id' | 'firmId'>>({
        nameAr: '', nameEn: '', startDate: '', endDate: '', reasonForLeaving: '', status: 'Active', roleId: ''
    });

    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('users', 'write');

    useEffect(() => {
        if (!firmId) return;

        const fetchData = async () => {
            const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
            const rolesQuery = query(collection(db, "roles"), where("firmId", "==", firmId));

            const [usersSnapshot, rolesSnapshot] = await Promise.all([
                getDocs(usersQuery),
                getDocs(rolesQuery),
            ]);
            
            setUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
            setRoles(rolesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role)));
        };
        fetchData();
    }, [firmId]);

    useEffect(() => {
        const handleClickAway = (e: MouseEvent) => {
            if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
                setIsOptionsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickAway);
        return () => document.removeEventListener('mousedown', handleClickAway);
    }, []);

    const openAddNewModal = () => {
        setEditingUser(null);
        setFormData({ nameAr: '', nameEn: '', startDate: '', endDate: '', reasonForLeaving: '', status: 'Active', roleId: '' });
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        if (selectedUserIds.length !== 1) return;
        const userToEdit = users.find(u => u.id === selectedUserIds[0]);
        if (userToEdit) {
            setEditingUser(userToEdit);
            const { id, firmId, ...editableData } = userToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDeleteSelected = async () => {
        if (window.confirm(`Are you sure you want to delete ${selectedUserIds.length} user(s)?`)) {
            const batch = writeBatch(db);
            selectedUserIds.forEach(id => batch.delete(doc(db, "users", id)));
            await batch.commit();
            setUsers(users.filter(u => !selectedUserIds.includes(u.id)));
            setSelectedUserIds([]);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId) return;

        const dataToSave = { ...formData, firmId: firmId };

        if (editingUser) {
            await updateDoc(doc(db, "users", editingUser.id), dataToSave);
            setUsers(users.map(u => u.id === editingUser.id ? { ...dataToSave, id: editingUser.id } : u));
        } else {
            const docRef = await addDoc(collection(db, "users"), dataToSave);
            setUsers(prev => [...prev, { id: docRef.id, ...dataToSave }]);
        }
        setIsFormOpen(false);
        setEditingUser(null);
        setSelectedUserIds([]);
    };

    const handleSelectUser = (id: string) => {
        setSelectedUserIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    };
    
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedUserIds(e.target.checked ? users.map(u => u.id) : []);
    };
    
    const isAllSelected = users.length > 0 && selectedUserIds.length === users.length;
    
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('users', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">المستخدمين</h2>
                        {selectedUserIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold text-primary-dark">
                                    <span>خيارات</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border border-gray-800">
                                        <button onClick={openEditModal} disabled={selectedUserIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    {/* START OF MODIFIED SECTION */}
                    <div className="flex items-center gap-x-2">
                        <button 
                            onClick={() => navigate('/dashboard/users/bulk-add')}
                            disabled={!canWrite} 
                            className="bg-primary-medium text-white py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold disabled:bg-gray-400">
                            <span>إضافة دفعة واحدة</span>
                        </button>
                        <button 
                            onClick={openAddNewModal} 
                            disabled={!canWrite} 
                            className="bg-primary-dark text-white py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse font-bold disabled:bg-gray-400">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                            <span>إضافة مستخدم</span>
                        </button>
                    </div>
                    {/* END OF MODIFIED SECTION */}
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} /></th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">الاسم (عربي/انجليزي)</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">تاريخ البدء</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">حالة المستخدم</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">الدور</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr key={user.id} className={`border-b ${selectedUserIds.includes(user.id) ? 'bg-primary-light' : ''}`}>
                                    <td className="py-3 px-4 w-16 text-center"><input type="checkbox" checked={selectedUserIds.includes(user.id)} onChange={() => handleSelectUser(user.id)} disabled={!canWrite} /></td>
                                    <td className="py-3 px-4">{user.nameAr} / {user.nameEn}</td>
                                    <td className="py-3 px-4">{user.startDate}</td>
                                    <td className="py-3 px-4"><span className={`px-2 py-1 text-xs rounded-full ${user.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{user.status}</span></td>
                                    <td className="py-3 px-4">{roles.find(r => r.id === user.roleId)?.name || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4 ">
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-xl border border-white/20 my-8 max-h-[90vh]" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}</h2>
                        <form onSubmit={handleFormSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">الاسم (عربي)</label><input name="nameAr" value={formData.nameAr} onChange={(e) => setFormData({...formData, nameAr: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">الاسم (انجليزي)</label><input name="nameEn" value={formData.nameEn} onChange={(e) => setFormData({...formData, nameEn: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">تاريخ البدء</label><input type="date" name="startDate" value={formData.startDate} onChange={(e) => setFormData({...formData, startDate: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">تاريخ التوقف</label><input type="date" name="endDate" value={formData.endDate} onChange={(e) => setFormData({...formData, endDate: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" /></div>
                                <div className="md:col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">سبب التوقف</label><input name="reasonForLeaving" value={formData.reasonForLeaving} onChange={(e) => setFormData({...formData, reasonForLeaving: e.target.value})} className="w-full mt-1 p-2 border rounded-lg" /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">حالة المستخدم</label><select name="status" value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value as CrmUser['status']})} className="w-full mt-1 p-2 border rounded-lg bg-white"><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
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
        </main>
    );
};
export default UsersDataContent;