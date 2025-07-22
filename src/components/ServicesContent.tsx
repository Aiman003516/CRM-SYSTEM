// src/components/ServicesContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, writeBatch, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

interface Service {
    id: string;
    serviceCode: string;
    serviceName: string;
    price: number;
    startDate: string;
    endDate: string;
    terminationReason: string;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

const initialFormData: Omit<Service, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'> = {
    serviceCode: '',
    serviceName: '',
    price: 0,
    startDate: '',
    endDate: '',
    terminationReason: '',
};

const ServicesContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
    const [services, setServices] = useState<Service[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [formData, setFormData] = useState(initialFormData);
    const [isLoading, setIsLoading] = useState(false);
    
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('services', 'write');

    useEffect(() => {
        if (!firmId) return;
        const fetchData = async () => {
            setIsLoading(true);
            const q = query(collection(db, "services"), where("firmId", "==", firmId));
            const snapshot = await getDocs(q);
            setServices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));
            setIsLoading(false);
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

    const selectedService = useMemo(() => {
        if (selectedIds.length !== 1) return null;
        return services.find(s => s.id === selectedIds[0]) || null;
    }, [selectedIds, services]);

    const openAddNewModal = () => {
        setEditingService(null);
        setFormData({
            ...initialFormData,
            serviceCode: `SER-${Date.now().toString().slice(-6)}`,
        });
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        const serviceToEdit = services.find(s => s.id === selectedIds[0]);
        if (serviceToEdit) {
            setEditingService(serviceToEdit);
            const { id, firmId, createdBy, createdAt, lastModifiedBy, lastModifiedAt, ...editableData } = serviceToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDoubleClickEdit = (serviceId: string) => {
        if (!canWrite) return;
        const serviceToEdit = services.find(s => s.id === serviceId);
        if(serviceToEdit){
            setSelectedIds([serviceId]);
            openEditModal();
        }
    };

    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected service(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "services", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Service', `${selectedIds.length} service(s)`);
            setServices(services.filter(s => !selectedIds.includes(s.id)));
            setSelectedIds([]);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) return;
        setIsLoading(true);

        try {
            if (editingService) {
                const dataToSave = { 
                    ...formData, 
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                await updateDoc(doc(db, "services", editingService.id), dataToSave);
                const updatedServiceForState = {
                    ...editingService,
                    ...dataToSave,
                    lastModifiedAt: Timestamp.now(),
                };
                setServices(services.map(s => s.id === editingService.id ? updatedServiceForState : s));
            } else {
                const dataToSave = { 
                    ...formData, 
                    firmId,
                    createdAt: serverTimestamp(),
                    createdBy: userProfile.nameAr,
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                const docRef = await addDoc(collection(db, "services"), dataToSave);
                setServices(prev => [...prev, { id: docRef.id, ...dataToSave, createdAt: Timestamp.now(), lastModifiedAt: Timestamp.now() } as Service]);
            }
            await logAction(user.uid, userProfile.nameAr, firmId, editingService ? 'UPDATE' : 'CREATE', 'Service', formData.serviceName);
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error saving service:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    const handleRowClick = (id: string) => setSelectedIds([id]);
    const handleCheckboxClick = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedIds(e.target.checked ? services.map(s => s.id) : []);
    const isAllSelected = services.length > 0 && selectedIds.length === services.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('services', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">الخدمات</h2>
                        {selectedIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center font-bold text-primary-dark">
                                    {`(${selectedIds.length}) خيارات`}
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={openEditModal} disabled={selectedIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white py-2 px-4 rounded-lg font-bold disabled:bg-gray-400">إضافة خدمة جديدة</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="p-3 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite}/></th>
                                <th className="p-3 text-right">كود الخدمة</th>
                                <th className="p-3 text-right">اسم الخدمة</th>
                                <th className="p-3 text-right">السعر</th>
                                <th className="p-3 text-right">تاريخ البدء</th>
                            </tr>
                        </thead>
                        <tbody>
                            {services.map((service) => (
                                <tr key={service.id} 
                                    className={`border-b cursor-pointer ${selectedIds.includes(service.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleRowClick(service.id)}
                                    onDoubleClick={() => handleDoubleClickEdit(service.id)}
                                >
                                    <td className="p-3 w-16 text-center" onClick={(e) => { e.stopPropagation(); handleCheckboxClick(service.id); }}>
                                        <input type="checkbox" checked={selectedIds.includes(service.id)} readOnly disabled={!canWrite} />
                                    </td>
                                    <td className="p-3 font-mono">{service.serviceCode}</td>
                                    <td className="p-3">{service.serviceName}</td>
                                    <td className="p-3">{service.price.toLocaleString()}</td>
                                    <td className="p-3">{service.startDate}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedService ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedService && (
                     <div>
                        <button onClick={() => setSelectedIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">سجل بيانات الخدمة: {selectedService.serviceName}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedService.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedService.createdAt ? `${selectedService.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedService.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedService.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedService.lastModifiedAt ? `${selectedService.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedService.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="p-8 rounded-2xl shadow-2xl w-full max-w-2xl border bg-white/95" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingService ? 'تعديل خدمة' : 'إضافة خدمة جديدة'}</h2>
                        <form onSubmit={handleFormSubmit} className="space-y-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div><label className="block text-sm font-medium text-gray-700">كود الخدمة</label><input value={formData.serviceCode} readOnly className="mt-1 w-full p-2 border rounded-md bg-gray-100" /></div>
                                <div><label htmlFor="serviceName" className="block text-sm font-medium text-gray-700">اسم الخدمة</label><input id="serviceName" name="serviceName" value={formData.serviceName} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required /></div>
                                <div><label htmlFor="price" className="block text-sm font-medium text-gray-700">سعر الخدمة</label><input id="price" name="price" type="number" value={formData.price} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required /></div>
                                <div></div>
                                <div><label htmlFor="startDate" className="block text-sm font-medium text-gray-700">تاريخ بداية الخدمة</label><input id="startDate" name="startDate" type="date" value={formData.startDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required /></div>
                                <div><label htmlFor="endDate" className="block text-sm font-medium text-gray-700">تاريخ انتهاء الخدمة</label><input id="endDate" name="endDate" type="date" value={formData.endDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" /></div>
                                <div className="md:col-span-2"><label htmlFor="terminationReason" className="block text-sm font-medium text-gray-700">سبب الإنهاء</label><textarea id="terminationReason" name="terminationReason" value={formData.terminationReason} onChange={handleInputChange} rows={3} className="mt-1 w-full p-2 border rounded-md" /></div>
                            </div>
                            <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="m-1 px-6 py-2 border rounded-lg">إلغاء</button>
                                <button type="submit" className="m-1 px-6 py-2 bg-primary-dark text-white rounded-lg" disabled={isLoading}>{isLoading ? 'جاري الحفظ...' : 'حفظ'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
export default ServicesContent;