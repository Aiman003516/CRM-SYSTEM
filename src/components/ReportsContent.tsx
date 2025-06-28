// src/components/ReportsContent.tsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext'; // Import useAuth

const ReportsContent: React.FC = () => {
    const { hasPermission } = useAuth(); // Get permission checker
    const [reportDetail, setReportDetail] = useState<{ title: string; content: string } | null>(null);

    const showReportDetail = (reportType: string) => {
        let rTitle = '';
        let rContent = '';
        switch(reportType) {
            case 'sales-report':
                rTitle = 'تقرير المبيعات الشهري المفصل';
                rContent = '...';
                break;
            case 'users-report':
                rTitle = 'تقرير نشاط المستخدمين';
                rContent = '...';
                break;
            case 'financial-report':
                rTitle = 'تقرير النظرة العامة المالية';
                rContent = '...';
                break;
            default:
                rTitle = 'تفاصيل التقرير';
                rContent = 'لا توجد تفاصيل.';
        }
        setReportDetail({ title: rTitle, content: rContent });
    };
    
    // Check for read permission
    if (!hasPermission('reports', 'read')) {
        return <div className="p-8 text-center text-red-500 bg-red-50 rounded-lg">ليس لديك الصلاحية لعرض التقارير.</div>;
    }

    return (
        <main className="flex-1 p-6 bg-dashboard-bg rounded-lg shadow-md">
            <h1 className="text-2xl font-semibold text-primary-dark mb-4">التقارير</h1>
            <p className="text-lg mb-6 text-gray-700">هنا يمكنك العثور على تقارير مفصلة حول مختلف جوانب عملك.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('sales-report')}>
                    <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">تقرير المبيعات الشهري</h3>
                    <p className="text-gray-700 mb-2">ملخص مفصل لإيرادات المبيعات والمنتجات الأكثر مبيعاً.</p>
                </div>
                <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('users-report')}>
                    <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">تقرير نشاط المستخدمين</h3>
                    <p className="text-gray-700 mb-2">تتبع تسجيلات الدخول للمستخدمين والأنشطة الرئيسية.</p>
                </div>
                <div className="report-card cursor-pointer hover:shadow-xl" onClick={() => showReportDetail('financial-report')}>
                    <h3 className="text-xl font-semibold text-primary-dark mt-2 mb-2">نظرة عامة مالية</h3>
                    <p className="text-gray-700 mb-2">عرض شامل للدخل والمصروفات والأرباح.</p>
                </div>
            </div>
            {reportDetail && (
                <div className="mt-8 bg-white rounded-lg shadow-lg p-6 border border-card-border">
                    <h2 className="text-2xl font-bold text-primary-dark mb-4">{reportDetail.title}</h2>
                    <p className="text-lg text-gray-700">{reportDetail.content}</p>
                </div>
            )}
        </main>
    );
};

export default ReportsContent;