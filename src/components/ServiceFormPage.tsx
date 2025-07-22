// src/components/ServiceFormPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { logAction } from '../utils/logHelper';

interface ServiceData {
    clientId: string;
    clientCode: string;
    serviceCode: string;
    serviceName: string;
    price: number;
    startDate: string;
    endDate: string;
    terminationReason: string;
}

const ServiceFormPage: React.FC = () => {
    const navigate = useNavigate();
    const { clientId } = useParams<{ clientId: string }>();
    const { user, userProfile, firmId, hasPermission, authLoading } = useAuth();
    
    const [clientCode, setClientCode] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [formData, setFormData] = useState<Omit<ServiceData, 'clientId' | 'clientCode'>>({
        serviceCode: `SER-${Date.now().toString().slice(-6)}`,
        serviceName: '',
        price: 0,
        startDate: '',
        endDate: '',
        terminationReason: ''
    });

    useEffect(() => {
        if (!firmId || !clientId) return;

        const fetchClientData = async () => {
            const docRef = doc(db, "clients", clientId);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists() && docSnap.data().firmId === firmId) {
                const clientData = docSnap.data();
                setClientCode(clientData.clientCode || 'N/A');
            } else {
                console.error("Client not found or access denied.");
                navigate('/dashboard/clients');
            }
            setIsLoading(false);
        };

        fetchClientData();
    }, [firmId, clientId, navigate]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value
        }));
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !clientId) return;

        setIsLoading(true);
        try {
            const dataToSave = {
                ...formData,
                clientId: clientId,
                clientCode: clientCode,
                firmId: firmId,
                createdAt: serverTimestamp(),
                createdBy: userProfile.nameAr,
                lastModifiedAt: serverTimestamp(),
                lastModifiedBy: userProfile.nameAr,
            };

            await addDoc(collection(db, "client_services"), dataToSave);

            await logAction(
                user.uid,
                userProfile.nameAr,
                firmId,
                'CREATE',
                'Service',
                `Service ${formData.serviceName} for client ${clientCode}`
            );

            navigate('/dashboard/clients');
        } catch (error) {
            console.error("Error adding service:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading || isLoading) return <div className="p-8 text-center text-lg">جاري التحميل...</div>;
    if (!hasPermission('clients', 'write')) return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لإضافة خدمات.</div>;

    return (
        <main className="flex-1">
            <div className="bg-white p-8 rounded-lg shadow-lg" dir="rtl">
                <h2 className="text-2xl font-bold text-primary-dark mb-6">إضافة خدمة جديدة</h2>
                <form onSubmit={handleFormSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">كود العميل</label>
                            <input value={clientCode} readOnly className="mt-1 w-full p-2 border rounded-md bg-gray-100" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">كود الخدمة (تلقائي)</label>
                            <input value={formData.serviceCode} readOnly className="mt-1 w-full p-2 border rounded-md bg-gray-100" />
                        </div>
                        <div className="md:col-span-2">
                            <label htmlFor="serviceName" className="block text-sm font-medium text-gray-700">اسم الخدمة</label>
                            <input id="serviceName" name="serviceName" value={formData.serviceName} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required />
                        </div>
                        <div>
                            <label htmlFor="price" className="block text-sm font-medium text-gray-700">سعر الخدمة</label>
                            <input id="price" name="price" type="number" value={formData.price} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required />
                        </div>
                        <div></div>
                        <div>
                            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">تاريخ بداية الخدمة</label>
                            <input id="startDate" name="startDate" type="date" value={formData.startDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" required />
                        </div>
                        <div>
                            <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">تاريخ انتهاء الخدمة</label>
                            <input id="endDate" name="endDate" type="date" value={formData.endDate} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                        </div>
                        <div className="md:col-span-2">
                            <label htmlFor="terminationReason" className="block text-sm font-medium text-gray-700">سبب الإنهاء</label>
                            <textarea id="terminationReason" name="terminationReason" value={formData.terminationReason} onChange={handleInputChange} rows={3} className="mt-1 w-full p-2 border rounded-md" />
                        </div>
                    </div>
                    <div className="flex justify-end space-x-4 space-x-reverse pt-4">
                        <button type="button" onClick={() => navigate('/dashboard/clients')} className="px-6 py-2 border rounded-lg">إلغاء</button>
                        <button type="submit" className="px-6 py-2 bg-primary-dark text-white rounded-lg" disabled={isLoading}>
                            {isLoading ? 'جاري الحفظ...' : 'حفظ الخدمة'}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
};

export default ServiceFormPage;