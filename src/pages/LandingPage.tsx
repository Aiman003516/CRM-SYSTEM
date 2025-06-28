// src/pages/LandingPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage: React.FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const navigate = useNavigate();

    // This function is required for the pricing buttons to work.
    // It navigates to the signup page with the selected plan.
    const handleChoosePlan = (plan: string) => {
        navigate(`/signup?plan=${plan}`);
    };

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768 && isMobileMenuOpen) {
                setIsMobileMenuOpen(false);
            }
        };

        const navLinksElement = document.getElementById('navLinks');
        if (navLinksElement) {
            const navAnchors = Array.from(navLinksElement.querySelectorAll('a[href^="#"]'));
            const handleNavLinkClick = () => {
                if (window.innerWidth < 768) {
                    setIsMobileMenuOpen(false);
                }
            };

            navAnchors.forEach(anchor => anchor.addEventListener('click', handleNavLinkClick));
            window.addEventListener('resize', handleResize);

            return () => {
                navAnchors.forEach(anchor => anchor.removeEventListener('click', handleNavLinkClick));
                window.removeEventListener('resize', handleResize);
            };
        }
    }, [isMobileMenuOpen]);

    return (
        <div className="antialiased bg-primary-light text-text-dark flex flex-col min-h-screen font-tajawal">
            <header className="bg-primary-dark shadow-md py-4 sticky top-0 z-50">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl flex items-center justify-between">
                    <h1 className="text-3xl font-bold text-text-light md:ml-8">دفاتر</h1>
                    <div className="hidden md:flex md:items-center md:flex-grow md:justify-center">
                        <ul className="flex flex-row md:space-x-6 md:space-x-reverse text-center md:text-right w-full md:w-auto">
                            <li><a href="#features" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">المميزات</a></li>
                            <li><a href="#pricing" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">الأسعار</a></li>
                            <li><a href="#about" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">من نحن</a></li>
                            <li><a href="#contact" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">اتصل بنا</a></li>
                        </ul>
                    </div>
                    <div className="auth-buttons-desktop hidden md:flex items-center gap-x-4">
                        <button type="button" onClick={() => navigate('/login')} className="px-4 py-2 rounded-md font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300">تسجيل الدخول</button>
                        <button type="button" onClick={() => navigate('/signup')} className="px-4 py-2 rounded-md font-semibold bg-primary-light text-primary-dark hover:bg-primary-light-hover transition duration-300">التسجيل</button>
                    </div>
                    <button className="menu-toggle md:hidden text-text-light hover:text-primary-light focus:outline-none focus:ring-2 focus:ring-primary-light rounded-lg p-2" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label="Toggle navigation" aria-expanded={isMobileMenuOpen}>
                        <svg className={`w-6 h-6 ${isMobileMenuOpen ? 'hidden' : 'block'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                        <svg className={`w-6 h-6 ${isMobileMenuOpen ? 'block' : 'hidden'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                <nav id="navLinks" className={` ${isMobileMenuOpen ? 'flex' : 'hidden'} md:hidden flex-col items-center w-full absolute top-full left-0 right-0 bg-primary-dark shadow-lg p-6 z-40 transition-all duration-300 ease-in-out`}>
                    <ul className="flex flex-col text-center w-full space-y-2 mb-6">
                        <li><a href="#features" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">المميزات</a></li>
                        <li><a href="#pricing" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">الأسعار</a></li>
                        <li><a href="#about" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">من نحن</a></li>
                        <li><a href="#contact" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">اتصل بنا</a></li>
                    </ul>
                    <div className="auth-buttons-mobile w-full pt-6 border-t border-primary-medium space-y-3 flex flex-col">
                        <button type="button" onClick={() => navigate('/login')} className="block w-full px-5 py-2.5 rounded-lg font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300 text-center">تسجيل الدخول</button>
                        <button type="button" onClick={() => navigate('/signup')} className="block w-full px-5 py-2.5 rounded-lg font-semibold bg-primary-light text-primary-dark hover:bg-primary-light-hover transition duration-300 text-center">التسجيل</button>
                    </div>
                </nav>
            </header>
            <main className="flex-grow">
                <section className="hero bg-primary-medium text-text-light py-20 text-center">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h2 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight text-primary-light">منصة الإدارة المتكاملة</h2>
                        <p className="text-lg sm:text-xl mb-8 max-w-3xl mx-auto">أتمتة عملياتك الإدارية بأدوات متقدمة لضمان الكفاءة وزيادة الإنتاجية. ابدأ اليوم!</p>
                        <button type="button" onClick={() => navigate('/signup')} className="cta-button inline-block bg-primary-dark text-primary-light font-bold py-3 px-8 rounded-lg shadow-lg hover:bg-primary-light hover:text-primary-dark transition duration-300 border-2 border-primary-light hover:border-primary-dark">ابدأ مجانًا اليوم</button>
                    </div>
                </section>
                
                 <section id="features" className="features py-16 bg-primary-light">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h3 className="text-3xl font-bold text-center mb-12 text-primary-dark">ميزات المنصة</h3>
                        <div className="features-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                            <div className="feature-item bg-white p-6 rounded-xl shadow-lg text-right transform hover:scale-105 transition duration-300 flex flex-col">
                                <div className="icon text-5xl mb-4 text-primary-medium">📊</div>
                                <h4 className="text-xl font-semibold mb-2 text-primary-dark">تحليلات متقدمة</h4>
                                <p className="text-text-dark flex-grow">احصل على رؤى قيمة لبياناتك باستخدام أدوات التحليلات الشاملة والتقارير المخصصة لدينا.</p>
                            </div>
                            <div className="feature-item bg-white p-6 rounded-xl shadow-lg text-right transform hover:scale-105 transition duration-300 flex flex-col">
                                <div className="icon text-5xl mb-4 text-primary-medium">⚙️</div>
                                <h4 className="text-xl font-semibold mb-2 text-primary-dark">أتمتة سير العمل</h4>
                                <p className="text-text-dark flex-grow">بسّط عملياتك وقلل العمل اليدوي عن طريق أتمتة المهام المتكررة والموافقات.</p>
                            </div>
                            <div className="feature-item bg-white p-6 rounded-xl shadow-lg text-right transform hover:scale-105 transition duration-300 flex flex-col">
                                <div className="icon text-5xl mb-4 text-primary-medium">📄</div>
                                <h4 className="text-xl font-semibold mb-2 text-primary-dark">قوالب قابلة للتخصيص</h4>
                                <p className="text-text-dark flex-grow">صمم المنصة لتلبية احتياجاتك الخاصة بقوالب مرنة ووحدات قابلة للتكوين.</p>
                            </div>
                            <div className="feature-item bg-white p-6 rounded-xl shadow-lg text-right transform hover:scale-105 transition duration-300 flex flex-col">
                                <div className="icon text-5xl mb-4 text-primary-medium">🔒</div>
                                <h4 className="text-xl font-semibold mb-2 text-primary-dark">آمنة وموثوقة</h4>
                                <p className="text-text-dark flex-grow">بياناتك محمية بأعلى تدابير الأمان، مما يضمن الموثوقية وراحة البال.</p>
                            </div>
                        </div>
                    </div>
                </section>
                
                {/* --- NEW PRICING SECTION ADDED HERE --- */}
                <section id="pricing" className="py-16 bg-white">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h3 className="text-3xl font-bold text-center mb-4 text-primary-dark">اختر الخطة التي تناسبك</h3>
                        <p className="text-lg text-center text-gray-600 mb-12 max-w-2xl mx-auto">
                            خطط أسعار مرنة ومصممة لتلبية احتياجات الشركات بجميع أحجامها.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                            
                            {/* Plan 1: Basic */}
                            <div className="pricing-card border border-gray-200 rounded-lg p-8 flex flex-col text-center shadow-lg">
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2">الأساسية</h4>
                                <p className="text-4xl font-bold text-primary-dark mb-4">$29<span className="text-lg font-normal text-gray-500">/شهريًا</span></p>
                                <ul className="space-y-3 text-right mb-8 flex-grow">
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>إدارة العملاء</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>حتى 5 مستخدمين</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>إدارة المهام</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>دعم عبر البريد الإلكتروني</li>
                                </ul>
                                <button onClick={() => handleChoosePlan('basic')} className="w-full bg-primary-light text-primary-dark font-bold py-3 px-6 rounded-lg hover:bg-primary-light-hover transition-colors">
                                    اختر الخطة الأساسية
                                </button>
                            </div>

                            {/* Plan 2: Pro (Recommended) */}
                            <div className="pricing-card border-2 border-primary-medium rounded-lg p-8 flex flex-col text-center shadow-2xl relative">
                                <span className="absolute top-0 -translate-y-1/2 bg-primary-medium text-white text-xs font-bold px-3 py-1 rounded-full left-1/2 -translate-x-1/2">
                                    الأكثر شيوعًا
                                </span>
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2">الاحترافية</h4>
                                <p className="text-4xl font-bold text-primary-dark mb-4">$79<span className="text-lg font-normal text-gray-500">/شهريًا</span></p>
                                <ul className="space-y-3 text-right mb-8 flex-grow">
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>كل مميزات الخطة الأساسية</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>حتى 20 مستخدم</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>تقارير وتحليلات متقدمة</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>إدارة الأدوار والصلاحيات</li>
                                </ul>
                                <button onClick={() => handleChoosePlan('pro')} className="w-full bg-primary-medium text-white font-bold py-3 px-6 rounded-lg hover:bg-primary-medium-hover transition-colors">
                                    اختر الخطة الاحترافية
                                </button>
                            </div>

                            {/* Plan 3: Premium */}
                            <div className="pricing-card border border-gray-200 rounded-lg p-8 flex flex-col text-center shadow-lg">
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2">المميزة</h4>
                                <p className="text-4xl font-bold text-primary-dark mb-4">$149<span className="text-lg font-normal text-gray-500">/شهريًا</span></p>
                                <ul className="space-y-3 text-right mb-8 flex-grow">
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>كل مميزات الخطة الاحترافية</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>عدد مستخدمين غير محدود</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>دعم فني مخصص (24/7)</li>
                                    <li className="flex items-center"><span className="text-green-500 ml-2">✔</span>واجهة برمجية (API)</li>
                                </ul>
                                <button onClick={() => handleChoosePlan('premium')} className="w-full bg-primary-light text-primary-dark font-bold py-3 px-6 rounded-lg hover:bg-primary-light-hover transition-colors">
                                    اختر الخطة المميزة
                                </button>
                            </div>

                        </div>
                    </div>
                </section>
            </main>
            <footer className="bg-primary-dark text-primary-light py-8 text-center mt-auto">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                    <p className="text-sm">&copy; 2025 PlatformCo. جميع الحقوق محفوظة.</p>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;