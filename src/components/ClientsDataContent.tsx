// src/components/ClientsDataContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, writeBatch, query, where, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

interface CrmUser { id: string; nameAr: string; }
interface Office { id: string; nameAr: string; }
interface Service { code: string; name: string; }

interface Client { 
    id: string; 
    clientCode: string; 
    nameAr: string; 
    city: string; 
    officeId: string; 
    assignedEmployeeIds: string[]; 
    services: Service[]; 
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

const ClientsDataContent: React.FC = () => {
    const navigate = useNavigate();
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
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

    const selectedClient = useMemo(() => {
        if (selectedClientIds.length !== 1) return null;
        return clients.find(c => c.id === selectedClientIds[0]) || null;
    }, [selectedClientIds, clients]);


    const handleEdit = () => {
        if (selectedClientIds.length === 1) {
            navigate(`/dashboard/clients/edit/${selectedClientIds[0]}`);
        }
    };

    const handleAddService = () => {
        if (selectedClientIds.length === 1) {
            navigate(`/dashboard/clients/${selectedClientIds[0]}/add-service`);
        }
    };

    const handleDoubleClickEdit = (clientId: string) => {
        if (!canWrite) return;
        navigate(`/dashboard/clients/edit/${clientId}`);
    };

    const handleDeleteSelected = async () => {
        if (selectedClientIds.length === 0 || !firmId || !user || !userProfile) return;
        if (window.confirm(`Are you sure you want to delete ${selectedClientIds.length} client(s)? This will also delete all associated tasks.`)) {
            try {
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

                await logAction(
                    user.uid,
                    userProfile.nameAr,
                    firmId,
                    'DELETE',
                    'Client',
                    `${selectedClientIds.length} client(s)`
                );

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

    const handleRowClick = (id: string) => {
        setSelectedClientIds([id]);
    };

    const handleCheckboxClick = (id: string) => {
        setSelectedClientIds(prev => 
            prev.includes(id) 
            ? prev.filter(pId => pId !== id)
            : [...prev, id]
        );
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
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">العملاء</h2>
                        {selectedClientIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center font-bold text-primary-dark">
                                    {`(${selectedClientIds.length}) خيارات`}
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={handleAddService} disabled={selectedClientIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">إضافة خدمة</button>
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
                                <th className="text-right p-3">الخدمات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clients.map((client) => {
                                const assignedOffice = offices.find(o => o.id === client.officeId);
                                return (
                                    <tr 
                                        key={client.id} 
                                        className={`border-b cursor-pointer ${selectedClientIds.includes(client.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                        onClick={() => handleRowClick(client.id)}
                                        onDoubleClick={() => handleDoubleClickEdit(client.id)}
                                    >
                                        <td className="py-3 px-4 w-16 text-center" onClick={(e) => { e.stopPropagation(); handleCheckboxClick(client.id); }}>
                                            <input type="checkbox" checked={selectedClientIds.includes(client.id)} readOnly disabled={!canWrite} />
                                        </td>
                                        <td className="p-3">{client.nameAr}</td>
                                        <td className="p-3">{client.city}</td>
                                        <td className="p-3 text-sm">{assignedOffice?.nameAr || 'N/A'}</td>
                                        {/* --- THIS IS THE FIX --- */}
                                        <td className="p-3 text-sm">
                                            {(client.services || []).map(s => `${s.name} (${s.code})`).join(', ')}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedClient ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedClient && (
                     <div>
                        <button onClick={() => setSelectedClientIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">سجل بيانات العميل: {selectedClient.nameAr}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedClient.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedClient.createdAt ? `${selectedClient.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedClient.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedClient.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedClient.lastModifiedAt ? `${selectedClient.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedClient.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClientsDataContent;