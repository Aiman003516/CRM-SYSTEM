// src/components/AuditOfficesContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface AuditOffice {
    id: string;
    officeNameAr: string;
    officeNameEn: string;
    auditorName: string;
    licenseNumber: string;
    licenseDate: string;
    commissionRate: number;
    firmId: string;
}

const initialFormData: Omit<AuditOffice, 'id' | 'firmId'> = {
    officeNameAr: '',
    officeNameEn: '',
    auditorName: '',
    licenseNumber: '',
    licenseDate: '',
    commissionRate: 0,
};

const AuditOfficesContent: React.FC = () => {
    const { hasPermission, firmId, authLoading } = useAuth();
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

    const openAddNewModal = () => {
        setEditingOffice(null);
        setFormData(initialFormData);
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        const officeToEdit = auditOffices.find(o => o.id === selectedIds[0]);
        if (officeToEdit) {
            setEditingOffice(officeToEdit);
            const { id, firmId, ...editableData } = officeToEdit;
            setFormData(editableData);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleDeleteSelected = async () => {
        if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected office(s)?`)) {
            const batch = writeBatch(db);
            selectedIds.forEach(id => batch.delete(doc(db, "auditOffices", id)));
            await batch.commit();
            setAuditOffices(auditOffices.filter(o => !selectedIds.includes(o.id)));
            setSelectedIds([]);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId) return;
        setIsLoading(true);

        try {
            const dataToSave = { ...formData, firmId: firmId };
            if (editingOffice) {
                await updateDoc(doc(db, "auditOffices", editingOffice.id), dataToSave);
                setAuditOffices(auditOffices.map(o => o.id === editingOffice.id ? { ...editingOffice, ...dataToSave } : o));
            } else {
                const docRef = await addDoc(collection(db, "auditOffices"), dataToSave);
                setAuditOffices(prev => [...prev, { id: docRef.id, ...dataToSave } as AuditOffice]);
            }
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

    const handleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedIds(e.target.checked ? auditOffices.map(o => o.id) : []);
    const isAllSelected = auditOffices.length > 0 && selectedIds.length === auditOffices.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('auditOffices', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">مكاتب المراجعة</h2>
                        {selectedIds.length > 0 && (
                            <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 py-2 px-4 rounded-lg flex items-center font-bold text-primary-dark">خيارات</button>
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
                                <tr key={office.id} className={`border-b ${selectedIds.includes(office.id) ? 'bg-primary-light' : ''}`}>
                                    <td className="p-3 w-16 text-center"><input type="checkbox" checked={selectedIds.includes(office.id)} onChange={() => handleSelect(office.id)} disabled={!canWrite} /></td>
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

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div 
                        className="p-8 rounded-2xl shadow-2xl w-full max-w-2xl border border-white/20" 
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }} 
                        dir="rtl"
                    >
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
        </main>
    );
};
export default AuditOfficesContent;