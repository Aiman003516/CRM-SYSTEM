// src/pages/LandingPage.tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext'; // Import useAuth

// Remove the interface as prop is no longer passed
// interface LandingPageProps {
//     setCurrentView: (view: string) => void;
// }

const LandingPage: React.FC = () => { // Removed LandingPageProps from here
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { setCurrentView } = useAuth(); // Get setCurrentView from context

    // Close mobile menu when a nav link is clicked or window resized
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768 && isMobileMenuOpen) { // md breakpoint in Tailwind
                setIsMobileMenuOpen(false);
            }
        };

        const navLinksElement = document.getElementById('navLinks');
        if (navLinksElement) {
            // Note: querySelectorAll returns a NodeListOf<Element>, convert to Array for forEach on older browsers if necessary
            const navAnchors = Array.from(navLinksElement.querySelectorAll('a[href^="#"]'));
            const handleNavLinkClick = (e: Event) => {
                if (window.innerWidth < 768) {
                    setIsMobileMenuOpen(false);
                }
            };

            navAnchors.forEach(anchor => {
                anchor.addEventListener('click', handleNavLinkClick);
            });

            window.addEventListener('resize', handleResize);

            // Cleanup function for useEffect
            return () => {
                navAnchors.forEach(anchor => {
                    anchor.removeEventListener('click', handleNavLinkClick);
                });
                window.removeEventListener('resize', handleResize);
            };
        }
    }, [isMobileMenuOpen]);


    return (
        // IMPORTANT: Replaced <body> with <div>. React components render inside the #root div.
        <div className="antialiased bg-primary-light text-text-dark flex flex-col min-h-screen font-tajawal">
            <header className="bg-primary-dark shadow-md py-4 sticky top-0 z-50">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl flex items-center justify-between">
                    <h1 className="text-3xl font-bold text-text-light md:ml-8">دفاتر</h1>

                    {/* Desktop Navigation Links (Hidden on mobile, flex on md and up) */}
                    <div className="hidden md:flex md:items-center md:flex-grow md:justify-center">
                        <ul className="flex flex-row md:space-x-6 md:space-x-reverse text-center md:text-right w-full md:w-auto">
                            <li><a href="#features" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">المميزات</a></li>
                            <li><a href="#pricing" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">الأسعار</a></li>
                            <li><a href="#about" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">من نحن</a></li>
                            <li><a href="#contact" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">اتصل بنا</a></li>
                        </ul>
                    </div>

                    {/* Desktop Auth Buttons (Hidden on mobile, flex on md and up, with gap-x-4) */}
                    {/* Using gap-x-4 for consistent horizontal spacing between buttons */}
                    <div className="auth-buttons-desktop hidden md:flex items-center gap-x-4">
                        <button type="button" onClick={() => setCurrentView('login')} className="px-4 py-2 rounded-md font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300">تسجيل الدخول</button>
                        <button type="button" onClick={() => setCurrentView('signup')} className="px-4 py-2 rounded-md font-semibold bg-primary-light text-primary-dark hover:bg-primary-light-hover transition duration-300">التسجيل</button>
                    </div>

                    {/* Mobile Menu Toggle button (Visible only on mobile, hidden on md and up) */}
                    <button className="menu-toggle md:hidden text-text-light hover:text-primary-light focus:outline-none focus:ring-2 focus:ring-primary-light rounded-lg p-2" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label="Toggle navigation" aria-expanded={isMobileMenuOpen}>
                        {/* Hamburger icon (shown when menu is closed) */}
                        <svg className={`w-6 h-6 ${isMobileMenuOpen ? 'hidden' : 'block'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                        {/* Close icon (shown when menu is open) */}
                        <svg className={`w-6 h-6 ${isMobileMenuOpen ? 'block' : 'hidden'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                {/* Mobile Collapsible Navigation (Hidden on desktop, flex/hidden on mobile via state) */}
                <nav id="navLinks" className={`
                    ${isMobileMenuOpen ? 'flex' : 'hidden'}
                    md:hidden flex-col items-center w-full absolute
                    top-full left-0 right-0
                    bg-primary-dark shadow-lg p-6 z-40
                    transition-all duration-300 ease-in-out
                `}>
                    <ul className="flex flex-col text-center w-full space-y-2 mb-6">
                        <li><a href="#features" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">المميزات</a></li>
                        <li><a href="#pricing" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">الأسعار</a></li>
                        <li><a href="#about" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">من نحن</a></li>
                        <li><a href="#contact" className="block py-2 px-3 text-text-light hover:text-primary-light font-medium rounded-md transition-colors">اتصل بنا</a></li>
                    </ul>
                    {/* Mobile Auth Buttons - only show on screens smaller than md within the mobile menu */}
                    <div className="auth-buttons-mobile w-full pt-6 border-t border-primary-medium space-y-3 flex flex-col">
                        <button type="button" onClick={() => setCurrentView('login')} className="block w-full px-5 py-2.5 rounded-lg font-semibold bg-primary-medium text-text-light hover:bg-primary-medium-hover transition duration-300 text-center">تسجيل الدخول</button>
                        <button type="button" onClick={() => setCurrentView('signup')} className="block w-full px-5 py-2.5 rounded-lg font-semibold bg-primary-light text-primary-dark hover:bg-primary-light-hover transition duration-300 text-center">التسجيل</button>
                    </div>
                </nav>
            </header>

            <main className="flex-grow">
                <section className="hero bg-primary-medium text-text-light py-20 text-center">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h2 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight text-primary-light">منصة الإدارة المتكاملة</h2>
                        <p className="text-lg sm:text-xl mb-8 max-w-3xl mx-auto">أتمتة عملياتك الإدارية بأدوات متقدمة لضمان الكفاءة وزيادة الإنتاجية. ابدأ اليوم!</p>
                        <button type="button" onClick={() => setCurrentView('signup')} className="cta-button inline-block bg-primary-dark text-primary-light font-bold py-3 px-8 rounded-lg shadow-lg hover:bg-primary-light hover:text-primary-dark transition duration-300 border-2 border-primary-light hover:border-primary-dark">ابدأ مجانًا اليوم</button>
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

                <section id="pricing" className="py-16 bg-white">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h3 className="text-3xl font-bold text-center mb-12 text-primary-dark">خطط الأسعار</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="pricing-card border border-primary-light rounded-xl shadow-lg p-8 text-center flex flex-col bg-primary-light transform hover:shadow-[0_4px_6px_rgba(70,115,115,0.3)] hover:scale-105 transition-all duration-300">
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2">الخطة الأساسية</h4>
                                <p className="text-4xl font-bold text-primary-medium mb-4">$10<span className="text-base font-normal text-text-dark">/شهريًا</span></p>
                                <ul className="space-y-3 text-text-dark mb-8 flex-grow text-right">
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة أساسية 1</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة أساسية 2</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة أساسية 3</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                </ul>
                                <button type="button" className="w-full mt-auto bg-primary-medium text-text-light font-semibold py-3 px-6 rounded-lg hover:bg-primary-medium-hover transition duration-300">اختر الخطة</button>
                            </div>

                            <div className="pricing-card border-2 border-primary-dark rounded-xl shadow-2xl p-8 text-center flex flex-col bg-white relative transform hover:scale-105 transition-all duration-300">
                                <span className="absolute top-0 right-1/2 transform translate-x-1/2 -translate-y-1/2 bg-primary-dark text-text-light text-xs font-semibold px-3 py-1 rounded-full uppercase">الأكثر شيوعًا</span>
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2 mt-3">الخطة الاحترافية</h4>
                                <p className="text-4xl font-bold text-primary-dark mb-4">$25<span className="text-base font-normal text-text-dark">/شهريًا</span></p>
                                <ul className="space-y-3 text-text-dark mb-8 flex-grow text-right">
                                    <li className="flex items-center justify-end"><span className="ml-2">جميع الميزات الأساسية</span><svg className="w-5 h-5 text-primary-dark mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة احترافية 1</span><svg className="w-5 h-5 text-primary-dark mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة احترافية 2</span><svg className="w-5 h-5 text-primary-dark mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">دعم ذو أولوية</span><svg className="w-5 h-5 text-primary-dark mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                </ul>
                                <button type="button" className="w-full mt-auto bg-primary-dark text-text-light font-semibold py-3 px-6 rounded-lg hover:bg-opacity-90 transition duration-300">اختر الخطة</button>
                            </div>

                            <div className="pricing-card border border-primary-light rounded-xl shadow-lg p-8 text-center flex flex-col bg-primary-light transform hover:scale-105 transition-all duration-300">
                                <h4 className="text-2xl font-semibold text-primary-dark mb-2">الخطة المتقدمة</h4>
                                <p className="text-4xl font-bold text-primary-medium mb-4">$45<span className="text-base font-normal text-text-dark">/شهريًا</span></p>
                                <ul className="space-y-3 text-text-dark mb-8 flex-grow text-right">
                                    <li className="flex items-center justify-end"><span className="ml-2">جميع الميزات الاحترافية</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة متقدمة 1</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">ميزة متقدمة 2</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                    <li className="flex items-center justify-end"><span className="ml-2">دعم مخصص 24/7</span><svg className="w-5 h-5 text-primary-medium mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path></svg></li>
                                </ul>
                                <button type="button" className="w-full mt-auto bg-primary-medium text-text-light font-semibold py-3 px-6 rounded-lg hover:bg-primary-medium-hover transition duration-300">اختر الخطة</button>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="about" className="py-16 bg-primary-light">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h3 className="text-3xl font-bold text-center mb-12 text-primary-dark">من نحن</h3>
                        <div className="grid md:grid-cols-2 gap-12 items-center">
                            <div className="text-right">
                                <h4 className="text-2xl font-semibold text-primary-dark mb-4">مهمتنا</h4>
                                <p className="text-text-dark mb-6 leading-relaxed">
                                    نسعى في "دفاتر" لتمكين الشركات والمؤسسات من خلال توفير حلول إدارية مبتكرة ومتكاملة تسهم في تبسيط العمليات وتعزيز الكفاءة. نهدف إلى أن نكون الشريك التقني الموثوق الذي يساعد عملائنا على تحقيق النمو والنجاح المستدام.
                                </p>
                                <h4 className="text-2xl font-semibold text-primary-dark mb-4">رؤيتنا</h4>
                                <p className="text-text-dark leading-relaxed">
                                    أن نصبح الرواد في مجال توفير منصات الإدارة الذكية والمتكاملة في المنطقة، من خلال الابتكار المستمر وتقديم قيمة استثنائية لعملائنا ومجتمعاتنا.
                                </p>
                            </div>
                            <div>
                                <img src="https://via.placeholder.com/600x400/D2E8E3/0F3D3E?text=فريقنا+المبدع" alt="فريق دفاتر" className="rounded-xl shadow-lg w-full h-auto object-cover"></img>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="contact" className="py-16 bg-white">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                        <h3 className="text-3xl font-bold text-center mb-12 text-primary-dark">اتصل بنا</h3>
                        <div className="max-w-3xl mx-auto bg-primary-light p-8 sm:p-10 rounded-xl shadow-xl">
                            <form action="#" method="POST" className="space-y-6">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-primary-dark text-right">الاسم الكامل</label>
                                    <input type="text" name="name" id="name" autoComplete="name" required className="mt-1 block w-full px-4 py-2.5 border border-primary-medium rounded-md shadow-sm focus:ring-primary-dark focus:border-primary-dark sm:text-sm text-right" placeholder="اسمك الكامل"/>
                                </div>
                                <div>
                                    <label htmlFor="email" className="block text-sm font-medium text-primary-dark text-right">البريد الإلكتروني</label>
                                    <input type="email" name="email" id="email" autoComplete="email" required className="mt-1 block w-full px-4 py-2.5 border border-primary-medium rounded-md shadow-sm focus:ring-primary-dark focus:border-primary-dark sm:text-sm text-right" placeholder="you@example.com"/>
                                </div>
                                <div>
                                    <label htmlFor="subject" className="block text-sm font-medium text-primary-dark text-right">الموضوع</label>
                                    <input type="text" name="subject" id="subject" required className="mt-1 block w-full px-4 py-2.5 border border-primary-medium rounded-md shadow-sm focus:ring-primary-dark focus:border-primary-dark sm:text-sm text-right" placeholder="موضوع رسالتك"/>
                                </div>
                                <div>
                                    <label htmlFor="message" className="block text-sm font-medium text-primary-dark text-right">الرسالة</label>
                                    <textarea id="message" name="message" rows={5} required className="mt-1 block w-full px-4 py-2.5 border border-primary-medium rounded-md shadow-sm focus:ring-primary-dark focus:border-primary-dark sm:text-sm text-right" placeholder="اكتب رسالتك هنا..."></textarea>
                                </div>
                                <div>
                                    <button type="submit" className="w-full flex justify-center py-3 px-6 border border-transparent rounded-lg shadow-sm text-base font-medium text-text-light bg-primary-dark hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-dark transition-colors">
                                        إرسال الرسالة
                                    </button>
                                </div>
                            </form>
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