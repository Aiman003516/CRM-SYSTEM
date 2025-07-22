// src/components/AdminDashboardContent.tsx
import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import Chart from 'chart.js/auto';
import { HiOutlineUserGroup, HiOutlineClock, HiOutlineTrendingUp, HiOutlineShieldCheck, HiOutlineReceiptTax, HiOutlineUsers } from 'react-icons/hi';

// --- Reusable KPI Card Component ---
const KpiCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; }> = ({ title, value, icon }) => (
    <div className="bg-white rounded-xl shadow-lg p-4 flex items-center space-x-4 space-x-reverse">
        <div className="bg-gradient-to-tr from-primary-medium to-primary-dark p-3 rounded-full">{icon}</div>
        <div>
            <p className="text-md font-semibold text-gray-500">{title}</p>
            <p className="text-3xl font-bold text-primary-dark mt-1">{value}</p>
        </div>
    </div>
);

// --- Interface for our aggregated stats document ---
interface FirmStats {
    totalClients: number;
    openTasks: number;
    overdueTasks: number;
    salesPipelineValue: number;
    topUsers: { name: string; completedTasks: number; }[];
    pipelineByStage: { stage: string; count: number; value: number; }[];
}

const AdminDashboardContent: React.FC = () => {
    const { firmId } = useAuth();
    const [stats, setStats] = useState<FirmStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'sales' | 'operations'>('sales');

    const pipelineChartRef = useRef<HTMLCanvasElement>(null);
    const pipelineChartInstance = useRef<Chart | null>(null);

    useEffect(() => {
        if (!firmId) return;
        const statsDocRef = doc(db, 'firm_stats', firmId);
        const unsubscribe = onSnapshot(statsDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data() as FirmStats;
                setStats(data);
                updatePipelineChart(data);
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [firmId]);

    const updatePipelineChart = (data: FirmStats) => {
        if (pipelineChartRef.current && data.pipelineByStage) {
            if (pipelineChartInstance.current) pipelineChartInstance.current.destroy();
            pipelineChartInstance.current = new Chart(pipelineChartRef.current, {
                type: 'bar',
                data: {
                    labels: data.pipelineByStage.map(p => p.stage),
                    datasets: [{
                        label: 'قيمة الصفقات المحتملة',
                        data: data.pipelineByStage.map(p => p.value),
                        backgroundColor: '#467373',
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }
    };

    if (isLoading) {
        return <div className="p-8 text-center text-lg">جاري تحميل لوحة التحكم...</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-primary-dark">لوحة التحكم الرئيسية</h1>
            
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <KpiCard title="إجمالي العملاء" value={stats?.totalClients ?? 0} icon={<HiOutlineUserGroup className="h-7 w-7 text-white" />} />
                <KpiCard title="الصفقات المحتملة" value={`$${(stats?.salesPipelineValue ?? 0).toLocaleString()}`} icon={<HiOutlineTrendingUp className="h-7 w-7 text-white" />} />
                <KpiCard title="المهام المفتوحة" value={stats?.openTasks ?? 0} icon={<HiOutlineClock className="h-7 w-7 text-white" />} />
                <KpiCard title="المهام المتأخرة" value={stats?.overdueTasks ?? 0} icon={<HiOutlineShieldCheck className="h-7 w-7 text-white" />} />
            </div>

            {/* Tab Navigation */}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-6 space-x-reverse" aria-label="Tabs">
                    <button onClick={() => setActiveTab('sales')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-lg ${activeTab === 'sales' ? 'border-primary-dark text-primary-dark' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                        نظرة عامة على المبيعات
                    </button>
                    <button onClick={() => setActiveTab('operations')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-lg ${activeTab === 'operations' ? 'border-primary-dark text-primary-dark' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                        نظرة عامة على العمليات
                    </button>
                </nav>
            </div>

            {/* Tab Content */}
            <div>
                {activeTab === 'sales' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
                            <h3 className="text-xl font-semibold text-primary-dark mb-4">مسار المبيعات</h3>
                            <div className="h-96"><canvas ref={pipelineChartRef}></canvas></div>
                        </div>
                        <div className="bg-white rounded-xl shadow-lg p-6">
                            <h3 className="text-xl font-semibold text-primary-dark mb-4">ملخص المراحل</h3>
                            <ul className="space-y-4">
                                {(stats?.pipelineByStage || []).map(stage => (
                                    <li key={stage.stage} className="flex justify-between items-center">
                                        <span className="font-medium text-gray-700">{stage.stage}</span>
                                        <span className="font-bold text-primary-dark">{stage.count} صفقات / ${stage.value.toLocaleString()}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {activeTab === 'operations' && (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white rounded-xl shadow-lg p-6">
                           <h3 className="text-xl font-semibold text-primary-dark mb-4">أفضل المستخدمين أداءً</h3>
                           <ul className="space-y-3">
                               {(stats?.topUsers || []).map((user, index) => (
                                   <li key={index} className="flex items-center justify-between p-2 rounded-md hover:bg-gray-50">
                                       <span className="font-medium text-gray-700">{user.name}</span>
                                       <span className="font-bold text-primary-dark">{user.completedTasks} مهمة منجزة</span>
                                   </li>
                               ))}
                           </ul>
                       </div>
                       <div className="bg-white rounded-xl shadow-lg p-6">
                           <h3 className="text-xl font-semibold text-primary-dark mb-4">المهام المتأخرة</h3>
                           {/* This would list the actual overdue tasks */}
                           <p className="text-gray-600">هنا سيتم عرض قائمة بالمهام المتأخرة لتسهيل المتابعة.</p>
                       </div>
                   </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboardContent;