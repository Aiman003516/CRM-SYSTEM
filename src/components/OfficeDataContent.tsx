// src/components/OfficeDataContent.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, getDocs, addDoc, doc, writeBatch, updateDoc, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';
import { useLayout } from '../context/LayoutContext';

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
    createdBy?: string;
    createdAt?: Timestamp;
    lastModifiedBy?: string;
    lastModifiedAt?: Timestamp;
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
    const { user, userProfile, hasPermission, firmId, authLoading } = useAuth();
    const { isSidebarOpen } = useLayout();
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
    
    const selectedOffice = useMemo(() => {
        if (selectedOfficeIds.length !== 1) {
            return null;
        }
        const selectedId = selectedOfficeIds[0];
        return offices.find(o => o.id === selectedId) || null;
    }, [selectedOfficeIds, offices]);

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
                contactNumbers: officeToEdit.contactNumbers || [''],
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

        if (formData.logoPath) {
            try {
                await deleteObject(ref(storage, formData.logoPath));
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
        if (!firmId || !user || !userProfile || !userProfile.nameAr) return;

        setIsLoading(true);
        
        try {
            if (editingOffice) {
                const officeData = { 
                    ...formData, 
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                const officeRef = doc(db, "offices", editingOffice.id);
                await updateDoc(officeRef, officeData);
                
                const updatedOfficeForState = {
                    ...editingOffice,
                    ...formData,
                    lastModifiedAt: Timestamp.now(),
                    lastModifiedBy: userProfile.nameAr
                };
                setOffices(offices.map(o => o.id === editingOffice.id ? updatedOfficeForState : o));
            } else {
                const officeData = { 
                    ...formData, 
                    firmId,
                    createdAt: serverTimestamp(),
                    createdBy: userProfile.nameAr,
                    lastModifiedAt: serverTimestamp(),
                    lastModifiedBy: userProfile.nameAr
                };
                const docRef = await addDoc(collection(db, "offices"), officeData);
                setOffices(prev => [...prev, { id: docRef.id, ...officeData, createdAt: Timestamp.now(), lastModifiedAt: Timestamp.now() } as Office]);
            }
            
            await logAction(
                user.uid,
                userProfile.nameAr,
                firmId,
                editingOffice ? 'UPDATE' : 'CREATE',
                'Office',
                formData.nameAr
            );
            
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDeleteSelected = async () => {
        if (!firmId || !user || !userProfile) return;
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
                await logAction(user.uid, userProfile.nameAr, firmId, 'DELETE', 'Office', `${selectedOfficeIds.length} office(s)`);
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

    const handleDoubleClickEdit = (officeId: string) => {
        if (!canWrite) return;
        const officeToEdit = offices.find(o => o.id === officeId);
        if(officeToEdit) {
            setSelectedOfficeIds([officeId]);
            openEditModal();
        }
    };
    
    const handleRowClick = (id: string) => {
        setSelectedOfficeIds([id]);
    };
    
    const handleCheckboxClick = (id: string) => {
        setSelectedOfficeIds(prev => 
            prev.includes(id) 
            ? prev.filter(pId => pId !== id)
            : [...prev, id]
        );
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, [e.target.name]: e.target.value});
    const handleContactChange = (i: number, val: string) => {
        const newNums = [...(formData.contactNumbers || [])];
        newNums[i] = val;
        setFormData({...formData, contactNumbers: newNums});
    };
    const addContactField = () => setFormData({...formData, contactNumbers: [...(formData.contactNumbers || []), '']});
    const removeContactField = (i: number) => {
        if (formData.contactNumbers && formData.contactNumbers.length > 1) {
            setFormData({...formData, contactNumbers: formData.contactNumbers.filter((_, idx) => idx !== i)});
        }
    };
    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedOfficeIds(e.target.checked ? offices.map(o => o.id) : []);
    const isAllSelected = offices.length > 0 && selectedOfficeIds.length === offices.length;

    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('offices', 'read')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;

    return (
        <div className="h-full">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border mb-40">
                <div className="flex justify-between items-center mb-4 min-h-[40px]">
                    <div className="flex items-center">
                        <h2 className="text-xl font-semibold text-primary-dark">بيانات المكاتب</h2>
                        {selectedOfficeIds.length > 0 && (
                             <div className="relative mr-4" ref={optionsRef}>
                                <button onClick={() => setIsOptionsOpen(p => !p)} className="bg-gray-200 text-primary-dark font-bold py-2 px-4 rounded-lg flex items-center">
                                    {`(${selectedOfficeIds.length}) خيارات`}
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
                                <tr key={office.id} 
                                    className={`border-b cursor-pointer ${selectedOfficeIds.includes(office.id) ? 'bg-primary-light' : 'hover:bg-gray-50'}`}
                                    onClick={() => handleRowClick(office.id)}
                                    onDoubleClick={() => handleDoubleClickEdit(office.id)}
                                >
                                    <td className="p-3 w-16 text-center" onClick={(e) => { e.stopPropagation(); handleCheckboxClick(office.id); }}>
                                        <input type="checkbox" readOnly checked={selectedOfficeIds.includes(office.id)} disabled={!canWrite} />
                                    </td>
                                    <td className="p-3">{office.logoUrl ? <img src={office.logoUrl} alt="logo" className="h-10 w-20 object-contain"/> : <div className="h-10 w-20 bg-gray-200 rounded"/>}</td>
                                    <td className="p-3">{office.nameAr} / {office.nameEn}</td>
                                    <td className="p-3">{office.email}</td>
                                    <td className="p-3">{office.contactNumbers?.join(', ') || ''}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className={`fixed bottom-0 left-0 z-10 p-4 bg-white/95 backdrop-blur-sm border-t-2 border-primary-dark shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out ${isSidebarOpen ? 'right-64' : 'right-20'} ${selectedOffice ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                {selectedOffice && (
                     <div>
                        <button onClick={() => setSelectedOfficeIds([])} className="absolute top-2 left-2 text-gray-500 hover:text-red-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <h3 className="text-lg font-semibold text-primary-dark mb-3 border-b pb-2">  {selectedOffice.nameAr}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <div>
                                <span className="font-semibold text-gray-600">المدخل:</span>
                                <p className="text-gray-800 mt-1">{selectedOffice.createdBy || '---'}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">تاريخ الإدخال:</span>
                                <p className="text-gray-800 mt-1">
                                    {selectedOffice.createdAt ? `${selectedOffice.createdAt.toDate().toLocaleString('ar-SA')} ( ${selectedOffice.createdAt.toDate().toLocaleString('en-GB')} )` : '---'}
                                </p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">آخر شخص معدل:</span>
                                <p className="text-gray-800 mt-1">{selectedOffice.lastModifiedBy || '---'}</p>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">آخر تاريخ تعديل:</span>
                                <p className="text-gray-800 mt-1">
                                    {selectedOffice.lastModifiedAt ? `${selectedOffice.lastModifiedAt.toDate().toLocaleString('ar-SA')} ( ${selectedOffice.lastModifiedAt.toDate().toLocaleString('en-GB')} )` : '---'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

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
                                     {(formData.contactNumbers || []).map((num, i) => (
                                         <div key={i} className="flex items-center mt-1 gap-2">
                                            <input value={num} onChange={(e) => handleContactChange(i, e.target.value)} className="w-full p-2 border rounded bg-white/70" />
                                            {formData.contactNumbers && formData.contactNumbers.length > 1 && (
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
        </div>
    );
};
export default OfficeDataContent;