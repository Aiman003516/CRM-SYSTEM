// src/components/ClientFormPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import { Formik, Form, Field, FieldArray } from 'formik';
import * as Yup from 'yup';

// --- MUI Imports ---
import {
    Box,
    Button,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Autocomplete,
    Paper,
    Typography,
    Stack,
    CircularProgress,
    IconButton
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

// --- Type Imports ---
import type { CrmUser, Office } from '../../types';

interface Service {
    id: string;
    serviceCode: string;
    serviceName: string;
}

interface ClientFormValues {
    clientCode: string; nameAr: string; nameEn: string; city: string; address: string;
    taxNumber: string; commercialRegNo: string; legalEntity: string;
    startDate: string; endDate: string; contractType: string; terminationReason: string;
    fieldVisits: number; notes: string; officeId: string;
    assignedEmployeeIds: string[];
    serviceCodes: string[];
    branches: { name: string }[];
}

const ClientValidationSchema = Yup.object().shape({
    nameAr: Yup.string().required('اسم العميل (عربي) مطلوب'),
    clientCode: Yup.string().required('كود العميل مطلوب'),
    officeId: Yup.string().required('المكتب المسؤول مطلوب'),
});

const legalEntityOptions = ["مؤسسة فردية", "شركة ذات مسؤولية محدودة", "شركة مساهمة"];
const contractTypeOptions = ["سنوي", "شهري", "مقطوع"];

const ClientFormPage: React.FC = () => {
    const navigate = useNavigate();
    const { clientId } = useParams<{ clientId: string }>();
    const { user, userProfile, firmId } = useAuth();

    const [users, setUsers] = useState<CrmUser[]>([]);
    const [offices, setOffices] = useState<Office[]>([]);
    const [availableServices, setAvailableServices] = useState<Service[]>([]);
    const [initialValues, setInitialValues] = useState<ClientFormValues>({
        clientCode: `CLI-${Date.now().toString().slice(-6)}`, nameAr: '', nameEn: '', city: '', address: '',
        taxNumber: '', commercialRegNo: '', legalEntity: '', startDate: '', endDate: '',
        terminationReason: '', fieldVisits: 0, notes: '', officeId: '', contractType: '',
        assignedEmployeeIds: [], serviceCodes: [], branches: []
    });
    const [isLoading, setIsLoading] = useState(true);
    const isEditMode = Boolean(clientId);

    useEffect(() => {
        if (!firmId) return;
        const fetchAllData = async () => {
            setIsLoading(true);
            try {
                const usersQuery = query(collection(db, "users"), where("firmId", "==", firmId));
                const officesQuery = query(collection(db, "offices"), where("firmId", "==", firmId));
                const servicesQuery = query(collection(db, "services"), where("firmId", "==", firmId));

                const [usersSnap, officesSnap, servicesSnap] = await Promise.all([
                    getDocs(usersQuery), getDocs(officesQuery), getDocs(servicesQuery)
                ]);

                setUsers(usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmUser)));
                setOffices(officesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Office)));
                setAvailableServices(servicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));

                if (isEditMode && clientId) {
                    const docRef = doc(db, "clients", clientId);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setInitialValues({
                            ...initialValues, ...data,
                            assignedEmployeeIds: data.assignedEmployeeIds || [],
                            serviceCodes: data.serviceCodes || [],
                            branches: data.branches && data.branches.length > 0 ? data.branches : [],
                        });
                    }
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchAllData();
    }, [firmId, clientId, isEditMode]);
    
    const handleFormSubmit = async (values: ClientFormValues, { setSubmitting }: any) => {
        if (!firmId || !user || !userProfile) return;
        try {
            if (isEditMode && clientId) {
                await updateDoc(doc(db, "clients", clientId), { ...values, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
            } else {
                await addDoc(collection(db, "clients"), { ...values, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
            }
            await logAction(user.uid, userProfile.nameAr, firmId, isEditMode ? 'UPDATE' : 'CREATE', 'Client', values.nameAr);
            navigate('/dashboard/clients');
        } catch (error) {
            console.error("Error saving client:", error);
        } finally {
            setSubmitting(false);
        }
    };
    
    if (isLoading) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    return (
        <Box sx={{ p: { xs: 2, sm: 3 } }} dir="rtl">
            <Typography variant="h5" fontWeight="bold" gutterBottom>
                {isEditMode ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
            </Typography>
            <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mt: 2 }}>
                <Formik
                    initialValues={initialValues}
                    validationSchema={ClientValidationSchema}
                    onSubmit={handleFormSubmit}
                    enableReinitialize
                >
                    {({ values, errors, touched, handleChange, setFieldValue, isSubmitting }) => (
                        <Form>
                            <Stack spacing={2.5}>
                                <Box>
                                    <Typography variant="h6" gutterBottom>المعلومات الأساسية</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                                        <TextField name="nameAr" label="اسم العميل (عربي)*" value={values.nameAr} onChange={handleChange} error={touched.nameAr && !!errors.nameAr} helperText={touched.nameAr && errors.nameAr} fullWidth size="small" />
                                        <TextField name="nameEn" label="اسم العميل (انجليزي)" value={values.nameEn} onChange={handleChange} fullWidth size="small" />
                                        <TextField name="clientCode" label="كود العميل*" value={values.clientCode} onChange={handleChange} error={touched.clientCode && !!errors.clientCode} helperText={touched.clientCode && errors.clientCode} fullWidth size="small" />
                                        <TextField name="city" label="المدينة" value={values.city} onChange={handleChange} fullWidth size="small" />
                                        <TextField name="address" label="العنوان" value={values.address} onChange={handleChange} fullWidth size="small" sx={{ gridColumn: { md: 'span 2' } }} />
                                    </Box>
                                </Box>

                                <Box>
                                    <Typography variant="h6" gutterBottom>المعلومات القانونية</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                                        <TextField name="taxNumber" label="الرقم الضريبي" value={values.taxNumber} onChange={handleChange} fullWidth size="small" />
                                        <TextField name="commercialRegNo" label="رقم السجل التجاري" value={values.commercialRegNo} onChange={handleChange} fullWidth size="small" />
                                        <FormControl fullWidth size="small"><InputLabel>الكيان القانوني</InputLabel><Select name="legalEntity" label="الكيان القانوني" value={values.legalEntity} onChange={handleChange}>{legalEntityOptions.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}</Select></FormControl>
                                    </Box>
                                </Box>

                                <Box>
                                    <Typography variant="h6" gutterBottom>معلومات التعامل</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                                        <TextField name="startDate" label="تاريخ بدء التعامل" type="date" value={values.startDate} onChange={handleChange} fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <TextField name="endDate" label="تاريخ نهاية التعامل" type="date" value={values.endDate} onChange={handleChange} fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <FormControl fullWidth size="small"><InputLabel>نوع التعاقد</InputLabel><Select name="contractType" label="نوع التعاقد" value={values.contractType} onChange={handleChange}>{contractTypeOptions.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}</Select></FormControl>
                                        <TextField name="terminationReason" label="سبب الإنهاء" value={values.terminationReason} onChange={handleChange} fullWidth size="small" />
                                    </Box>
                                </Box>

                                <Box>
                                     <Typography variant="h6" gutterBottom>الإسناد والخدمات</Typography>
                                     <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                                        <FormControl fullWidth size="small" error={touched.officeId && !!errors.officeId}><InputLabel>المكتب المسؤول*</InputLabel><Select name="officeId" label="المكتب المسؤول*" value={values.officeId} onChange={handleChange}>{offices.map(office => <MenuItem key={office.id} value={office.id}>{office.nameAr}</MenuItem>)}</Select></FormControl>
                                        <Autocomplete multiple disableCloseOnSelect options={users} getOptionLabel={(option) => option.nameAr} value={users.filter(u => values.assignedEmployeeIds.includes(u.id))} onChange={(_, newValue) => setFieldValue('assignedEmployeeIds', newValue.map(v => v.id))} renderInput={(params) => <TextField {...params} label="الموظفين المسؤولين" size="small" />} />
                                        <Autocomplete sx={{ gridColumn: { md: 'span 2' } }} multiple disableCloseOnSelect options={availableServices} getOptionLabel={(option) => option.serviceName} value={availableServices.filter(s => values.serviceCodes.includes(s.serviceCode))} onChange={(_, newValue) => setFieldValue('serviceCodes', newValue.map(v => v.serviceCode))} renderInput={(params) => <TextField {...params} label="الخدمات" size="small" />} />
                                     </Box>
                                </Box>

                                <Box>
                                    <Typography variant="h6" gutterBottom>الفروع</Typography>
                                    <FieldArray name="branches">
                                        {({ push, remove }) => (<Stack spacing={1}>
                                            {values.branches && values.branches.length > 0 && values.branches.map((_, index) => (
                                                <Stack direction="row" spacing={1} key={index}>
                                                    <Field as={TextField} name={`branches.${index}.name`} label={`اسم الفرع ${index + 1}`} fullWidth size="small" />
                                                    <IconButton onClick={() => remove(index)}><DeleteIcon /></IconButton>
                                                </Stack>
                                            ))}
                                            <Button startIcon={<AddIcon />} onClick={() => push({ name: '' })} sx={{ alignSelf: 'flex-start' }}>إضافة فرع</Button>
                                        </Stack>)}
                                    </FieldArray>
                                </Box>

                                <Box>
                                     <Typography variant="h6" gutterBottom>معلومات إضافية</Typography>
                                     <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(1, 1fr)' }, gap: 1.5 }}>
                                        <TextField name="fieldVisits" label="عدد الزيارات الميدانية" type="number" value={values.fieldVisits} onChange={handleChange} fullWidth size="small" />
                                        <TextField name="notes" label="ملاحظات" value={values.notes} onChange={handleChange} fullWidth multiline rows={3} size="small" />
                                    </Box>
                                </Box>
                                
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, pt: 2 }}>
                                    <Button variant="outlined" color="inherit" onClick={() => navigate('/dashboard/clients')}>إلغاء</Button>
                                    <Button type="submit" variant="contained" disabled={isSubmitting}>
                                        {isSubmitting ? <CircularProgress size={24} /> : (isEditMode ? 'حفظ التغييرات' : 'إضافة العميل')}
                                    </Button>
                                </Box>
                            </Stack>
                        </Form>
                    )}
                </Formik>
            </Paper>
        </Box>
    );
};

export default ClientFormPage;