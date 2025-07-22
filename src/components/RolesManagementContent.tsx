// src/components/RolesManagementContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, deleteDoc, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';

export interface Permissions {
    clients: 'write' | 'read' | 'none';
    users: 'write' | 'read' | 'none';
    reps: 'write' | 'read' | 'none';
    offices: 'write' | 'read' | 'none';
    auditOffices: 'write' | 'read' | 'none';
    tasks: 'write' | 'read' | 'none';
    services: 'write' | 'read' | 'none'; // Added services permission
    reports: 'read' | 'none';
    roles: 'write' | 'read' | 'none';
    audit_log: 'read' | 'none';
}

export interface Role {
    id: string;
    name: string;
    permissions: Permissions;
    firmId: string;
}

const initialPermissions: Permissions = {
    clients: 'none', users: 'none', reps: 'none',
    offices: 'none', auditOffices: 'none', tasks: 'none',
    services: 'none', // Added here
    reports: 'none', roles: 'none',
    audit_log: 'none',
};

const permissionOptions: { key: keyof Permissions; label: string; levels: string[] }[] = [
    { key: 'reports', label: 'لوحة تحكم المدير والتقارير', levels: ['read', 'none'] },
    { key: 'clients', label: 'العملاء', levels: ['write', 'read', 'none'] },
    { key: 'services', label: 'الخدمات', levels: ['write', 'read', 'none'] }, // And added here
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
    const { user, userProfile, hasPermission, firmId, authLoading, updateCurrentPermissions } = useAuth();
    const [roles, setRoles] = useState<Role[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [formData, setFormData] = useState<{ name: string; permissions: Permissions }>({
        name: '', permissions: initialPermissions,
    });
    const canWrite = hasPermission('roles', 'write');

    useEffect(() => {
        if (!firmId) return;
        
        const fetchRoles = async () => {
            setIsLoading(true);
            const q = query(collection(db, "roles"), where("firmId", "==", firmId));
            const snapshot = await getDocs(q);
            setRoles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role)));
            setIsLoading(false);
        };
        fetchRoles();
    }, [firmId]);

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

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) return;
        setIsLoading(true);
        
        try {
            const dataToSave = { ...formData, firmId: firmId };
            if (editingRole) {
                const roleRef = doc(db, "roles", editingRole.id);
                await updateDoc(roleRef, dataToSave);
                setRoles(roles.map(r => r.id === editingRole.id ? { ...editingRole, ...dataToSave } : r));
                await logAction(user.uid, userProfile.nameAr, firmId, 'UPDATE', 'Role', dataToSave.name);
            } else {
                const docRef = await addDoc(collection(db, "roles"), dataToSave);
                setRoles([...roles, { id: docRef.id, ...dataToSave } as Role]);
                await logAction(user.uid, userProfile.nameAr, firmId, 'CREATE', 'Role', dataToSave.name);
            }
            
            if(userProfile.roleId === editingRole?.id) {
                updateCurrentPermissions(dataToSave.permissions);
            }
            
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error saving role:", error);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDeleteRole = async (roleId: string) => {
        if (!firmId || !user || !userProfile) return;
        const roleToDelete = roles.find(r => r.id === roleId);
        if (!roleToDelete) return;

        if (window.confirm("هل أنت متأكد من حذف هذا الدور؟ لا يمكن التراجع عن هذا الإجراء.")) {
            await deleteDoc(doc(db, "roles", roleId));
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Role', roleToDelete.name);
            setRoles(roles.filter(r => r.id !== roleId));
        }
    };

    const handlePermissionChange = (key: keyof Permissions, value: string) => {
        setFormData(prev => ({ ...prev, permissions: { ...prev.permissions, [key]: value as any } }));
    };

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('roles', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-primary-dark">إدارة الأدوار والصلاحيات</h2>
                    <button onClick={() => openForm()} disabled={!canWrite} className="bg-primary-dark text-white font-bold py-2 px-4 rounded-lg disabled:bg-gray-400">إضافة دور جديد</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="text-right py-3 px-4 font-semibold text-sm">اسم الدور</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm">أهم الصلاحيات</th>
                                <th className="text-center py-3 px-4 font-semibold text-sm">إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {roles.map(role => (
                                <tr key={role.id} className="border-b">
                                    <td className="py-3 px-4 font-medium">{role.name}</td>
                                    <td className="py-3 px-4 text-sm text-gray-600">
                                        العملاء: {permissionTranslations[role.permissions.clients]}, المستخدمين: {permissionTranslations[role.permissions.users]}
                                    </td>
                                    <td className="py-3 px-4 text-center space-x-2 space-x-reverse">
                                        <button onClick={() => openForm(role)} disabled={!canWrite} className="text-blue-600 hover:underline disabled:text-gray-400">تعديل</button>
                                        <button onClick={() => handleDeleteRole(role.id)} disabled={!canWrite || role.name === 'Super Admin'} className="text-red-600 hover:underline disabled:text-gray-400">حذف</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4">
                    <div className="bg-white/95 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-2xl my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingRole ? 'تعديل دور' : 'إضافة دور جديد'}</h2>
                        <form onSubmit={handleFormSubmit}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">اسم الدور</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                                    className="w-full mt-1 p-2 border rounded-lg"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {permissionOptions.map(option => (
                                    <div key={option.key}>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{option.label}</label>
                                        <select
                                            value={formData.permissions[option.key]}
                                            onChange={e => handlePermissionChange(option.key, e.target.value)}
                                            className="w-full mt-1 p-2 border rounded-lg bg-white"
                                        >
                                            {option.levels.map(level => (
                                                <option key={level} value={level}>{permissionTranslations[level]}</option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="m-1 px-6 py-2 border rounded-lg">إلغاء</button>
                                <button type="submit" className="m-1 px-6 py-2 bg-primary-dark text-white rounded-lg" disabled={isLoading}>{isLoading ? 'جاري الحفظ...' : 'حفظ'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
};
export default RolesManagementContent;