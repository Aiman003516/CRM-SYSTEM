// src/components/AuditOfficesContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, writeBatch, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

interface AuditOffice {
    id: string;
    officeNameAr: string;
    officeNameEn: string;
    auditorName: string;
    licenseNumber: string;
    licenseDate: string;
    commissionRate: number;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

const initialFormData: Omit<AuditOffice, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'> = {
    officeNameAr: '',
    officeNameEn: '',
    auditorName: '',
    licenseNumber: '',
    licenseDate: '',
    commissionRate: 0,
};

const AuditOfficesContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
    const [auditOffices, setAuditOffices] = useState<AuditOffice[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingOffice, setEditingOffice] = useState<AuditOffice | null>(null);
    const [formData, setFormData] = useState(initialFormData);
    const [isLoading, setIsLoading] = useState(false);
    
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('auditOffices', 'write');

    useEffect(() => {
        if (!firmId) return;
        const fetchData = async () => {
            setIsLoading(true);
            const q = query(collection(db, "auditOffices"), where("firmId", "==", firmId));
            const snapshot = await getDocs(q);
            setAuditOffices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditOffice)));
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

    const selectedOffice = useMemo(() => {
        if (selectedIds.length !== 1) return null;
        return auditOffices.find(o => o.id === selectedIds[0]) || null;
    }, [selectedIds, auditOffices]);

    const openAddNewModal = () => {
        setEditingOffice(null);
        setFormData(initialFormData);
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        const officeToEdit = auditOffices.find(o => o.id === selectedIds[0]);
        if (officeToEdit) {
            setEditingOffice(officeToEdit);
            const { id, firmId, createdBy, createdAt, lastModifiedBy, lastModifiedAt, ...editableData } = officeToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDoubleClickEdit = (officeId: string) => {
        if (!canWrite) return;
        const officeToEdit = auditOffices.find(o => o.id === officeId);
        if(officeToEdit){
            setSelectedIds([officeId]);
            openEditModal();
        }
    };

    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected office(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "auditOffices", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Audit Office', `${selectedIds.length} audit office(s)`);
            setAuditOffices(auditOffices.filter(o => !selectedIds.includes(o.id)));
            setSelectedIds([]);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) return;
        setIsLoading(true);

        try {
            if (editingOffice) {
                const dataToSave = { 
                    ...formData, 
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                await updateDoc(doc(db, "auditOffices", editingOffice.id), dataToSave);
                
                const updatedOfficeForState = {
                    ...editingOffice,
                    ...dataToSave,
                    lastModifiedAt: Timestamp.now(),
                    lastModifiedBy: userProfile.nameAr
                };
                setAuditOffices(auditOffices.map(o => o.id === editingOffice.id ? updatedOfficeForState : o));
            } else {
                const dataToSave = { 
                    ...formData, 
                    firmId,
                    createdAt: serverTimestamp(),
                    createdBy: userProfile.nameAr,
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                const docRef = await addDoc(collection(db, "auditOffices"), dataToSave);
                setAuditOffices(prev => [...prev, { id: docRef.id, ...dataToSave, createdAt: Timestamp.now(), lastModifiedAt: Timestamp.now() } as AuditOffice]);
            }
            await logAction(user.uid, userProfile.nameAr, firmId, editingOffice ? 'UPDATE' : 'CREATE', 'Audit Office', formData.officeNameAr);
            setIsFormOpen(false);
        } catch (error) {
            console.error("Error saving audit office:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    // --- UPDATED SELECTION LOGIC ---
    const handleRowClick = (id: string) => {
        setSelectedIds([id]); // Always select just this one
    };

    const handleCheckboxClick = (id: string) => {
        setSelectedIds(prev => 
            prev.includes(id) 
            ? prev.filter(pId => pId !== id) // Unselect if already selected
            : [...prev, id] // Add to selection if not already there
        );
    };
    
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedIds(e.target.checked ? auditOffices.map(o => o.id) : []);
    const isAllSelected = auditOffices.length > 0 && selectedIds.length === auditOffices.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('auditOffices', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">مكاتب المراجعة</h2>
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
                    <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white py-2 px-4 rounded-lg font-bold disabled:bg-gray-400">إضافة مكتب مراجعة</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="p-3 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite}/></th>
                                <th className="p-3 text-right">اسم المكتب</th>
                                <th className="p-3 text-right">اسم المراجع</th>
                                <th className="p-3 text-right">رقم الترخيص</th>
                                <th className="p-3 text-right">نسبة العمولة (%)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {auditOffices.map((office) => (
                                <tr key={office.id} 
                                    className={`border-b cursor-pointer ${selectedIds.includes(office.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleRowClick(office.id)} // UPDATED to use single-select logic
                                    onDoubleClick={() => handleDoubleClickEdit(office.id)}
                                >
                                    <td className="p-3 w-16 text-center" onClick={(e) => {
                                        e.stopPropagation(); // Prevent row click when clicking checkbox
                                        handleCheckboxClick(office.id);
                                    }}>
                                        <input type="checkbox" checked={selectedIds.includes(office.id)} onChange={() => {}} disabled={!canWrite} />
                                    </td>
                                    <td className="p-3">{office.officeNameAr} / {office.officeNameEn}</td>
                                    <td className="p-3">{office.auditorName}</td>
                                    <td className="p-3">{office.licenseNumber}</td>
                                    <td className="p-3">{office.commissionRate}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedOffice ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedOffice && (
                     <div>
                        <button onClick={() => setSelectedIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">   {selectedOffice.officeNameAr}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedOffice.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedOffice.createdAt ? `${selectedOffice.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedOffice.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedOffice.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedOffice.lastModifiedAt ? `${selectedOffice.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedOffice.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className="p-8 rounded-2xl shadow-2xl w-full max-w-2xl border bg-white/95" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingOffice ? 'تعديل مكتب مراجعة' : 'إضافة مكتب مراجعة'}</h2>
                        <form onSubmit={handleFormSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input name="officeNameAr" placeholder="اسم المكتب (عربي)" value={formData.officeNameAr} onChange={handleInputChange} className="p-2 border rounded bg-white/70" required />
                                <input name="officeNameEn" placeholder="اسم المكتب (انجليزي)" value={formData.officeNameEn} onChange={handleInputChange} className="p-2 border rounded bg-white/70" />
                                <input name="auditorName" placeholder="اسم المراجع" value={formData.auditorName} onChange={handleInputChange} className="p-2 border rounded bg-white/70" required />
                                <input name="licenseNumber" placeholder="رقم الترخيص" value={formData.licenseNumber} onChange={handleInputChange} className="p-2 border rounded bg-white/70" />
                                <div>
                                    <label className="text-sm font-medium text-gray-700">تاريخ الترخيص</label>
                                    <input type="date" name="licenseDate" value={formData.licenseDate} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded bg-white/70" />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-700">نسبة العمولة (%)</label>
                                    <input type="number" name="commissionRate" value={formData.commissionRate} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded bg-white/70" />
                                </div>
                            </div>
                            <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="m-1 px-6 py-2 border border-gray-300 rounded-lg bg-gray-50/80 hover:bg-gray-100">إلغاء</button>
                                <button type="submit" className="m-1 px-6 py-2 bg-primary-dark text-white rounded-lg hover:bg-primary-medium" disabled={isLoading}>
                                    {isLoading ? 'جاري الحفظ...' : 'حفظ'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
export default AuditOfficesContent;