// src/components/ClientFormPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, writeBatch, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

interface CrmUser { id: string; nameAr: string; nameEn: string; }
interface Office { id: string; nameAr: string; nameEn: string; }
interface Branch { name: string; }
interface Client {
    id: string; clientCode: string; nameAr: string; nameEn: string; city: string; address: string;
    taxNumber: string; commercialRegNo: string; legalEntity: string; startDate: string; endDate: string;
    terminationReason: string; fieldVisits: number; notes: string;
    officeId: string;
    contractType: string;
    assignedEmployeeIds: string[]; services: string[]; branches: Branch[];
}

const initialFormData: Omit<Client, 'id'> = { clientCode: '', nameAr: '', nameEn: '', city: '', address: '', taxNumber: '', commercialRegNo: '', legalEntity: '', startDate: '', endDate: '', terminationReason: '', fieldVisits: 0, notes: '', officeId: '', contractType: '', assignedEmployeeIds: [], services: [], branches: [] };
const legalEntityOptions = ["مؤسسة فردية", "شركة ذات مسؤولية محدودة", "شركة مساهمة"];
const serviceOptions = ["مراجعة", "زكاة وضرائب", "استشارات مالية", "محاسبة"];
const contractTypeOptions = ["سنوي", "شهري", "مقطوع"];

const ClientFormPage: React.FC = () => {
    const navigate = useNavigate();
    const { clientId } = useParams<{ clientId: string }>();
    const { hasPermission, firmId, authLoading } = useAuth();
    const [formData, setFormData] = useState(initialFormData);
    const [users, setUsers] = useState<CrmUser[]>([]);
    const [offices, setOffices] = useState<Office[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const isEditMode = Boolean(clientId);

    const employeeDropdownRef = useRef<HTMLDivElement>(null);
    const serviceDropdownRef = useRef<HTMLDivElement>(null);
    const [isEmployeeDropdownOpen, setEmployeeDropdownOpen] = useState(false);
    const [isServiceDropdownOpen, setServiceDropdownOpen] = useState(false);

    useEffect(() => {
        if (!firmId) return;

        const fetchRelatedData = async () => {
            const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
            const officesQuery = query(collection(db, "offices"), where("firmId", "==", firmId));
            
            const [usersSnapshot, officesSnapshot] = await Promise.all([ getDocs(usersQuery), getDocs(officesQuery) ]);
            setUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
            setOffices(officesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office)));
        };

        const fetchClientData = async () => {
            if (isEditMode && clientId) {
                const docRef = doc(db, "clients", clientId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists() && docSnap.data().firmId === firmId) {
                    setFormData({ ...initialFormData, ...docSnap.data() as Omit<Client, 'id'> });
                } else {
                    console.error("Client not found or does not belong to this firm.");
                    navigate('/dashboard/clients');
                }
            } else {
                setFormData({ ...initialFormData, clientCode: `CLI-${Date.now().toString().slice(-6)}` });
            }
        };

        setIsLoading(true);
        Promise.all([fetchRelatedData(), fetchClientData()]).finally(() => setIsLoading(false));

    }, [firmId, clientId, isEditMode, navigate]);

    useEffect(() => {
        const handleClickAway = (e: MouseEvent) => {
            if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(e.target as Node)) setEmployeeDropdownOpen(false);
            if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(e.target as Node)) setServiceDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickAway);
        return () => document.removeEventListener('mousedown', handleClickAway);
    }, []);

    const createTasksForNewlyAssigned = async (newlyAssignedIds: string[], clientData: Omit<Client, 'id'>, savedClientId: string, currentFirmId: string) => {
        const { fieldVisits, nameAr } = clientData;
        if (newlyAssignedIds.length === 0 || fieldVisits <= 0 || !currentFirmId) return;
        
        const batch = writeBatch(db);
        const now = new Date();

        newlyAssignedIds.forEach(employeeId => {
            const commonTaskData = { clientId: savedClientId, clientName: nameAr, assignedToId: employeeId, status: 'Pending' as const, createdAt: serverTimestamp(), firmId: currentFirmId };
            const commonNotificationData = { userId: employeeId, message: '', link: '/dashboard/tasks', isRead: false, createdAt: serverTimestamp(), firmId: currentFirmId };
            
            batch.set(doc(collection(db, 'tasks')), { ...commonTaskData, title: `إعداد التقرير الشهري للعميل: ${nameAr}`, type: 'Monthly Report' as const, dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0] });
            batch.set(doc(collection(db, 'notifications')), { ...commonNotificationData, message: `مهمة جديدة: إعداد التقرير الشهري للعميل ${nameAr}` });
             
            for (let i = 1; i <= fieldVisits; i++) {
                batch.set(doc(collection(db, 'tasks')), { ...commonTaskData, title: `ترتيب الزيارة #${i} للعميل: ${nameAr}`, type: 'Arrange Visit' as const, dueDate: new Date(new Date().setDate(now.getDate() + 7 * i)).toISOString().split('T')[0] });
                batch.set(doc(collection(db, 'notifications')), { ...commonNotificationData, message: `مهمة جديدة: ترتيب الزيارة #${i} للعميل ${nameAr}` });
                batch.set(doc(collection(db, 'tasks')), { ...commonTaskData, title: `تقديم تقرير الزيارة #${i} للعميل: ${nameAr}`, type: 'Visit Report' as const, dueDate: new Date(new Date().setDate(now.getDate() + (7 * i) + 2)).toISOString().split('T')[0], visitDate: '', visitNotes: '' });
                batch.set(doc(collection(db, 'notifications')), { ...commonNotificationData, message: `مهمة جديدة: تقديم تقرير الزيارة #${i} للعميل ${nameAr}` });
            }
        });
        await batch.commit();
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId) return;

        setIsLoading(true);
        try {
            const dataToSave = { ...formData, firmId: firmId };

            if (isEditMode && clientId) {
                const clientRef = doc(db, "clients", clientId);
                const clientSnap = await getDoc(clientRef);
                const currentEmployees = clientSnap.exists() ? (clientSnap.data().assignedEmployeeIds || []) : [];
                await updateDoc(clientRef, dataToSave);
                const newlyAssignedEmployees = formData.assignedEmployeeIds.filter(id => !currentEmployees.includes(id));
                if (newlyAssignedEmployees.length > 0) {
                    await createTasksForNewlyAssigned(newlyAssignedEmployees, formData, clientId, firmId);
                }
            } else {
                const docRef = await addDoc(collection(db, "clients"), { ...dataToSave, createdAt: serverTimestamp() });
                if (docRef.id && formData.assignedEmployeeIds.length > 0) {
                    await createTasksForNewlyAssigned(formData.assignedEmployeeIds, formData, docRef.id, firmId);
                }
            }
            navigate('/dashboard/clients');
        } catch (error) {
            console.error("Error saving client:", error);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const handleEmployeeToggle = (userId: string) => setFormData(prev => ({ ...prev, assignedEmployeeIds: prev.assignedEmployeeIds.includes(userId) ? prev.assignedEmployeeIds.filter(id => id !== userId) : [...prev.assignedEmployeeIds, userId] }));
    const handleServiceToggle = (serviceName: string) => setFormData(prev => ({ ...prev, services: prev.services.includes(serviceName) ? prev.services.filter(name => name !== serviceName) : [...prev.services, serviceName] }));
    const handleBranchChange = (index: number, value: string) => { const newBranches = [...formData.branches]; newBranches[index].name = value; setFormData(prev => ({ ...prev, branches: newBranches })); };
    const addBranch = () => setFormData(prev => ({ ...prev, branches: [...prev.branches, { name: '' }] }));
    const removeBranch = (index: number) => setFormData(prev => ({ ...prev, branches: formData.branches.filter((_, i) => i !== index) }));

    if (authLoading || isLoading) return <div className="p-8 text-center text-lg">جاري التحميل...</div>;
    if (!hasPermission('clients', 'write')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لإضافة أو تعديل العملاء.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white p-8 rounded-lg shadow-lg" dir="rtl">
                 <h2 className="text-2xl font-bold text-primary-dark mb-6">{isEditMode ? 'تعديل عميل' : 'إضافة عميل جديد'}</h2>
                 <form onSubmit={handleFormSubmit} className="space-y-6">
                    <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">المعلومات الأساسية</legend><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><input name="clientCode" placeholder="كود العميل" value={formData.clientCode} onChange={handleInputChange} className="p-2 border rounded" required /><input name="nameAr" placeholder="اسم العميل (عربي)" value={formData.nameAr} onChange={handleInputChange} className="p-2 border rounded" required /><input name="nameEn" placeholder="اسم العميل (انجليزي)" value={formData.nameEn} onChange={handleInputChange} className="p-2 border rounded" /><input name="city" placeholder="المدينة" value={formData.city} onChange={handleInputChange} className="p-2 border rounded" /><select name="officeId" value={formData.officeId} onChange={handleInputChange} className="p-2 border rounded bg-white" required><option value="">اختر المكتب المسؤول</option>{offices.map(office => <option key={office.id} value={office.id}>{office.nameAr}</option>)}</select><textarea name="address" placeholder="العنوان" value={formData.address} onChange={handleInputChange} className="p-2 border rounded md:col-span-3" rows={2}></textarea></div></fieldset>
                    <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">المعلومات القانونية</legend><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><input name="taxNumber" placeholder="الرقم الضريبي" value={formData.taxNumber} onChange={handleInputChange} className="p-2 border rounded" /><input name="commercialRegNo" placeholder="رقم السجل التجاري" value={formData.commercialRegNo} onChange={handleInputChange} className="p-2 border rounded" /><select name="legalEntity" value={formData.legalEntity} onChange={handleInputChange} className="p-2 border rounded bg-white"><option value="">اختر الكيان القانوني</option>{legalEntityOptions.map(o => <option key={o} value={o}>{o}</option>)}</select></div></fieldset>
                    <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">معلومات التعامل</legend><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><div><label className="text-sm">تاريخ بدء التعامل</label><input type="date" name="startDate" value={formData.startDate} onChange={handleInputChange} className="w-full p-2 border rounded" /></div><div><label className="text-sm">تاريخ نهاية التعامل</label><input type="date" name="endDate" value={formData.endDate} onChange={handleInputChange} className="w-full p-2 border rounded" /></div><select name="contractType" value={formData.contractType} onChange={handleInputChange} className="p-2 border rounded bg-white self-end"><option value="">اختر نوع التعاقد</option>{contractTypeOptions.map(o => <option key={o} value={o}>{o}</option>)}</select><input name="terminationReason" placeholder="سبب الإنهاء" value={formData.terminationReason} onChange={handleInputChange} className="p-2 border rounded md:col-span-3" /></div></fieldset>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">الموظفين المسؤولين</legend><div className="relative" ref={employeeDropdownRef}><button type="button" onClick={() => setEmployeeDropdownOpen(p => !p)} className="w-full p-2 border rounded bg-white text-right">{formData.assignedEmployeeIds.length > 0 ? `${formData.assignedEmployeeIds.length} موظف محدد` : 'اختر الموظفين'}</button>{isEmployeeDropdownOpen && <div className="absolute top-full right-0 w-full bg-white border rounded shadow-lg z-10 max-h-48 overflow-y-auto">{users.map(user => <label key={user.id} className="flex items-center p-2 hover:bg-gray-100"><input type="checkbox" checked={formData.assignedEmployeeIds.includes(user.id)} onChange={() => handleEmployeeToggle(user.id)} className="ml-2"/>{user.nameAr}</label>)}</div>}</div></fieldset>
                        <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">الخدمات</legend><div className="relative" ref={serviceDropdownRef}><button type="button" onClick={() => setServiceDropdownOpen(p => !p)} className="w-full p-2 border rounded bg-white text-right">{formData.services.length > 0 ? `${formData.services.length} خدمة محددة` : 'اختر الخدمات'}</button>{isServiceDropdownOpen && <div className="absolute top-full right-0 w-full bg-white border rounded shadow-lg z-10 max-h-48 overflow-y-auto">{serviceOptions.map(service => <label key={service} className="flex items-center p-2 hover:bg-gray-100"><input type="checkbox" checked={formData.services.includes(service)} onChange={() => handleServiceToggle(service)} className="ml-2"/>{service}</label>)}</div>}</div></fieldset>
                    </div>
                    <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">الفروع</legend>{formData.branches.map((branch, index) => (<div key={index} className="flex items-center gap-2 mb-2"><input value={branch.name} onChange={(e) => handleBranchChange(index, e.target.value)} placeholder={`اسم الفرع ${index + 1}`} className="w-full p-2 border rounded"/><button type="button" onClick={() => removeBranch(index)} className="p-2 text-red-500 font-bold">X</button></div>))}<button type="button" onClick={addBranch} className="text-sm text-primary-dark mt-2">+ إضافة فرع</button></fieldset>
                    <fieldset className="border p-4 rounded-lg"><legend className="px-2 font-semibold">معلومات إضافية</legend><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label className="text-sm">عدد الزيارات الميدانية</label><input type="number" name="fieldVisits" value={formData.fieldVisits} onChange={(e) => setFormData(prev => ({...prev, fieldVisits: parseInt(e.target.value, 10) || 0}))} className="w-full p-2 border rounded" /></div><textarea name="notes" placeholder="ملاحظات" value={formData.notes} onChange={handleInputChange} className="md:col-span-2 p-2 border rounded" rows={3}></textarea></div></fieldset>
                    <div className="flex justify-end space-x-4 space-x-reverse mt-8">
                        <button type="button" onClick={() => navigate('/dashboard/clients')} className="m-1 px-6 py-2 border rounded-lg">إلغاء</button>
                        <button type="submit" className="m-1 px-6 py-2 bg-primary-dark text-white rounded-lg" disabled={isLoading}>{isLoading ? 'جاري الحفظ...' : 'حفظ'}</button>
                    </div>
                 </form>
            </div>
        </main>
    );
};

export default ClientFormPage;