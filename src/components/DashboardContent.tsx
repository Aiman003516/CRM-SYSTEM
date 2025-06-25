// src/components/DashboardContent.tsx
import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

const DashboardContent: React.FC = () => {
    const salesChartRef = useRef<HTMLCanvasElement>(null);
    const categorySalesChartRef = useRef<HTMLCanvasElement>(null);
    const salesChartInstance = useRef<Chart | null>(null);
    const categorySalesChartInstance = useRef<Chart | null>(null);

    // Data for charts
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

    // Effect to render charts
    useEffect(() => {
        // Destroy existing charts if they exist
        if (salesChartInstance.current) {
            salesChartInstance.current.destroy();
        }
        if (categorySalesChartInstance.current) {
            categorySalesChartInstance.current.destroy();
        }

        const renderCharts = () => {
            const salesCtx = salesChartRef.current?.getContext('2d');
            if (salesCtx) {
                salesChartInstance.current = new Chart(salesCtx, {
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
            }

            const categoryCtx = categorySalesChartRef.current?.getContext('2d');
            if (categoryCtx) {
                categorySalesChartInstance.current = new Chart(categoryCtx, {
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
            }
        };

        // Render charts when component mounts or updates
        renderCharts();

        // Cleanup function: destroy charts when component unmounts
        return () => {
            if (salesChartInstance.current) {
                salesChartInstance.current.destroy();
                salesChartInstance.current = null;
            }
            if (categorySalesChartInstance.current) {
                categorySalesChartInstance.current.destroy();
                categorySalesChartInstance.current = null;
            }
        };
    }, []); // Empty dependency array means this effect runs once on mount and cleans up on unmount

    return (
        <main className="flex-1 p-6 bg-dashboard-bg rounded-lg shadow-md">
            <h1 className="text-2xl font-semibold text-primary-dark mb-4">نظرة عامة على لوحة التحكم</h1>
            <p className="text-lg mb-6 text-gray-700">مرحباً بك في لوحة التحكم الخاصة بك. يمكنك استكشاف ملخص سريع لأداء أعمالك.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                    <h3 className="text-xl font-semibold text-primary-dark mb-2">إجمالي المبيعات</h3>
                    <p className="font-inter text-primary-dark text-4xl font-bold">$27,560</p>
                    <p className="text-gray-500 text-sm mt-2">بزيادة 12% عن الشهر الماضي</p>
                </div>
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                    <h3 className="text-xl font-semibold text-primary-dark mb-2">العملاء الجدد</h3>
                    <p className="font-inter text-primary-dark text-4xl font-bold">15</p>
                    <p className="text-gray-500 text-sm mt-2">هذا الشهر</p>
                </div>
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border transform hover:scale-105 transition-transform duration-300">
                    <h3 className="text-xl font-semibold text-primary-dark mb-2">الفواتير المفتوحة</h3>
                    <p className="font-inter text-primary-dark text-4xl font-bold">5</p>
                    <p className="text-gray-500 text-sm mt-2">بقيمة إجمالية 3,200 دولار</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                    <h3 className="text-xl font-semibold text-primary-dark mb-4">اتجاهات المبيعات (الخطية)</h3>
                    <div className="chart-container">
                        <canvas ref={salesChartRef}></canvas>
                    </div>
                </div>
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                    <h3 className="text-xl font-semibold text-primary-dark mb-4">المبيعات حسب الفئة (الشريطية)</h3>
                    <div className="chart-container">
                        <canvas ref={categorySalesChartRef}></canvas>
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
        </main>
    );
};

export default DashboardContent;