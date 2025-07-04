// src/components/DashboardContent.tsx
import React from 'react';
import { NavLink } from 'react-router-dom';

const DashboardContent: React.FC = () => {
    // In a real app, you would fetch data specific to this user
    const quickStats = [
        { label: "المهام المفتوحة", value: "5", link: "/dashboard/tasks" },
        { label: "عملاء جدد", value: "2", link: "/dashboard/clients" },
        { label: "تقارير قيد الانتظار", value: "1", link: "/dashboard/tasks" },
    ];

    return (
        <div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {quickStats.map(stat => (
                    <NavLink to={stat.link} key={stat.label} className="bg-white rounded-lg shadow p-6 text-center hover:bg-gray-50 transition">
                        <h3 className="text-lg font-semibold text-gray-500">{stat.label}</h3>
                        <p className="text-3xl font-bold text-primary-dark mt-2">{stat.value}</p>
                    </NavLink>
                ))}
            </div>
             <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-primary-dark mb-4">أنشطتي الأخيرة</h2>
                <ul className="space-y-3">
                    <li className="py-2 border-b">تم إكمال مهمة "تقديم تقرير زيارة" للعميل أ.</li>
                    <li className="py-2 border-b">تم تحديث بيانات العميل ب.</li>
                    <li className="py-2">تم تسجيل الدخول.</li>
                </ul>
            </div>
        </div>
    );
};

export default DashboardContent;