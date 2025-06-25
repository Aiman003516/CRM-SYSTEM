// src/components/ReportsContent.tsx
import React, { useState } from 'react';

const ReportsContent: React.FC = () => {
    const [reportDetail, setReportDetail] = useState<{ title: string; content: string } | null>(null);

    const showReportDetail = (reportType: string) => {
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
                rContent = 'يقدم هذا التقرير تحليلاً لأداء الشركة المالي، بما في ذلك بيان الدخل، الميزانية العمومية، وتدفقات النقد. يوفر رؤى رئيسية حول الصحة المالية للمؤسسة.';
                break;
            default:
                rTitle = 'تفاصيل التقرير';
                rContent = 'لا توجد تفاصيل لهذا التقرير.';
        }
        setReportDetail({ title: rTitle, content: rContent });
    };

    return (
        <main className="flex-1 p-6 bg-dashboard-bg rounded-lg shadow-md">
            <h1 className="text-2xl font-semibold text-primary-dark mb-4">التقارير</h1>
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