// src/components/ClientFormPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { logAction } from '../../utils/logHelper';
import { Formik, Form, Field, FieldArray, type FormikHelpers } from 'formik';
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
    IconButton,
    FormHelperText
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
    nameAr: Yup.string()
        .matches(/^[\u0600-\u06FF\s]*$/, 'يجب أن يحتوي على حروف عربية فقط')
        .required('اسم العميل (عربي) مطلوب'),
    nameEn: Yup.string()
        .matches(/^[a-zA-Z\s]*$/, 'Should only contain English letters')
        .optional(),
    clientCode: Yup.string().required('كود العميل مطلوب'),
    officeId: Yup.string().required('المكتب المسؤول مطلوب'),
    taxNumber: Yup.string()
        .matches(/^[0-9]*$/, 'يجب أن يحتوي على أرقام فقط')
        .optional(),
    commercialRegNo: Yup.string()
        .matches(/^[0-9]*$/, 'يجب أن يحتوي على أرقام فقط')
        .optional(),
    fieldVisits: Yup.number().min(0, 'لا يمكن أن يكون العدد سالبًا'),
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
                            branches: data.branches && data.branches.length > 0 ? data.branches : [{ name: '' }],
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
    
    const handleFormSubmit = async (values: ClientFormValues, { setSubmitting }: FormikHelpers<ClientFormValues>) => {
        if (!firmId || !user || !userProfile) return;
        try {
            const dataToSubmit = {
                ...values,
                branches: values.branches.filter(branch => branch.name.trim() !== '')
            };

            if (isEditMode && clientId) {
                await updateDoc(doc(db, "clients", clientId), { ...dataToSubmit, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
            } else {
                await addDoc(collection(db, "clients"), { ...dataToSubmit, firmId, createdAt: serverTimestamp(), createdBy: userProfile.nameAr, lastModifiedAt: serverTimestamp(), lastModifiedBy: userProfile.nameAr });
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
                    {({ values, errors, touched, setFieldValue, isSubmitting }) => (
                        <Form>
                            <Stack spacing={2.5}>
                                <Box>
                                    <Typography variant="h6" gutterBottom>المعلومات الأساسية</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                                        <Field name="nameAr">
                                            {({ field }: any) => (
                                                <TextField {...field} label="اسم العميل (عربي)*" fullWidth size="small"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        if (/^[\u0600-\u06FF\s]*$/.test(e.target.value)) {
                                                            setFieldValue('nameAr', e.target.value);
                                                        }
                                                    }}
                                                    error={touched.nameAr && !!errors.nameAr}
                                                    helperText={touched.nameAr && errors.nameAr}
                                                />
                                            )}
                                        </Field>
                                        <Field name="nameEn">
                                            {({ field }: any) => (
                                                <TextField {...field} label="اسم العميل (انجليزي)" fullWidth size="small"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        if(/^[a-zA-Z\s]*$/.test(e.target.value)) {
                                                            setFieldValue('nameEn', e.target.value);
                                                        }
                                                    }}
                                                    error={touched.nameEn && !!errors.nameEn}
                                                    helperText={touched.nameEn && errors.nameEn}
                                                />
                                            )}
                                        </Field>
                                        <Field as={TextField} name="clientCode" label="كود العميل*" fullWidth size="small" error={touched.clientCode && !!errors.clientCode} helperText={touched.clientCode && errors.clientCode} />
                                        <Field as={TextField} name="city" label="المدينة" fullWidth size="small" />
                                        <Field as={TextField} name="address" label="العنوان" fullWidth size="small" sx={{ gridColumn: { md: 'span 2' } }} />
                                    </Box>
                                </Box>

                                <Box>
                                    <Typography variant="h6" gutterBottom>المعلومات القانونية</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                                        <Field name="taxNumber">
                                            {({ field }: any) => (
                                                 <TextField {...field} label="الرقم الضريبي" fullWidth size="small"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        if(/^[0-9]*$/.test(e.target.value)) {
                                                            setFieldValue('taxNumber', e.target.value);
                                                        }
                                                    }}
                                                    error={touched.taxNumber && !!errors.taxNumber}
                                                    helperText={touched.taxNumber && errors.taxNumber}
                                                />
                                            )}
                                        </Field>
                                        <Field name="commercialRegNo">
                                            {({ field }: any) => (
                                                 <TextField {...field} label="رقم السجل التجاري" fullWidth size="small"
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                        if(/^[0-9]*$/.test(e.target.value)) {
                                                            setFieldValue('commercialRegNo', e.target.value);
                                                        }
                                                    }}
                                                    error={touched.commercialRegNo && !!errors.commercialRegNo}
                                                    helperText={touched.commercialRegNo && errors.commercialRegNo}
                                                />
                                            )}
                                        </Field>
                                        <FormControl fullWidth size="small">
                                            <InputLabel>الكيان القانوني</InputLabel>
                                            <Field as={Select} name="legalEntity" label="الكيان القانوني">
                                                {legalEntityOptions.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                                            </Field>
                                        </FormControl>
                                    </Box>
                                </Box>

                                <Box>
                                    <Typography variant="h6" gutterBottom>معلومات التعامل</Typography>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                                        <Field as={TextField} name="startDate" label="تاريخ بدء التعامل" type="date" fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <Field as={TextField} name="endDate" label="تاريخ نهاية التعامل" type="date" fullWidth size="small" InputLabelProps={{ shrink: true }} />
                                        <FormControl fullWidth size="small">
                                            <InputLabel>نوع التعاقد</InputLabel>
                                            <Field as={Select} name="contractType" label="نوع التعاقد">
                                                {contractTypeOptions.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                                            </Field>
                                        </FormControl>
                                        <Field as={TextField} name="terminationReason" label="سبب الإنهاء" fullWidth size="small" />
                                    </Box>
                                </Box>

                                <Box>
                                     <Typography variant="h6" gutterBottom>الإسناد والخدمات</Typography>
                                     <Box sx={{ display: 'grid', gridTemplateColumns: { md: 'repeat(2, 1fr)' }, gap: 1.5 }}>
                                        <FormControl fullWidth size="small" error={touched.officeId && !!errors.officeId}>
                                            <InputLabel>المكتب المسؤول*</InputLabel>
                                            <Field as={Select} name="officeId" label="المكتب المسؤول*">
                                                {offices.map(office => <MenuItem key={office.id} value={office.id}>{office.nameAr}</MenuItem>)}
                                            </Field>
                                            {touched.officeId && errors.officeId && <FormHelperText>{errors.officeId}</FormHelperText>}
                                        </FormControl>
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
                                                    <Field as={TextField} name={`branches[${index}].name`} label={`اسم الفرع ${index + 1}`} fullWidth size="small" />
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
                                        <Field as={TextField} name="fieldVisits" label="عدد الزيارات الميدانية" type="number" fullWidth size="small" error={touched.fieldVisits && !!errors.fieldVisits} helperText={touched.fieldVisits && errors.fieldVisits} />
                                        <Field as={TextField} name="notes" label="ملاحظات" fullWidth multiline rows={3} size="small" />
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