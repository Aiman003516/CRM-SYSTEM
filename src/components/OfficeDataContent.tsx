// src/components/OfficeDataContent.tsx
import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface Office {
    id: string;
    nameAr: string;
    nameEn: string;
    addressAr: string;
    addressEn: string;
    email: string;
    contactNumbers: string[];
    logoUrl?: string;
    logoPath?: string;
    firmId: string;
}

interface OfficeFormData {
    nameAr: string;
    nameEn: string;
    addressAr: string;
    addressEn: string;
    email: string;
    contactNumbers: string[];
    logoUrl: string;
    logoPath: string;
}

const OfficeDataContent: React.FC = () => {
    const { hasPermission, firmId, authLoading } = useAuth();
    const [offices, setOffices] = useState<Office[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedOfficeIds, setSelectedOfficeIds] = useState<string[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingOffice, setEditingOffice] = useState<Office | null>(null);
    const [formData, setFormData] = useState<OfficeFormData>({
        nameAr: '', nameEn: '', addressAr: '', addressEn: '', email: '', contactNumbers: [''], logoUrl: '', logoPath: ''
    });
    
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const optionsRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canWrite = hasPermission('offices', 'write');

    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const [localFilePreview, setLocalFilePreview] = useState<string | null>(null);

    useEffect(() => {
        if (!firmId) return;
        const fetchOffices = async () => {
            setIsLoading(true);
            const q = query(collection(db, "offices"), where("firmId", "==", firmId));
            const querySnapshot = await getDocs(q);
            setOffices(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office)));
            setIsLoading(false);
        };
        fetchOffices();
    }, [firmId]);

    useEffect(() => {
        const handleClickAway = (event: MouseEvent) => {
            if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) setIsOptionsOpen(false);
        };
        document.addEventListener('mousedown', handleClickAway);
        return () => document.removeEventListener('mousedown', handleClickAway);
    }, []);

    const openAddNewModal = () => {
        setEditingOffice(null);
        setFormData({ nameAr: '', nameEn: '', addressAr: '', addressEn: '', email: '', contactNumbers: [''], logoUrl: '', logoPath: '' });
        setLocalFilePreview(null);
        setUploadProgress(null);
        setIsFormOpen(true);
    };

    const openEditModal = () => {
        const officeToEdit = offices.find(o => o.id === selectedOfficeIds[0]);
        if (officeToEdit) {
            setEditingOffice(officeToEdit);
            setFormData({
                nameAr: officeToEdit.nameAr,
                nameEn: officeToEdit.nameEn,
                addressAr: officeToEdit.addressAr,
                addressEn: officeToEdit.addressEn,
                email: officeToEdit.email,
                contactNumbers: officeToEdit.contactNumbers,
                logoUrl: officeToEdit.logoUrl || '',
                logoPath: officeToEdit.logoPath || '',
            });
            setLocalFilePreview(null);
            setUploadProgress(null);
            setIsFormOpen(true);
            setIsOptionsOpen(false);
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !firmId) return;

        setLocalFilePreview(URL.createObjectURL(file));
        setUploadProgress(0);

        if (editingOffice?.logoPath) {
            try {
                await deleteObject(ref(storage, editingOffice.logoPath));
            } catch (err) {
                console.error("Could not delete old logo:", err);
            }
        }

        const logoPath = `office_logos/${firmId}/${Date.now()}_${file.name}`;
        const uploadRef = ref(storage, logoPath);
        const uploadTask = uploadBytesResumable(uploadRef, file);

        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setUploadProgress(progress);
            },
            (error) => {
                console.error("Upload failed:", error);
                setUploadProgress(null);
                setLocalFilePreview(null); 
            },
            () => {
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    setFormData(prev => ({ ...prev, logoUrl: downloadURL, logoPath: logoPath }));
                    setUploadProgress(null);
                });
            }
        );
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId) return;

        setIsLoading(true);
        
        try {
            const officeData = { ...formData, firmId };
            
            if (editingOffice) {
                const officeRef = doc(db, "offices", editingOffice.id);
                await updateDoc(officeRef, officeData);
                setOffices(offices.map(o => o.id === editingOffice.id ? { id: editingOffice.id, ...officeData } : o));
            } else {
                const docRef = await addDoc(collection(db, "offices"), officeData);
                setOffices(prev => [...prev, { id: docRef.id, ...officeData } as Office]);
            }
            
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (window.confirm(`Are you sure you want to delete ${selectedOfficeIds.length} selected office(s)?`)) {
            setIsLoading(true);
            const batch = writeBatch(db);
            const deletePromises: Promise<void>[] = [];

            selectedOfficeIds.forEach(id => {
                const officeToDelete = offices.find(o => o.id === id);
                if (officeToDelete) {
                    batch.delete(doc(db, "offices", id));
                    if (officeToDelete.logoPath) {
                        deletePromises.push(deleteObject(ref(storage, officeToDelete.logoPath)));
                    }
                }
            });

            try {
                await Promise.all(deletePromises);
                await batch.commit();
                setOffices(prev => prev.filter(o => !selectedOfficeIds.includes(o.id)));
                setSelectedOfficeIds([]);
                setIsOptionsOpen(false);
            } catch (err) {
                console.error("Error deleting selected offices: ", err);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, [e.target.name]: e.target.value});
    const handleContactChange = (i: number, val: string) => {
        const newNums = [...formData.contactNumbers];
        newNums[i] = val;
        setFormData({...formData, contactNumbers: newNums});
    };
    const addContactField = () => setFormData({...formData, contactNumbers: [...formData.contactNumbers, '']});
    const removeContactField = (i: number) => {
        if (formData.contactNumbers.length > 1) {
            setFormData({...formData, contactNumbers: formData.contactNumbers.filter((_, idx) => idx !== i)});
        }
    };
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedOfficeIds(e.target.checked ? offices.map(o => o.id) : []);
    const handleSelectOffice = (id: string) => setSelectedOfficeIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    const isAllSelected = offices.length > 0 && selectedOfficeIds.length === offices.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('offices', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <main className="flex-1">
            {/* --- RESTORED MAIN PAGE CONTENT --- */}
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">بيانات المكاتب</h2>
                        {selectedOfficeIds.length > 0 && (
                             <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 text-primary-dark font-bold py-2 px-4 rounded-lg flex items-center">
                                    خيارات
                                </button>
                                {isOptionsOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border">
                                        <button onClick={openEditModal} disabled={selectedOfficeIds.length !== 1 || !canWrite} className="w-full text-right block px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50">تعديل</button>
                                        <button onClick={handleDeleteSelected} disabled={!canWrite} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 disabled:opacity-50">حذف</button>
                                    </div>
                                )}
                             </div>
                        )}
                    </div>
                    <button onClick={openAddNewModal} disabled={!canWrite} className="bg-primary-dark text-white py-2 px-4 rounded-lg font-bold disabled:bg-gray-400">إضافة مكتب جديد</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="p-3 w-16 text-center"><input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} disabled={!canWrite} /></th>
                                <th className="p-3 text-right">الشعار</th>
                                <th className="p-3 text-right">الاسم</th>
                                <th className="p-3 text-right">البريد الإلكتروني</th>
                                <th className="p-3 text-right">أرقام التواصل</th>
                            </tr>
                        </thead>
                        <tbody>
                            {offices.map((office) => (
                                <tr key={office.id} className={`border-b ${selectedOfficeIds.includes(office.id) ? 'bg-primary-light' : ''}`}>
                                    <td className="p-3 w-16 text-center"><input type="checkbox" checked={selectedOfficeIds.includes(office.id)} onChange={() => handleSelectOffice(office.id)} disabled={!canWrite} /></td>
                                    <td className="p-3">{office.logoUrl ? <img src={office.logoUrl} alt="logo" className="h-10 w-20 object-contain"/> : <div className="h-10 w-20 bg-gray-200 rounded"/>}</td>
                                    <td className="p-3">{office.nameAr} / {office.nameEn}</td>
                                    <td className="p-3">{office.email}</td>
                                    <td className="p-3">{office.contactNumbers.join(', ')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {/* --- END OF RESTORED CONTENT --- */}

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-start z-50 p-4">
                    <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-xl border border-white/20 my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
                        <h2 className="text-2xl font-bold text-primary-dark mb-6">{editingOffice ? 'تعديل مكتب' : 'إضافة مكتب جديد'}</h2>
                        <form onSubmit={handleFormSubmit} className="space-y-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <input name="nameAr" placeholder="اسم المكتب (عربي)" value={formData.nameAr} onChange={handleInputChange} className="p-2 border rounded bg-white/70" required />
                                <input name="nameEn" placeholder="اسم المكتب (انجليزي)" value={formData.nameEn} onChange={handleInputChange} className="p-2 border rounded bg-white/70" />
                                <input name="addressAr" placeholder="العنوان (عربي)" value={formData.addressAr} onChange={handleInputChange} className="md:col-span-2 p-2 border rounded bg-white/70" />
                                <input name="addressEn" placeholder="العنوان (انجليزي)" value={formData.addressEn} onChange={handleInputChange} className="md:col-span-2 p-2 border rounded bg-white/70" />
                                <input type="email" name="email" placeholder="البريد الإلكتروني" value={formData.email} onChange={handleInputChange} className="md:col-span-2 p-2 border rounded bg-white/70" required />
                                <div className="md:col-span-2">
                                     <label className="text-sm font-medium text-gray-700">أرقام التواصل</label>
                                     {formData.contactNumbers.map((num, i) => (
                                         <div key={i} className="flex items-center mt-1 gap-2">
                                            <input value={num} onChange={(e) => handleContactChange(i, e.target.value)} className="w-full p-2 border rounded bg-white/70" />
                                            {formData.contactNumbers.length > 1 && (
                                                <button type="button" onClick={() => removeContactField(i)} className="p-2 text-red-500 font-bold">X</button>
                                            )}
                                        </div>
                                     ))}
                                     <button type="button" onClick={addContactField} className="text-sm text-primary-dark mt-2">+ إضافة رقم آخر</button>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">شعار المكتب</label>
                                    <div className="flex items-center space-x-4 space-x-reverse mt-1">
                                        <label htmlFor="logo-upload" className="cursor-pointer bg-primary-light text-primary-dark font-semibold py-2 px-4 rounded-full hover:bg-primary-light-hover transition-colors">
                                            اختر ملف
                                        </label>
                                        <input id="logo-upload" name="logo" type="file" onChange={handleFileChange} className="hidden" ref={fileInputRef} />
                                        
                                        {uploadProgress !== null && (
                                            <div className="text-sm text-primary-dark font-semibold">
                                                {`جاري الرفع... ${uploadProgress.toFixed(0)}%`}
                                            </div>
                                        )}
                                    </div>
                                    {(localFilePreview || formData.logoUrl) && (
                                        <div className="mt-4">
                                            <img src={localFilePreview || formData.logoUrl} alt="Preview" className="h-24 w-auto object-contain rounded border p-2"/>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-6 m-1 py-2 border rounded-lg">إلغاء</button>
                                <button type="submit" className="px-6 m-1 py-2 bg-primary-dark text-white rounded-lg disabled:bg-primary-medium disabled:cursor-wait" disabled={isLoading || uploadProgress !== null}>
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

export default OfficeDataContent;