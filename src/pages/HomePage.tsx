import React, { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto'; // Import Chart.js

const HomePage: React.FC = () => {
    const [currentPage, setCurrentPage] = useState<string>('dashboard');
    const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
    const chartInstances = useRef<Chart[]>([]); // To store chart instances for cleanup

    // Chart Data
    const salesData = {
        labels: ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو'],
        datasets: [{
            label: 'إجمالي المبيعات',
            data: [12000, 19000, 30000, 18000, 25000, 22000],
            borderColor: 'rgb(15, 61, 62)', // primary-dark
            backgroundColor: 'rgba(15, 61, 62, 0.2)',
            fill: true,
            tension: 0.3
        }]
    };

    const categorySalesData = {
        labels: ['المنتجات أ', 'الخدمات ب', 'الاستشارات ج', 'التدريب د'],
        datasets: [{
            label: 'المبيعات حسب الفئة',
            data: [8000, 12000, 5000, 3000],
            backgroundColor: [
                'rgba(15, 61, 62, 0.7)', // primary-dark
                'rgba(70, 115, 115, 0.7)', // primary-medium
                'rgba(133, 183, 171, 0.7)', // primary-medium-hover
                'rgba(244, 247, 246, 0.7)' // dashboard-bg (lightest)
            ],
            borderColor: [
                'rgb(15, 61, 62)',
                'rgb(70, 115, 115)',
                'rgb(133, 183, 171)',
                'rgb(244, 247, 246)'
            ],
            borderWidth: 1
        }]
    };

    // Chart.js global font configuration for Arabic
    useEffect(() => {
        Chart.defaults.font.family = 'Tajawal, sans-serif';
        Chart.defaults.font.size = 12;
        // Optionally, set default direction for Chart.js if needed, though Tailwind's RTL handles most
        // Chart.defaults.plugins.tooltip.rtl = true; // For tooltips specifically
        // Chart.defaults.plugins.legend.rtl = true; // For legends specifically
    }, []);

    // Function to render content based on pageName
    const renderContent = () => {
        // Destroy existing charts before rendering new content
        chartInstances.current.forEach(chart => chart.destroy());
        chartInstances.current = [];

        switch (currentPage) {
            case 'dashboard':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">مرحباً بك في لوحة التحكم الخاصة بك. يمكنك استكشاف ملخص سريع لأداء أعمالك.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                                <h3 className="text-xl font-semibold text-primary-dark mb-2">إجمالي المبيعات</h3>
                                <p className="text-primary-dark text-4xl font-bold">$27,560</p>
                                <p className="text-gray-500 text-sm mt-2">بزيادة 12% عن الشهر الماضي</p>
                            </div>
                            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                                <h3 className="text-xl font-semibold text-primary-dark mb-2">العملاء الجدد</h3>
                                <p className="text-primary-dark text-4xl font-bold">15</p>
                                <p className="text-gray-500 text-sm mt-2">هذا الشهر</p>
                            </div>
                            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                                <h3 className="text-xl font-semibold text-primary-dark mb-2">الفواتير المفتوحة</h3>
                                <p className="text-primary-dark text-4xl font-bold">5</p>
                                <p className="text-gray-500 text-sm mt-2">بقيمة إجمالية 3,200 دولار</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                                <h3 className="text-xl font-semibold text-primary-dark mb-4">اتجاهات المبيعات (الخطية)</h3>
                                <div className="chart-container">
                                    <canvas id="salesTrendChart"></canvas>
                                </div>
                            </div>
                            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                                <h3 className="text-xl font-semibold text-primary-dark mb-4">المبيعات حسب الفئة (الشريطية)</h3>
                                <div className="chart-container">
                                    <canvas id="categorySalesChart"></canvas>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">الأنشطة الأخيرة</h2>
                            <ul className="space-y-3">
                                <li className="py-2 border-b border-gray-200 text-text-dark">تم تقديم طلب جديد من العميل أ <span className="text-sm text-gray-500 float-left">منذ ساعتين</span></li>
                                <li className="py-2 border-b border-gray-200 text-text-dark">تم دفع الفاتورة رقم #12345 <span className="text-sm text-gray-500 float-left">بالأمس</span></li>
                                <li className="py-2 border-b border-gray-200 text-text-dark">تمت جدولة متابعة العميل المحتمل ب <span className="text-sm text-gray-500 float-left">منذ 3 أيام</span></li>
                                <li className="py-2 text-text-dark">تم تحديث مخزون المنتج <span className="text-sm text-gray-500 float-left">الأسبوع الماضي</span></li>
                            </ul>
                        </div>
                    </>
                );
            case 'reports':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">هنا يمكنك العثور على تقارير مفصلة حول مختلف جوانب عملك.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('sales-report')}>
                                <span className="report-type-badge bg-report-sales text-report-sales-text">المبيعات</span>
                                <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">تقرير المبيعات الشهري</h3>
                                <p className="text-gray-700 mb-2">ملخص مفصل لإيرادات المبيعات والمنتجات الأكثر مبيعاً.</p>
                                <p className="report-date">تاريخ التحديث: 2024-06-25</p>
                            </div>
                            <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('users-report')}>
                                <span className="report-type-badge bg-report-users text-report-users-text">المستخدمون</span>
                                <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">تقرير نشاط المستخدمين</h3>
                                <p className="text-gray-700 mb-2">تتبع تسجيلات الدخول للمستخدمين والأنشطة الرئيسية.</p>
                                <p className="report-date">تاريخ التحديث: 2024-06-24</p>
                            </div>
                            <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('financial-report')}>
                                <span className="report-type-badge bg-report-financial text-report-financial-text">المالية</span>
                                <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">نظرة عامة مالية</h3>
                                <p className="text-gray-700 mb-2">عرض شامل للدخل والمصروفات والأرباح.</p>
                                <p className="report-date">تاريخ التحديث: 2024-06-20</p>
                            </div>
                        </div>
                        <div id="reportDetail" className="mt-8 bg-white rounded-lg shadow-lg p-6 border border-card-border hidden">
                            <h2 className="text-2xl font-bold text-primary-dark mb-4" id="reportDetailTitle"></h2>
                            <p className="text-lg text-gray-700" id="reportDetailContent"></p>
                        </div>
                    </>
                );
            case 'tasks':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">إدارة المهام وتتبع التقدم المحرز في المشروعات.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">قائمة المهام</h2>
                            <ul className="space-y-3">
                                <li className="py-2 border-b border-gray-200 text-text-dark">مهمة 1: إعداد تقرير الربع السنوي <span className="text-sm text-gray-500 float-left">الموعد النهائي: 2024-07-15</span></li>
                                <li className="py-2 border-b border-gray-200 text-text-dark">مهمة 2: مراجعة عقود العملاء الجدد <span className="text-sm text-gray-500 float-left">الحالة: قيد التقدم</span></li>
                                <li className="py-2 text-text-dark">مهمة 3: تحديث سياسات الخصوصية <span className="text-sm text-gray-500 float-left">الموعد النهائي: 2024-08-01</span></li>
                            </ul>
                        </div>
                    </>
                );
            case 'projects':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">تتبع المشاريع الحالية والمكتملة.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">نظرة عامة على المشاريع</h2>
                            <p className="text-text-dark">لا توجد مشاريع نشطة حالياً. يرجى إضافة مشروع جديد للبدء.</p>
                        </div>
                    </>
                );
            case 'templates':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">إدارة قوالب المستندات والتقارير.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">قوالب المستندات</h2>
                            <p className="text-text-dark">لا توجد قوالب متوفرة حالياً.</p>
                        </div>
                    </>
                );
            case 'clients':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">عرض وإدارة معلومات العملاء.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">قائمة العملاء</h2>
                            <ul className="space-y-3">
                                <li className="py-2 border-b border-gray-200 text-text-dark">العميل 1: شركة الأفق المشرق</li>
                                <li className="py-2 border-b border-gray-200 text-text-dark">العميل 2: مجموعة النور القابضة</li>
                                <li className="py-2 text-text-dark">العميل 3: مؤسسة الثقة التجارية</li>
                            </ul>
                        </div>
                    </>
                );
            case 'documents':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">إدارة المستندات الهامة.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">المستندات المحملة</h2>
                            <p className="text-text-dark">لا توجد مستندات محملة بعد.</p>
                        </div>
                    </>
                );
            case 'users':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">إدارة حسابات المستخدمين والأذونات.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">قائمة المستخدمين</h2>
                            <ul className="space-y-3">
                                <li className="py-2 border-b border-gray-200 text-text-dark">المستخدم 1: أحمد خالد (مدير)</li>
                                <li className="py-2 border-b border-gray-200 text-text-dark">المستخدم 2: سارة فهد (محاسب)</li>
                                <li className="py-2 text-text-dark">المستخدم 3: محمد علي (مندوب مبيعات)</li>
                            </ul>
                        </div>
                    </>
                );
            case 'settings':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">تخصيص إعدادات التطبيق.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">إعدادات النظام</h2>
                            <p className="text-text-dark">هذه الصفحة قيد التطوير.</p>
                        </div>
                    </>
                );
            case 'profile':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">عرض وتعديل معلومات ملفك الشخصي.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">معلومات الملف الشخصي</h2>
                            <p className="text-text-dark">الاسم: المدير</p>
                            <p className="text-text-dark">البريد الإلكتروني: manager@example.com</p>
                        </div>
                    </>
                );
            case 'account-settings':
                return (
                    <>
                        <p className="text-lg mb-6 text-gray-700">إدارة إعدادات حسابك.</p>
                        <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                            <h2 className="text-xl font-semibold text-primary-dark mb-4">إعدادات الحساب</h2>
                            <p className="text-text-dark">تغيير كلمة المرور، تحديث معلومات الاتصال.</p>
                        </div>
                    </>
                );
            default:
                return (
                    <p className="text-lg text-red-500 text-center">عذراً، الصفحة المطلوبة غير موجودة.</p>
                );
        }
    };

    const getPageTitle = (page: string) => {
        switch (page) {
            case 'dashboard': return 'الرئيسية';
            case 'reports': return 'التقارير';
            case 'tasks': return 'المهام';
            case 'projects': return 'المشاريع';
            case 'templates': return 'القوالب';
            case 'clients': return 'العملاء';
            case 'documents': return 'المستندات';
            case 'users': return 'المستخدمين';
            case 'settings': return 'الإعدادات';
            case 'profile': return 'الملف الشخصي';
            case 'account-settings': return 'إعدادات الحساب';
            default: return 'لوحة التحكم';
        }
    };

    const handleNavLinkClick = (e: React.MouseEvent, page: string) => {
        e.preventDefault();
        setCurrentPage(page);
    };

    const handleLogout = () => {
        alert('تم تسجيل الخروج بنجاح!');
        console.log('User logged out');
        setIsDropdownOpen(false);
    };

    const showReportDetail = (reportType: string) => {
        const detailTitleElement = document.getElementById('reportDetailTitle');
        const detailContentElement = document.getElementById('reportDetailContent');
        const reportDetailDiv = document.getElementById('reportDetail');

        let rTitle = '';
        let rContent = '';

        switch(reportType) {
            case 'sales-report':
                rTitle = 'تقرير المبيعات الشهري المفصل';
                rContent = 'يوضح هذا التقرير جميع معاملات المبيعات لشهر يونيو، بما في ذلك المنتجات الأكثر مبيعاً، الإيرادات الإجمالية، وتفاصيل العملاء. يهدف إلى تقديم نظرة شاملة عن أداء المبيعات.';
                break;
            case 'users-report':
                rTitle = 'تقرير نشاط المستخدمين';
                rContent = 'يسلط هذا التقرير الضوء على أنماط استخدام التطبيق من قبل المستخدمين، بما في ذلك عدد تسجيلات الدخول، الصفحات الأكثر زيارة، والمهام المنجزة. يساعد في فهم تفاعل المستخدمين وتحسين التجربة.';
                break;
            case 'financial-report':
                rTitle = 'تقرير النظرة العامة المالية';
                rContent = 'يقدم هذا التتقرير تحليلاً لأداء الشركة المالي، بما في ذلك بيان الدخل، الميزانية العمومية، وتدفقات النقد. يوفر رؤى رئيسية حول الصحة المالية للمؤسسة.';
                break;
            default:
                rTitle = 'تفاصيل التقرير';
                rContent = 'لا توجد تفاصيل لهذا التقرير.';
        }
        if (detailTitleElement) detailTitleElement.textContent = rTitle;
        if (detailContentElement) detailContentElement.textContent = rContent;
        if (reportDetailDiv) reportDetailDiv.classList.remove('hidden');
    };

    // Effect to render charts when on the dashboard page
    useEffect(() => {
        if (currentPage === 'dashboard') {
            const salesCtx = document.getElementById('salesTrendChart') as HTMLCanvasElement;
            const categoryCtx = document.getElementById('categorySalesChart') as HTMLCanvasElement;

            if (salesCtx) {
                const salesChart = new Chart(salesCtx, {
                    type: 'line',
                    data: salesData,
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            title: { display: false },
                            tooltip: {
                                bodyFont: { family: 'Tajawal' },
                                titleFont: { family: 'Tajawal' },
                                callbacks: {
                                    title: function(tooltipItems) {
                                        const label = tooltipItems[0].label;
                                        return label.length > 16 ? label.split(' ').join('\n') : label;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: { ticks: { font: { family: 'Tajawal' } } },
                            y: { ticks: { font: { family: 'Tajawal' } } }
                        }
                    }
                });
                chartInstances.current.push(salesChart);
            }

            if (categoryCtx) {
                const categoryChart = new Chart(categoryCtx, {
                    type: 'bar',
                    data: categorySalesData,
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            title: { display: false },
                            tooltip: {
                                bodyFont: { family: 'Tajawal' },
                                titleFont: { family: 'Tajawal' },
                                callbacks: {
                                    title: function(tooltipItems) {
                                        const label = tooltipItems[0].label;
                                        return label.length > 16 ? label.split(' ').join('\n') : label;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: { ticks: { font: { family: 'Tajawal' } } },
                            y: { ticks: { font: { family: 'Tajawal' } } }
                        }
                    }
                });
                chartInstances.current.push(categoryChart);
            }
        }

        // Cleanup function for charts
        return () => {
            chartInstances.current.forEach(chart => chart.destroy());
            chartInstances.current = [];
        };
    }, [currentPage]); // Re-run effect when currentPage changes

    return (
        <div className="flex min-h-screen">
            <div id="sidebar" className="w-64 bg-primary-dark text-text-light p-4 shadow-lg flex-shrink-0 custom-scrollbar">
                <div className="text-2xl font-bold mb-8 text-center">دفاتر</div>
                <nav>
                    <ul className="mb-6">
                        <li className="text-gray-400 text-sm uppercase font-semibold mb-2">عام</li>
                        <li className="mb-2">
                            <a href="#" data-page="dashboard" onClick={(e) => handleNavLinkClick(e, 'dashboard')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'dashboard' ? 'bg-primary-medium' : ''}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>
                                الرئيسية
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="reports" onClick={(e) => handleNavLinkClick(e, 'reports')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'reports' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12h10m-10 4h10m-4-10H7m4 2V5a2 2 0 012-2h4a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h4z"></path>
                                </svg>
                                التقارير
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="tasks" onClick={(e) => handleNavLinkClick(e, 'tasks')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'tasks' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
                                المهام
                            </a>
                        </li>
                    </ul>

                    <ul className="mb-6">
                        <li className="text-gray-400 text-sm uppercase font-semibold mb-2">عمليات التدقيق</li>
                        <li className="mb-2">
                            <a href="#" data-page="projects" onClick={(e) => handleNavLinkClick(e, 'projects')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'projects' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
                                المشاريع
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="templates" onClick={(e) => handleNavLinkClick(e, 'templates')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'templates' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                                </svg>
                                القوالب
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="clients" onClick={(e) => handleNavLinkClick(e, 'clients')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'clients' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                                </svg>
                                العملاء
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="documents" onClick={(e) => handleNavLinkClick(e, 'documents')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'documents' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                المستندات
                            </a>
                        </li>
                    </ul>

                    <ul className="mb-6">
                        <li className="text-gray-400 text-sm uppercase font-semibold mb-2">الإدارة</li>
                        <li className="mb-2">
                            <a href="#" data-page="users" onClick={(e) => handleNavLinkClick(e, 'users')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'users' ? 'bg-primary-medium' : ''}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 ml-2">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 016.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 015.25 0Z" />
                                </svg>
                                المستخدمين
                            </a>
                        </li>
                        <li className="mb-2">
                            <a href="#" data-page="settings" onClick={(e) => handleNavLinkClick(e, 'settings')}
                                className={`sidebar-link flex items-center p-3 rounded-lg hover:bg-primary-medium-hover transition-colors duration-200 ${currentPage === 'settings' ? 'bg-primary-medium' : ''}`}>
                                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.942 3.33.832 2.76 2.378a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.942 1.543-.832 3.33-2.378 2.76a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.942-3.33-.832-2.76-2.378a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.942-1.543.832-3.33 2.378-2.76A1.724 1.724 0 0010.325 4.317z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                                الإعدادات
                            </a>
                        </li>
                    </ul>
                </nav>
                <div className="mt-auto pt-6 border-t border-primary-medium-hover">
                    <a href="#" onClick={handleLogout} className="flex items-center p-3 rounded-lg hover:bg-red-700 transition-colors duration-200">
                        <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                        تسجيل الخروج
                    </a>
                </div>
            </div>

            <div id="mainContainer" className="flex-1">
                <div className="bg-white p-4 rounded-lg shadow-md mb-6 flex justify-between items-center border border-card-border">
                    <h1 id="pageTitle" className="text-2xl font-bold text-text-dark">{getPageTitle(currentPage)}</h1>
                    <div className="flex items-center user-dropdown-trigger" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                        <img id="userAvatar" src="https://via.placeholder.com/40" alt="User Avatar" className="w-10 h-10 rounded-full object-cover ml-2"/>
                        <span id="userNameDisplay" className="text-gray-700">مرحباً، المدير</span>
                        <div id="userDropdownMenu" className={`user-dropdown-menu ${isDropdownOpen ? '' : 'hidden'}`}>
                            <a href="#" data-page="profile" onClick={(e) => { e.preventDefault(); setCurrentPage('profile'); setIsDropdownOpen(false); }}>الملف الشخصي</a>
                            <a href="#" data-page="account-settings" onClick={(e) => { e.preventDefault(); setCurrentPage('account-settings'); setIsDropdownOpen(false); }}>إعدادات الحساب</a>
                            <a href="#" id="dropdownLogoutButton" onClick={(e) => { e.preventDefault(); handleLogout(); }}>تسجيل الخروج</a>
                        </div>
                    </div>
                </div>

                <div id="mainContent" className="p-6">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default HomePage;