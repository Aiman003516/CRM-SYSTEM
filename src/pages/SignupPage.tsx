// src/pages/SignupPage.tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, writeBatch, serverTimestamp, collection } from 'firebase/firestore';
import { useNavigate, useSearchParams } from 'react-router-dom';

// --- MUI Imports ---
import {
    Container,
    Box,
    Paper,
    Typography,
    TextField,
    FormControlLabel,
    Checkbox,
    Link as MuiLink,
    Alert,
    useTheme
} from '@mui/material';
import { LoadingButton } from '@mui/lab';

const SignupPage: React.FC = () => {
    const { auth, db } = useAuth();
    const navigate = useNavigate();
    const theme = useTheme();
    const [searchParams] = useSearchParams();

    // State for the form fields
    const [firmName, setFirmName] = useState(''); 
    const [nameAr, setNameAr] = useState('');
    const [nameEn, setNameEn] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    
    // State to hold the selected plan from the URL
    const [selectedPlan, setSelectedPlan] = useState('basic');

    useEffect(() => {
        const planFromUrl = searchParams.get('plan');
        if (planFromUrl && ['basic', 'pro', 'premium'].includes(planFromUrl)) {
            setSelectedPlan(planFromUrl);
        }
    }, [searchParams]);


    const handleFirmSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!firmName.trim()) {
            setError('Firm name is required.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        if (!agreeTerms) {
            setError('You must agree to the terms of service.');
            return;
        }

        setLoading(true);

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            await updateProfile(user, { displayName: nameEn });

            const batch = writeBatch(db);

            const firmRef = doc(collection(db, 'firms')); 
            batch.set(firmRef, {
                firmName: firmName,
                subscriptionType: selectedPlan,
                createdAt: serverTimestamp(),
                ownerUid: user.uid,
                domain: window.location.origin
            });

            const roleRef = doc(collection(db, 'roles')); 
            batch.set(roleRef, {
                name: 'Super Admin',
                firmId: firmRef.id, 
                permissions: { 
                    clients: 'write', users: 'write', reps: 'write',
                    offices: 'write', auditOffices: 'write', tasks: 'write',
                    reports: 'write', roles: 'write',
                    services: 'write', audit_log: 'read',
                }
            });

            const userRef = doc(db, 'users', user.uid);
            batch.set(userRef, {
                nameAr: nameAr, nameEn: nameEn, email: email,
                firmId: firmRef.id,
                roleId: roleRef.id,
                status: 'Active',
                startDate: new Date().toISOString().split('T')[0],
                jobTitle: 'Administrator',
                phone: '',
            });

            await batch.commit();
            navigate('/dashboard');

        } catch (err: any) {
            setError(`An error occurred: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const getPlanDisplayName = (plan: string) => {
        if (plan === 'pro') return 'الاحترافية';
        if (plan === 'premium') return 'المميزة';
        return 'الأساسية';
    };

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                bgcolor: 'background.default',
                p: 2,
            }}
        >
            <Container maxWidth="xs">
                <Paper
                    elevation={3}
                    sx={{
                        p: { xs: 3, sm: 4 },
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center', // Centering all text
                    }}
                >
                    <Typography component="h1" variant="h5" fontWeight="bold" color="text.primary"> {/* <-- UPDATED: Font size changed to h5 */}
                        إنشاء حساب شركة جديد
                    </Typography>
                    <Typography color="text.primary" sx={{ mt: 1 }}>
                        أنت على وشك الاشتراك في الخطة <Typography component="span" fontWeight="bold">{getPlanDisplayName(selectedPlan)}</Typography>.
                    </Typography>
                     <Typography color="text.primary" sx={{ mt: 1 }}>
                        لديك حساب بالفعل؟{' '}
                        <MuiLink
                            component="button"
                            variant="body2"
                            onClick={() => navigate('/login')}
                            sx={{ fontWeight: 500 }}
                        >
                            تسجيل الدخول
                        </MuiLink>
                    </Typography>
                    <Box component="form" onSubmit={handleFirmSignup} sx={{ mt: 3, width: '100%' }}>
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="اسم الشركة" name="firmName" value={firmName} onChange={(e) => setFirmName(e.target.value)} />
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="الاسم (عربي)" name="nameAr" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="الاسم (انجليزي)" name="nameEn" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="البريد الإلكتروني" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="كلمة المرور" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <TextField required InputLabelProps={{ required: false }} margin="dense" size="small" fullWidth label="تأكيد كلمة المرور" name="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        
                        <FormControlLabel
                            control={<Checkbox value={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} color="primary" size="small" />}
                            label={
                                <Typography variant="body2">
                                    أوافق على <MuiLink href="#">شروط الخدمة</MuiLink>
                                </Typography>
                            }
                            sx={{ mt: 1 }}
                        />

                        {error && <Alert severity="error" sx={{ width: '100%', mt: 2 }}>{error}</Alert>}
                        
                        <LoadingButton
                            type="submit"
                            fullWidth
                            variant="contained"
                            loading={loading}
                            sx={{
                                py: 1.25,
                                mt: 2,
                                fontWeight: 'bold',
                                backgroundColor: theme.palette.primary.main,
                                '&:hover': {
                                    backgroundColor: theme.palette.primary.dark,
                                }
                            }}
                        >
                            إنشاء حساب الشركة
                        </LoadingButton>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default SignupPage;