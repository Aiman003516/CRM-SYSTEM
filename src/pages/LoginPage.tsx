// src/pages/LoginPage.tsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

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

const LoginPage: React.FC = () => {
    const { auth } = useAuth();
    const navigate = useNavigate();
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        if (!auth) {
            setError('Authentication service is not available. Please check Firebase settings.');
            setLoading(false);
            return;
        }

        try {
            await signInWithEmailAndPassword(auth, email, password);
            // AuthContext's listener will handle navigation to the dashboard.
        } catch (err: any) {
            let errorMessage = 'Login failed. Please check your email and password.';
            if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                errorMessage = 'Incorrect email or password.';
            } else if (err.code === 'auth/invalid-email') {
                errorMessage = 'ادخل البريد الإلكتروني وكلمة المرور';
            } else if (err.code === 'auth/network-request-failed') {
                errorMessage = 'Network error. Please check your internet connection.';
            }
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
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
                        textAlign: 'right', // For RTL
                    }}
                >
                    <Typography component="h1" variant="h4" fontWeight="bold" color="text.primary">
                        تسجيل الدخول
                    </Typography>
                    <Typography color="text.primary" sx={{ mt: 1 }}>
                        أو{' '}
                        <MuiLink
                            component="button"
                            variant="body2"
                            onClick={() => navigate('/signup')}
                            sx={{ fontWeight: 500 }}
                        >
                            قم بإنشاء حساب جديد
                        </MuiLink>
                    </Typography>
                    <Box component="form" onSubmit={handleLogin} sx={{ mt: 3, width: '100%' }}>
                        <TextField
                            margin="dense" // <-- UPDATED
                            size="small"   // <-- UPDATED
                            
                            fullWidth
                            id="email"
                            label="البريد الإلكتروني"
                            name="email"
                            autoComplete="email"
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <TextField
                            margin="dense" // <-- UPDATED
                            size="small"   // <-- UPDATED
                            
                            fullWidth
                            name="password"
                            label="كلمة المرور"
                            type="password"
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', my: 1 }}>
                            <FormControlLabel
                                control={<Checkbox value="remember" color="primary" size="small" />} // <-- UPDATED
                                label={<Typography variant="body2">تذكرني</Typography>} // <-- UPDATED
                            />
                            <MuiLink href="#" variant="body2">
                                هل نسيت كلمة المرور؟
                            </MuiLink>
                        </Box>
                        {error && (
                            <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                                {error}
                            </Alert>
                        )}
                        <LoadingButton
                            type="submit"
                            fullWidth
                            variant="contained"
                            loading={loading}
                            sx={{
                                py: 1.25, // <-- UPDATED
                                mt: 2,
                                fontWeight: 'bold',
                                backgroundColor: theme.palette.primary.main,
                                '&:hover': {
                                    backgroundColor: theme.palette.primary.dark,
                                }
                            }}
                        >
                            تسجيل الدخول
                        </LoadingButton>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default LoginPage;