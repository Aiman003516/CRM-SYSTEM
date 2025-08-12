// src/pages/LandingPage.tsx
import React from 'react'; // <-- UPDATED: Removed unused useState
import { useNavigate } from 'react-router-dom';

// --- MUI Imports ---
import {
    AppBar,
    Box,
    Button,
    Card,
    CardActions,
    CardContent,
    Container,
    IconButton,
    Link as MuiLink,
    TextField,
    Toolbar,
    Typography,
} from '@mui/material'; // <-- UPDATED: Removed unused useTheme
import MenuIcon from '@mui/icons-material/Menu';


const LandingPage: React.FC = () => {
    const navigate = useNavigate();

    // This function is required for the pricing buttons to work.
    const handleChoosePlan = (plan: string) => {
        navigate(`/signup?plan=${plan}`);
    };

    // Helper component for Nav Links to avoid repetition
    const NavLinkButton: React.FC<{ href: string, text: string }> = ({ href, text }) => (
        <MuiLink href={href} sx={{
            textDecoration: 'none',
            color: 'primary.contrastText',
            fontWeight: 500,
            '&:hover': { color: 'primary.light' }
        }}>
            {text}
        </MuiLink>
    );

    return (
        <Box sx={{ bgcolor: 'background.default', color: 'text.primary' }}>
            <AppBar position="sticky" sx={{ bgcolor: 'primary.dark' }}>
                <Container maxWidth="lg">
                    <Toolbar disableGutters>
                        <Typography variant="h4" fontWeight="bold" sx={{ flexGrow: { xs: 1, md: 0 }, mr: { md: 4 } }}>
                            دفاتر
                        </Typography>
                        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 4, flexGrow: 1, justifyContent: 'center' }}>
                            <NavLinkButton href="#features" text="المميزات" />
                            <NavLinkButton href="#pricing" text="الأسعار" />
                            <NavLinkButton href="#about" text="من نحن" />
                            <NavLinkButton href="#contact" text="اتصل بنا" />
                        </Box>
                        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2 }}>
                            <Button variant="contained" onClick={() => navigate('/login')} sx={{ bgcolor: 'primary.main' }}>تسجيل الدخول</Button>
                            <Button variant="contained" onClick={() => navigate('/signup')} sx={{ bgcolor: 'primary.light', color: 'primary.dark', '&:hover': { bgcolor: '#c3e0db' } }}>التسجيل</Button>
                        </Box>
                        <IconButton sx={{ display: { xs: 'flex', md: 'none' }, color: 'white' }}>
                            <MenuIcon />
                        </IconButton>
                    </Toolbar>
                </Container>
            </AppBar>

            <main>
                {/* --- Hero Section --- */}
                <Box sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', py: 12, textAlign: 'center' }}>
                    <Container maxWidth="md">
                        <Typography variant="h2" component="h1" fontWeight="bold" gutterBottom>
                            منصة الإدارة المتكاملة
                        </Typography>
                        <Typography variant="h5" component="p" color="primary.light" sx={{ mb: 4 }}>
                            أتمتة عملياتك الإدارية بأدوات متقدمة لضمان الكفاءة وزيادة الإنتاجية. ابدأ اليوم!
                        </Typography>
                        <Button
                            variant="contained"
                            size="large"
                            onClick={() => navigate('/signup')}
                            sx={{
                                bgcolor: 'primary.dark',
                                color: 'primary.light',
                                fontWeight: 'bold',
                                py: 1.5,
                                px: 5,
                                border: 2,
                                borderColor: 'primary.light',
                                '&:hover': { bgcolor: 'primary.light', color: 'primary.dark' }
                            }}
                        >
                            ابدأ مجانًا اليوم
                        </Button>
                    </Container>
                </Box>

                {/* --- Features Section --- */}
                <Box id="features" sx={{ py: 10 }}>
                    <Container maxWidth="lg">
                        <Typography variant="h3" fontWeight="bold" textAlign="center" gutterBottom>
                            نظام مصمم لنمو أعمالك
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, mt: 4, justifyContent: 'center' }}>
                            <Box sx={{ width: { xs: '100%', sm: '45%', md: '22%' } }}>
                                <Card sx={{ height: '100%', textAlign: 'right' }}>
                                    <CardContent>
                                        <Typography variant="h1">📈</Typography>
                                        <Typography variant="h5" fontWeight="600" gutterBottom>تقارير ذكية ورؤى عميقة</Typography>
                                        <Typography color="text.secondary">حوّل بياناتك إلى قرارات استراتيجية. أنشئ تقارير مخصصة باستخدام الذكاء الاصطناعي واكتشف فرص النمو المخفية.</Typography>
                                    </CardContent>
                                </Card>
                            </Box>
                            <Box sx={{ width: { xs: '100%', sm: '45%', md: '22%' } }}>
                                <Card sx={{ height: '100%', textAlign: 'right' }}>
                                    <CardContent>
                                        <Typography variant="h1">⚙️</Typography>
                                        <Typography variant="h5" fontWeight="600" gutterBottom>أتمتة المهام والعمليات</Typography>
                                        <Typography color="text.secondary">تخلص من الأعمال الروتينية. قم بأتمتة المهام المتكررة وتعيينها للموظفين بسهولة، مما يمنح فريقك وقتاً أكثر للتركيز على العملاء.</Typography>
                                    </CardContent>
                                </Card>
                            </Box>
                             <Box sx={{ width: { xs: '100%', sm: '45%', md: '22%' } }}>
                                <Card sx={{ height: '100%', textAlign: 'right' }}>
                                    <CardContent>
                                        <Typography variant="h1">👥</Typography>
                                        <Typography variant="h5" fontWeight="600" gutterBottom>إدارة متكاملة للعملاء</Typography>
                                        <Typography color="text.secondary">نظّم كل ما يتعلق بعملائك في مكان واحد. من معلومات الاتصال والمهام إلى الخدمات والعقود، احصل على رؤية كاملة لكل عميل.</Typography>
                                    </CardContent>
                                </Card>
                            </Box>
                             <Box sx={{ width: { xs: '100%', sm: '45%', md: '22%' } }}>
                                <Card sx={{ height: '100%', textAlign: 'right' }}>
                                    <CardContent>
                                        <Typography variant="h1">🛡️</Typography>
                                        <Typography variant="h5" fontWeight="600" gutterBottom>صلاحيات دقيقة وأمان تام</Typography>
                                        <Typography color="text.secondary">تحكم فيمن يرى ماذا. أنشئ أدواراً بصلاحيات مخصصة لكل موظف، واحمِ بياناتك بأعلى معايير الأمان الموثوقة.</Typography>
                                    </CardContent>
                                </Card>
                            </Box>
                        </Box>
                    </Container>
                </Box>

                {/* --- Pricing Section --- */}
                <Box id="pricing" sx={{ py: 10, bgcolor: 'background.paper' }}>
                    <Container maxWidth="lg">
                        <Typography variant="h3" fontWeight="bold" textAlign="center">اختر الخطة التي تناسبك</Typography>
                        <Typography variant="h6" textAlign="center" color="text.secondary" sx={{ mt: 2, mb: 6 }}>خطط أسعار مرنة ومصممة لتلبية احتياجات الشركات بجميع أحجامها.</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
                            <Box sx={{ width: { xs: '100%', sm: '80%', md: '30%' } }}>
                                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                                    <CardContent sx={{ textAlign: 'center', flexGrow: 1 }}>
                                        <Typography variant="h5" fontWeight="600">الأساسية</Typography>
                                        <Typography variant="h3" fontWeight="bold" my={2}>$29<Typography variant="body1" component="span">/شهريًا</Typography></Typography>
                                        <Box component="ul" sx={{ listStyle: 'none', p: 0, '& li': { mb: 1 } }}>
                                            <li>✔ إدارة العملاء</li><li>✔ حتى 5 مستخدمين</li><li>✔ إدارة المهام</li><li>✔ دعم عبر البريد الإلكتروني</li>
                                        </Box>
                                    </CardContent>
                                    <CardActions>
                                        <Button fullWidth variant="outlined" onClick={() => handleChoosePlan('basic')}>اختر الخطة الأساسية</Button>
                                    </CardActions>
                                </Card>
                            </Box>
                            <Box sx={{ width: { xs: '100%', sm: '80%', md: '30%' } }}>
                                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', border: 2, borderColor: 'primary.main' }}>
                                    <CardContent sx={{ textAlign: 'center', flexGrow: 1 }}>
                                        <Typography variant="h5" fontWeight="600">الاحترافية</Typography>
                                        <Typography variant="h3" fontWeight="bold" color="primary.main" my={2}>$79<Typography variant="body1" component="span">/شهريًا</Typography></Typography>
                                        <Box component="ul" sx={{ listStyle: 'none', p: 0, '& li': { mb: 1 } }}>
                                            <li>✔ كل مميزات الخطة الأساسية</li><li>✔ حتى 20 مستخدم</li><li>✔ تقارير وتحليلات متقدمة</li><li>✔ إدارة الأدوار والصلاحيات</li>
                                        </Box>
                                    </CardContent>
                                    <CardActions>
                                        <Button fullWidth variant="contained" onClick={() => handleChoosePlan('pro')}>اختر الخطة الاحترافية</Button>
                                    </CardActions>
                                </Card>
                            </Box>
                            <Box sx={{ width: { xs: '100%', sm: '80%', md: '30%' } }}>
                                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                                    <CardContent sx={{ textAlign: 'center', flexGrow: 1 }}>
                                        <Typography variant="h5" fontWeight="600">المميزة</Typography>
                                        <Typography variant="h3" fontWeight="bold" my={2}>$149<Typography variant="body1" component="span">/شهريًا</Typography></Typography>
                                        <Box component="ul" sx={{ listStyle: 'none', p: 0, '& li': { mb: 1 } }}>
                                            <li>✔ كل مميزات الخطة الاحترافية</li><li>✔ عدد مستخدمين غير محدود</li><li>✔ دعم فني مخصص (24/7)</li><li>✔ واجهة برمجية (API)</li>
                                        </Box>
                                    </CardContent>
                                    <CardActions>
                                        <Button fullWidth variant="outlined" onClick={() => handleChoosePlan('premium')}>اختر الخطة المميزة</Button>
                                    </CardActions>
                                </Card>
                            </Box>
                        </Box>
                    </Container>
                </Box>
                
                <Box id="about" sx={{ py: 10 }}>
                    <Container maxWidth="md" sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" fontWeight="bold" gutterBottom>من نحن</Typography>
                        <Typography variant="h6" color="text.secondary">
                            نحن في "دفاتر" نؤمن بأن التكنولوجيا هي المفتاح لتمكين الشركات من تحقيق أقصى إمكاناتها. مهمتنا هي توفير حلول برمجية مبتكرة وسهلة الاستخدام تساعدك على تبسيط عملياتك، تعزيز علاقاتك مع العملاء، واتخاذ قرارات أكثر ذكاءً لضمان نمو مستدام ونجاح باهر.
                        </Typography>
                    </Container>
                </Box>

                <Box id="contact" sx={{ py: 10, bgcolor: 'background.paper' }}>
                    <Container maxWidth="sm">
                        <Typography variant="h3" fontWeight="bold" textAlign="center" gutterBottom>اتصل بنا</Typography>
                        <Typography textAlign="center" color="text.secondary" sx={{ mb: 4 }}>
                            هل لديك استفسار؟ فريقنا جاهز لمساعدتك.
                        </Typography>
                        {/* --- UPDATED: Replaced Grid with Box for layout --- */}
                        <Box component="form" noValidate autoComplete="off" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                            <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
                                <TextField fullWidth label="الاسم" name="name" required InputLabelProps={{ required: false }} />
                            </Box>
                            <Box sx={{ width: { xs: '100%', sm: 'calc(50% - 8px)' } }}>
                                <TextField fullWidth label="البريد الإلكتروني" name="email" type="email" required InputLabelProps={{ required: false }} />
                            </Box>
                            <Box sx={{ width: '100%' }}>
                                <TextField fullWidth label="رسالتك" name="message" multiline rows={4} required InputLabelProps={{ required: false }} />
                            </Box>
                            <Box sx={{ width: '100%', textAlign: 'center', mt: 2 }}>
                                <Button type="submit" variant="contained" size="large">إرسال الرسالة</Button>
                            </Box>
                        </Box>
                    </Container>
                </Box>

            </main>

            <Box component="footer" sx={{ bgcolor: 'primary.dark', color: 'primary.contrastText', py: 4, textAlign: 'center' }}>
                <Container maxWidth="lg">
                    <Typography variant="body2">&copy; 2025 PlatformCo. جميع الحقوق محفوظة.</Typography>
                </Container>
            </Box>
        </Box>
    );
};

export default LandingPage;