// src/components/ModuleContent.tsx
import React from 'react';

interface ModuleContentProps {
    title: string;
    description: string;
    content: string;
}

const ModuleContent: React.FC<ModuleContentProps> = ({ title, description, content }) => {
    return (
        <main className="flex-1 p-6 bg-dashboard-bg rounded-lg shadow-md">
            <h1 className="text-2xl font-semibold text-primary-dark mb-4">{title}</h1>
            <p className="text-lg mb-6 text-gray-700">{description}</p>
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <h2 className="text-xl font-semibold text-primary-dark mb-4">{content.includes('قائمة') || content.includes('معلومات') ? content.split(':')[0] : 'المحتوى'}</h2> {/* Simple logic for heading */}
                {content.includes('قائمة المهام') && (
                    <ul className="space-y-3">
                        <li className="py-2 border-b border-gray-200 text-text-dark">مهمة 1: إعداد تقرير الربع السنوي <span className="text-sm text-gray-500 float-left">الموعد النهائي: 2024-07-15</span></li>
                        <li className="py-2 border-b border-gray-200 text-text-dark">مهمة 2: مراجعة عقود العملاء الجدد <span className="text-sm text-gray-500 float-left">الحالة: قيد التقدم</span></li>
                        <li className="py-2 text-text-dark">مهمة 3: تحديث سياسات الخصوصية <span className="text-sm text-gray-500 float-left">الموعد النهائي: 2024-08-01</span></li>
                    </ul>
                )}
                 {content.includes('قائمة العملاء') && (
                    <ul className="space-y-3">
                        <li className="py-2 border-b border-gray-200 text-text-dark">العميل 1: شركة الأفق المشرق</li>
                        <li className="py-2 border-b border-gray-200 text-text-dark">العميل 2: مجموعة النور القابضة</li>
                        <li className="py-2 text-text-dark">العميل 3: مؤسسة الثقة التجارية</li>
                    </ul>
                )}
                 {content.includes('قائمة المستخدمين') && (
                    <ul className="space-y-3">
                        <li className="py-2 border-b border-gray-200 text-text-dark">المستخدم 1: أحمد خالد (مدير)</li>
                        <li className="py-2 border-b border-gray-200 text-text-dark">المستخدم 2: سارة فهد (محاسب)</li>
                        <li className="py-2 text-text-dark">المستخدم 3: محمد علي (مندوب مبيعات)</li>
                    </ul>
                )}
                {/* For other simple content, just display the content prop directly */}
                {!(content.includes('قائمة المهام') || content.includes('قائمة العملاء') || content.includes('قائمة المستخدمين')) && (
                    <p className="text-text-dark">{content}</p>
                )}
            </div>
        </main>
    );
};

export default ModuleContent;