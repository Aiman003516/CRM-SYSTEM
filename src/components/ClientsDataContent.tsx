// src/components/ClientsDataContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, writeBatch, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface CrmUser { id: string; nameAr: string; }
interface Office { id: string; nameAr: string; }
interface Client { id: string; clientCode: string; nameAr: string; city: string; officeId: string; assignedEmployeeIds: string[]; services: string[]; }

const ClientsDataContent: React.FC = () => {
    const navigate = useNavigate();
    const { hasPermission, firmId, authLoading } = useAuth();
    const [clients, setClients] = useState<Client[]>([]);
    const [users, setUsers] = useState<CrmUser[]>([]);
    const [offices, setOffices] = useState<Office[]>([]);
    const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);

    const canWrite = hasPermission('clients', 'write');

    useEffect(() => {
        if (!firmId) return;

        const fetchData = async () => {
            // UPDATED: All queries are now filtered by firmId
            const clientsQuery = query(collection(db, "clients"), where("firmId", "==", firmId));
            const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
            const officesQuery = query(collection(db, "offices"), where("firmId", "==", firmId));

            const [clientsSnapshot, usersSnapshot, officesSnapshot] = await Promise.all([
                getDocs(clientsQuery),
                getDocs(usersQuery),
                getDocs(officesQuery)
            ]);
            setClients(clientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client)));
            setUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
            setOffices(officesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office)));
        };
        fetchData().catch(console.error);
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

    const handleEdit = () => {
        if (selectedClientIds.length === 1) {
            navigate(`/dashboard/clients/edit/${selectedClientIds[0]}`);
        }
    };

    const handleDeleteSelected = async () => {
        if (selectedClientIds.length === 0 || !firmId) return;
        if (window.confirm(`Are you sure you want to delete ${selectedClientIds.length} client(s)? This will also delete all associated tasks.`)) {
            try {
                // UPDATED: Also filter tasks by firmId for security
                const tasksQuery = query(collection(db, "tasks"), where("clientId", "in", selectedClientIds), where("firmId", "==", firmId));
                const tasksSnapshot = await getDocs(tasksQuery);

                const batch = writeBatch(db);
                selectedClientIds.forEach(id => {
                    batch.delete(doc(db, "clients", id));
                });
                tasksSnapshot.forEach(taskDoc => {
                    batch.delete(taskDoc.ref);
                });
                await batch.commit();

                setClients(clients.filter(c => !selectedClientIds.includes(c.id)));
                setSelectedClientIds([]);
                setIsOptionsOpen(false);
                alert('Clients and their associated tasks have been deleted.');

            } catch (error) {
                console.error("Error deleting clients and tasks: ", error);
                alert('An error occurred while trying to delete. Please check the console.');
            }
        }
    };

    const handleSelectClient = (id: string) => {
        setSelectedClientIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedClientIds(e.target.checked ? clients.map(c => c.id) : []);
    };
    
    const isAllSelected = clients.length > 0 && selectedClientIds.length === clients.length;

    if (authLoading) {
        return <div className="p-8 text-center">Loading...</div>;
    }
    if (!hasPermission('clients', 'read')) {
        return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;
    }

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">العملاء</h2>
                        {selectedClientIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center font-bold text-primary-dark">خيارات</button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={handleEdit} disabled={selectedClientIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <button onClick={() => navigate('/dashboard/clients/add')} disabled={!canWrite} className="bg-primary-dark text-white py-2 px-4 rounded-lg font-bold disabled:bg-gray-400 disabled:cursor-not-allowed">إضافة عميل</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} /></th>
                                <th className="text-right p-3">اسم العميل</th>
                                <th className="text-right p-3">المدينة</th>
                                <th className="text-right p-3">المكتب المسؤول</th>
                                <th className="text-right p-3">الموظفين المسؤولين</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clients.map((client) => {
                                const assignedOffice = offices.find(o => o.id === client.officeId);
                                return (
                                    <tr key={client.id} className={`border-b ${selectedClientIds.includes(client.id) ? 'bg-primary-light' : ''}`}>
                                        <td className="py-3 px-4 w-16 text-center"><input type="checkbox" checked={selectedClientIds.includes(client.id)} onChange={() => handleSelectClient(client.id)} disabled={!canWrite} /></td>
                                        <td className="p-3">{client.nameAr}</td>
                                        <td className="p-3">{client.city}</td>
                                        <td className="p-3 text-sm">{assignedOffice?.nameAr || 'N/A'}</td>
                                        <td className="p-3 text-sm">{client.assignedEmployeeIds.map(id => users.find(u => u.id === id)?.nameAr).filter(Boolean).join(', ')}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
};

export default ClientsDataContent;