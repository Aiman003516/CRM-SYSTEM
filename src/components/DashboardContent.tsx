// src/components/DashboardContent.tsx
import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import Header from './Header'; // Import the Header component here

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
            borderColor: 'rgb(15, 61, 62)',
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
                'rgba(15, 61, 62, 0.7)',
                'rgba(70, 115, 115, 0.7)',
                'rgba(133, 183, 171, 0.7)',
                'rgba(244, 247, 246, 0.7)'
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
        if (salesChartInstance.current) salesChartInstance.current.destroy();
        if (categorySalesChartInstance.current) categorySalesChartInstance.current.destroy();

        const renderCharts = () => {
            if (salesChartRef.current) {
                salesChartInstance.current = new Chart(salesChartRef.current, {
                    type: 'line', data: salesData, options: { responsive: true, maintainAspectRatio: false, /* ... other options */ }
                });
            }
            if (categorySalesChartRef.current) {
                categorySalesChartInstance.current = new Chart(categorySalesChartRef.current, {
                    type: 'bar', data: categorySalesData, options: { responsive: true, maintainAspectRatio: false, /* ... other options */ }
                });
            }
        };

        renderCharts();

        return () => {
            if (salesChartInstance.current) salesChartInstance.current.destroy();
            if (categorySalesChartInstance.current) categorySalesChartInstance.current.destroy();
        };
    }, []);

    return (
        // The component now returns a single root element
        <div className="space-y-6">
            {/* The Header is now part of this page */}
            <Header />

            {/* The rest of the dashboard content */}
            <div className="bg-white rounded-lg shadow-md p-6">
                <h1 className="text-2xl font-semibold text-primary-dark mb-4">نظرة عامة على لوحة التحكم</h1>
                <p className="text-lg mb-6 text-gray-700">مرحباً بك في لوحة التحكم الخاصة بك. يمكنك استكشاف ملخص سريع لأداء أعمالك.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                    <h3 className="text-xl font-semibold text-primary-dark mb-4">اتجاهات المبيعات</h3>
                    <div className="h-64"><canvas ref={salesChartRef}></canvas></div>
                </div>
                <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                    <h3 className="text-xl font-semibold text-primary-dark mb-4">المبيعات حسب الفئة</h3>
                    <div className="h-64"><canvas ref={categorySalesChartRef}></canvas></div>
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
        </div>
    );
};

export default DashboardContent;