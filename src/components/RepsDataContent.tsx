// src/components/RepsDataContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface Rep {
    id: string;
    nameAr: string;
    nameEn: string;
    phone: string;
    email: string;
    commission: number;
    firmId: string;
}

const RepsDataContent: React.FC = () => {
    const { hasPermission, firmId, authLoading } = useAuth();
    const [reps, setReps] = useState<Rep[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedRepIds, setSelectedRepIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRep, setEditingRep] = useState<Rep | null>(null);
    const [formData, setFormData] = useState({
        nameAr: '', nameEn: '', phone: '', email: '', commission: 0,
    });
    
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const canWrite = hasPermission('reps', 'write');

    useEffect(() => {
        if (!firmId) return;

        const fetchReps = async () => {
            setIsLoading(true);
            try {
                const q = query(collection(db, "reps"), where("firmId", "==", firmId));
                const querySnapshot = await getDocs(q);
                const repsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Rep));
                setReps(repsList);
            } catch (err) { setError("Failed to load delegates data."); console.error(err) }
            finally { setIsLoading(false); }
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

    const openAddNewModal = () => {
        setEditingRep(null);
        setFormData({ nameAr: '', nameEn: '', phone: '', email: '', commission: 0 });
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        if (selectedRepIds.length !== 1) return;
        const repToEdit = reps.find(r => r.id === selectedRepIds[0]);
        if (repToEdit) {
            setEditingRep(repToEdit);
            // Omit firmId and id from form data
            const { id, firmId, ...editableData } = repToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (window.confirm(`Are you sure you want to delete ${selectedRepIds.length} selected delegate(s)?`)) {
            const batch = writeBatch(db);
            selectedRepIds.forEach(id => batch.delete(doc(db, "reps", id)));
            await batch.commit();
            setReps(prev => prev.filter(r => !selectedRepIds.includes(r.id)));
            setSelectedRepIds([]);
            setIsOptionsOpen(false);
        }
    };
    
    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId) return;
        setIsLoading(true);
        setError(null);
        
        try {
            const dataToSave = { ...formData, firmId: firmId };
            if (editingRep) {
                const docRef = doc(db, "reps", editingRep.id);
                await updateDoc(docRef, dataToSave);
                setReps(reps.map(r => r.id === editingRep.id ? { ...editingRep, ...dataToSave } : r));
            } else {
                const docRef = await addDoc(collection(db, "reps"), dataToSave);
                setReps(prev => [...prev, { id: docRef.id, ...dataToSave } as Rep]);
            }
            setIsFormOpen(false);
            setEditingRep(null);
            setSelectedRepIds([]);
        } catch (err) {
            setError("An error occurred. Please try again.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value });
    const handleSelectRep = (id: string) => setSelectedRepIds(p => p.includes(id) ? p.filter(i => i !== id) : [...p, id]);
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedRepIds(e.target.checked ? reps.map(r => r.id) : []);
    const isAllSelected = reps.length > 0 && selectedRepIds.length === reps.length;
    
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('reps', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">قائمة المناديب</h2>
                        {selectedRepIds.length > 0 && (
                             <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 text-primary-dark font-bold py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse">
                                    <span>خيارات</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border border-black">
                                        <button onClick={openEditModal} disabled={selectedRepIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed">حذف</button>
                                    </div>
                                )}
                             </div>
                        )}
                    </div>
                    <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white font-bold py-2 px-4 rounded-lg flex items-center space-x-2 space-x-reverse disabled:bg-gray-400">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                        <span>إضافة مندوب جديد</span>
                    </button>
                </div>
                 <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="py-3 px-4 w-16 text-center">
                                     <input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} className="form-checkbox h-5 w-5 text-primary-dark rounded border-gray-300 focus:ring-primary-medium" />
                                </th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">الاسم</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">البريد الإلكتروني</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">رقم الهاتف</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm text-gray-600 uppercase">نسبة العمولة (%)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reps.map((rep) => (
                                <tr key={rep.id} className={`border-b ${selectedRepIds.includes(rep.id) ? 'bg-primary-light' : ''}`}>
                                    <td className="py-3 px-4 w-16 text-center">
                                        <input type="checkbox" checked={selectedRepIds.includes(rep.id)} onChange={() => handleSelectRep(rep.id)} disabled={!canWrite} className="form-checkbox h-5 w-5 text-primary-dark rounded border-gray-300 focus:ring-primary-medium" />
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

            {isFormOpen && (
                 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4">
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-xl border border-white/20 my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingRep ? 'تعديل مندوب' : 'إضافة مندوب جديد'}</h2>
                        {error && <p className="text-red-500 bg-red-100 p-3 rounded-lg mb-4 text-center">{error}</p>}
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
        </main>
    );
};
export default RepsDataContent;