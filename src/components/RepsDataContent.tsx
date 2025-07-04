// src/components/RepsDataContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

interface Rep {
    id: string;
    nameAr: string;
    nameEn: string;
    phone: string;
    email: string;
    commission: number;
    firmId: string;
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
}

const initialFormData: Omit<Rep, 'id' | 'firmId' | 'createdBy' | 'createdAt' | 'lastModifiedBy' | 'lastModifiedAt'> = {
    nameAr: '',
    nameEn: '',
    phone: '',
    email: '',
    commission: 0,
};

const RepsDataContent: React.FC = () => {
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
    const [reps, setReps] = useState<Rep[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedRepIds, setSelectedRepIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRep, setEditingRep] = useState<Rep | null>(null);
    const [formData, setFormData] = useState(initialFormData);
    
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('reps', 'write');

    useEffect(() => {
        if (!firmId) return;
        const fetchReps = async () => {
            setIsLoading(true);
            const q = query(collection(db, "reps"), where("firmId", "==", firmId));
            const querySnapshot = await getDocs(q);
            setReps(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Rep)));
            setIsLoading(false);
        };
        fetchReps();
    }, [firmId]);

    useEffect(() => {
        const handleClickAway = (event: MouseEvent) => {
            if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
                setIsOptionsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickAway);
        return () => document.removeEventListener('mousedown', handleClickAway);
    }, []);

    const selectedRep = useMemo(() => {
        if (selectedRepIds.length !== 1) return null;
        return reps.find(r => r.id === selectedRepIds[0]) || null;
    }, [selectedRepIds, reps]);

    const openAddNewModal = () => {
        setEditingRep(null);
        setFormData(initialFormData);
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        const repToEdit = reps.find(r => r.id === selectedRepIds[0]);
        if (repToEdit) {
            setEditingRep(repToEdit);
            const { id, firmId, createdBy, createdAt, lastModifiedBy, lastModifiedAt, ...editableData } = repToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDoubleClickEdit = (repId: string) => {
        if (!canWrite) return;
        const repToEdit = reps.find(r => r.id === repId);
        if (repToEdit) {
            setSelectedRepIds([repId]);
            openEditModal();
        }
    };

    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile) return;
        if (window.confirm(`Are you sure you want to delete ${selectedRepIds.length} selected delegate(s)?`)) {
            const batch = writeBatch(db);
            selectedRepIds.forEach(id => batch.delete(doc(db, "reps", id)));
            await batch.commit();
            await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Rep', `${selectedRepIds.length} rep(s)`);
            setReps(prev => prev.filter(r => !selectedRepIds.includes(r.id)));
            setSelectedRepIds([]);
            setIsOptionsOpen(false);
        }
    };
    
    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !userProfile.nameAr) {
            alert("Error: User information is not available. Please refresh and try again.");
            return;
        }
        setIsLoading(true);
        
        try {
            if (editingRep) {
                const dataToSave = { 
                    ...formData,
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                await updateDoc(doc(db, "reps", editingRep.id), dataToSave);
                
                const updatedRepForState = {
                    ...editingRep,
                    ...formData,
                    lastModifiedAt: Timestamp.now(),
                    lastModifiedBy: userProfile.nameAr
                };
                setReps(reps.map(r => r.id === editingRep.id ? updatedRepForState : r));

            } else {
                const dataToSave = { 
                    ...formData, 
                    firmId,
                    createdAt: serverTimestamp(),
                    createdBy: userProfile.nameAr,
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                const docRef = await addDoc(collection(db, "reps"), dataToSave);
                setReps(prev => [...prev, { id: docRef.id, ...dataToSave, createdAt: Timestamp.now(), lastModifiedAt: Timestamp.now() } as Rep]);
            }

            await logAction(user.uid, userProfile.nameAr, firmId, editingRep ? 'UPDATE' : 'CREATE', 'Rep', formData.nameAr);
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value });
    const handleRowClick = (id: string) => {
        setSelectedRepIds([id]);
    };
    
    const handleCheckboxClick = (id: string) => {
        setSelectedRepIds(prev => 
            prev.includes(id) 
            ? prev.filter(pId => pId !== id)
            : [...prev, id]
        );
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedRepIds(e.target.checked ? reps.map(r => r.id) : []);
    const isAllSelected = reps.length > 0 && selectedRepIds.length === reps.length;
    
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('reps', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">قائمة المناديب</h2>
                        {selectedRepIds.length > 0 && (
                             <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 text-primary-dark font-bold py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse">
                                    <span>{`(${selectedRepIds.length}) خيارات`}</span>
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={openEditModal} disabled={selectedRepIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                             </div>
                        )}
                    </div>
                    <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white font-bold py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse disabled:bg-gray-400">
                        <span>إضافة مندوب جديد</span>
                    </button>
                </div>
                 <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 w-16 text-center">
                                     <input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} />
                                </th>
                                <th className="text-right py-3 px-4">الاسم</th>
                                <th className="text-right py-3 px-4">البريد الإلكتروني</th>
                                <th className="text-right py-3 px-4">رقم الهاتف</th>
                                <th className="text-right py-3 px-4">نسبة العمولة (%)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reps.map((rep) => (
                                <tr key={rep.id} 
                                    className={`border-b cursor-pointer ${selectedRepIds.includes(rep.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleRowClick(rep.id)}
                                    onDoubleClick={() => handleDoubleClickEdit(rep.id)}
                                >
                                    <td className="py-3 px-4 w-16 text-center" onClick={(e) => { e.stopPropagation(); handleCheckboxClick(rep.id); }}>
                                        <input type="checkbox" checked={selectedRepIds.includes(rep.id)} readOnly disabled={!canWrite} />
                                    </td>
                                    <td className="py-3 px-4">{rep.nameAr} / {rep.nameEn}</td>
                                    <td className="py-3 px-4">{rep.email}</td>
                                    <td className="py-3 px-4">{rep.phone}</td>
                                    <td className="py-3 px-4">{rep.commission}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedRep ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedRep && (
                     <div>
                        <button onClick={() => setSelectedRepIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2"> {selectedRep.nameAr}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div><span className="font-semibold text-gray-600">المدخل:</span><p className="text-gray-800 mt-1">{selectedRep.createdBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">تاريخ الإدخال:</span><p className="text-gray-800 mt-1">{selectedRep.createdAt ? `${selectedRep.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedRep.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر شخص معدل:</span><p className="text-gray-800 mt-1">{selectedRep.lastModifiedBy || '---'}</p></div>
                            <div><span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span><p className="text-gray-800 mt-1">{selectedRep.lastModifiedAt ? `${selectedRep.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedRep.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}</p></div>
                        </div>
                    </div>
                )}
            </div>

            {isFormOpen && (
                 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4">
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-xl border border-white/20 my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingRep ? 'تعديل مندوب' : 'إضافة مندوب جديد'}</h2>
                        <form onSubmit={handleFormSubmit}>
                            <div className="space-y-4">
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">اسم المندوب (عربي)</label><input type="text" name="nameAr" value={formData.nameAr} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">اسم المندوب (انجليزي)</label><input type="text" name="nameEn" value={formData.nameEn} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">رقم الهاتف</label><input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label><input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded-lg" required /></div>
                                <div><label className="block text-sm font-medium text-gray-700 mb-1">نسبة العمولة (%)</label><input type="number" name="commission" value={formData.commission} onChange={handleInputChange} className="w-full mt-1 p-2 border rounded-lg" required /></div>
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
export default RepsDataContent;