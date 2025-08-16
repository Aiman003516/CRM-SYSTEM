// src/components/ServiceFormPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import { Box, Paper, Typography, TextField, Button, CircularProgress, Container } from '@mui/material';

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
                setClientCode(docSnap.data().clientCode || 'N/A');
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
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firmId || !user || !userProfile || !clientId) return;
        setIsLoading(true);
        try {
            await addDoc(collection(db, "client_services"), {
                ...formData, clientId, clientCode, firmId,
                createdAt: serverTimestamp(), createdBy: userProfile.nameAr,
                lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr,
            });

            // Corrected logAction call
            await logAction(
                user.uid,
                userProfile.nameAr,
                firmId,
                'CREATE',
                'Service', // Use 'Service' instead of 'Client Service'
                `Service ${formData.serviceName} for client ${clientCode}`
            );

            navigate('/dashboard/clients');
        } catch (error) {
            console.error("Error adding service:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading || isLoading) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}><CircularProgress /></Box>;
    }
    if (!hasPermission('clients', 'write')) {
        return <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لإضافة خدمات.</Typography></Box>;
    }

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Paper elevation={3} sx={{ p: { xs: 2, sm: 4 } }}>
                <Typography variant="h4" component="h1" gutterBottom align="center">
                    إضافة خدمة جديدة لعميل
                </Typography>
                <form onSubmit={handleFormSubmit}>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', mx: -1.5, pt: 1 }}>
                        <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth disabled size="small" label="كود العميل" value={clientCode} /></Box>
                        <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth disabled size="small" label="كود الخدمة (تلقائي)" name="serviceCode" value={formData.serviceCode} /></Box>
                        <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth required size="small" label="اسم الخدمة" name="serviceName" value={formData.serviceName} onChange={handleInputChange} /></Box>
                        <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth required size="small" label="سعر الخدمة" name="price" type="number" value={formData.price} onChange={handleInputChange} /></Box>
                        <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth required size="small" label="تاريخ بداية الخدمة" name="startDate" type="date" value={formData.startDate} onChange={handleInputChange} InputLabelProps={{ shrink: true }} /></Box>
                        <Box sx={{ p: 1.5, width: { xs: '100%', sm: '50%' } }}><TextField fullWidth size="small" label="تاريخ انتهاء الخدمة" name="endDate" type="date" value={formData.endDate} onChange={handleInputChange} InputLabelProps={{ shrink: true }} /></Box>
                        <Box sx={{ p: 1.5, width: '100%' }}><TextField fullWidth multiline rows={3} size="small" label="سبب الإنهاء" name="terminationReason" value={formData.terminationReason} onChange={handleInputChange} /></Box>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
                        <Button variant="outlined" color="inherit" onClick={() => navigate('/dashboard/clients')}>إلغاء</Button>
                        <Button type="submit" variant="contained" disabled={isLoading}>
                            {isLoading ? <CircularProgress size={24} /> : 'حفظ الخدمة'}
                        </Button>
                    </Box>
                </form>
            </Paper>
        </Container>
    );
};

export default ServiceFormPage;