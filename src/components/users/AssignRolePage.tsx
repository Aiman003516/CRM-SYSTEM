// src/components/AssignRolePage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import type { Role } from '../../types'; // <-- CORRECTED IMPORT

interface CrmUser {
    id: string;
    nameAr: string;
    roleId: string;
}

const AssignRolePage: React.FC = () => {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const { user, userProfile, firmId, hasPermission, authLoading } = useAuth();

    const [selectedUser, setSelectedUser] = useState<CrmUser | null>(null);
    const [roles, setRoles] = useState<Role[]>([]);
    const [newRoleId, setNewRoleId] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!firmId || !userId) return;

        const fetchData = async () => {
            setIsLoading(true);
            setError('');
            try {
                // Fetch the specific user to be edited
                const userDocRef = doc(db, 'users', userId);
                const userDocSnap = await getDoc(userDocRef);

                if (!userDocSnap.exists() || userDocSnap.data().firmId !== firmId) {
                    setError('User not found or you do not have permission to edit this user.');
                    setIsLoading(false);
                    return;
                }
                const userData = { id: userDocSnap.id, ...userDocSnap.data() } as CrmUser;
                setSelectedUser(userData);
                setNewRoleId(userData.roleId);

                // Fetch all available roles for the firm, excluding "Super Admin"
                const rolesQuery = query(
                    collection(db, 'roles'), 
                    where("firmId", "==", firmId),
                    where("name", "!=", "Super Admin")
                );
                const rolesSnapshot = await getDocs(rolesQuery);
                setRoles(rolesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Role)));

            } catch (err) {
                setError('Failed to load data.');
                console.error(err);
            }
            setIsLoading(false);
        };

        fetchData();
    }, [firmId, userId]);

    const handleRoleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId || !newRoleId || !firmId || !user || !userProfile || !selectedUser) return;
        
        setIsLoading(true);
        try {
            const userDocRef = doc(db, 'users', userId);
            await updateDoc(userDocRef, { roleId: newRoleId });

            const roleName = roles.find(r => r.id === newRoleId)?.name || 'Unknown Role';
            await logAction(
                user.uid, 
                userProfile.nameAr, 
                firmId, 
                'UPDATE', 
                'User', 
                `Changed role for ${selectedUser.nameAr} to ${roleName}`
            );

            alert('Role updated successfully!');
            navigate('/dashboard/users');

        } catch (err) {
            setError('Failed to update role.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading || isLoading) {
        return <div className="p-8 text-center">Loading...</div>;
    }
    
    if (!hasPermission('users', 'write')) {
        return <div className="p-8 text-center text-red-500">You do not have permission to perform this action.</div>;
    }

    if (error) {
        return <div className="p-8 text-center text-red-500">{error}</div>;
    }

    return (
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-2xl mx-auto" dir="rtl">
            <h2 className="text-2xl font-bold text-primary-dark mb-2">تعديل دور المستخدم</h2>
            <p className="text-lg text-gray-600 mb-6">
                المستخدم: <span className="font-semibold">{selectedUser?.nameAr}</span>
            </p>
            <form onSubmit={handleRoleUpdate}>
                <div className="mb-4">
                    <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                        اختر الدور الجديد
                    </label>
                    <select
                        id="role"
                        value={newRoleId}
                        onChange={(e) => setNewRoleId(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-md bg-white focus:ring-primary-medium focus:border-primary-medium"
                    >
                        {roles.map(role => (
                            <option key={role.id} value={role.id}>
                                {role.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex items-center justify-end space-x-4 space-x-reverse pt-4">
                    <button 
                        type="button" 
                        onClick={() => navigate('/dashboard/users')}
                        className="py-2 px-6 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        إلغاء
                    </button>
                    <button 
                        type="submit"
                        className="py-2 px-6 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-dark hover:bg-primary-medium"
                        disabled={isLoading}
                    >
                        {isLoading ? 'جاري الحفظ...' : 'حفظ الدور'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AssignRolePage;