// src/components/AdminDashboardContent.tsx
import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, getCountFromServer, Timestamp, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';

// Helper Icons
const KpiIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>;
const AddIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>;

interface DashboardStats {
    totalClients: number;
    newClientsThisMonth: number;
    openTasks: number;
    taskCompletionPercentage: number;
}

interface RecentActivity {
    id: string;
    actorName: string;
    action: string;
    timestamp: string;
}

const AdminDashboardContent: React.FC = () => {
    const { firmId } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const taskChartRef = useRef<HTMLCanvasElement>(null);
    const clientChartRef = useRef<HTMLCanvasElement>(null);
    const taskChartInstance = useRef<Chart | null>(null);
    const clientChartInstance = useRef<Chart | null>(null);

    useEffect(() => {
        if (!firmId) return;

        const fetchData = async () => {
            setIsLoading(true);
            try {
                // --- Fetch data for KPIs ---
                const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
                const clientsRef = collection(db, 'clients');
                const newClientsQuery = query(clientsRef, where("firmId", "==", firmId), where("createdAt", ">=", Timestamp.fromDate(firstDayOfMonth)));
                const allClientsQuery = query(clientsRef, where("firmId", "==", firmId));
                
                const tasksRef = collection(db, 'tasks');
                const allTasksQuery = query(tasksRef, where("firmId", "==", firmId));
                const pendingTasksQuery = query(tasksRef, where("firmId", "==", firmId), where("status", "==", "Pending"));
                
                const [newClientsSnap, allClientsSnap, allTasksSnap, pendingTasksSnap] = await Promise.all([
                    getCountFromServer(newClientsQuery),
                    getCountFromServer(allClientsQuery),
                    getCountFromServer(allTasksQuery),
                    getCountFromServer(pendingTasksQuery)
                ]);

                const totalClients = allClientsSnap.data().count;
                const newClients = newClientsSnap.data().count;
                const totalTasks = allTasksSnap.data().count;
                const openTasks = pendingTasksSnap.data().count;
                const completedTasks = totalTasks - openTasks;
                const taskCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

                setStats({ totalClients, newClientsThisMonth: newClients, openTasks, taskCompletionPercentage: taskCompletion });
                
                // --- Fetch data for Charts & Activity ---
                const allClientsDocs = await getDocs(allClientsQuery);
                const clientsData = allClientsDocs.docs.map(doc => doc.data());

                const months = Array(6).fill(0).map((_, i) => { const d = new Date(); d.setMonth(d.getMonth() - i); return d.toLocaleString('ar-SA', { month: 'long' }); }).reverse();
                const clientCountsByMonth = Array(6).fill(0);
                clientsData.forEach(client => {
                    if (client.createdAt) {
                        const clientDate = client.createdAt.toDate();
                        const now = new Date();
                        const monthDiff = (now.getFullYear() - clientDate.getFullYear()) * 12 + (now.getMonth() - clientDate.getMonth());
                        if(monthDiff >= 0 && monthDiff < 6) clientCountsByMonth[5 - monthDiff]++;
                    }
                });

                if (clientChartRef.current) {
                    if (clientChartInstance.current) clientChartInstance.current.destroy();
                    clientChartInstance.current = new Chart(clientChartRef.current, { 
                        type: 'bar', 
                        data: { labels: months, datasets: [{ label: 'العملاء الجدد', data: clientCountsByMonth, backgroundColor: 'rgba(70, 115, 115, 0.6)', borderColor: '#0F3D3E', borderWidth: 1 }] }
                    });
                }
                
                const tasksByStatusData = {
                    labels: ['مكتملة', 'قيد الانتظار'],
                    datasets: [{ label: 'حالة المهام', data: [completedTasks, openTasks], backgroundColor: ['#467373', '#FBBF24']}]
                };
                if (taskChartRef.current) {
                    if (taskChartInstance.current) taskChartInstance.current.destroy();
                    taskChartInstance.current = new Chart(taskChartRef.current, { type: 'doughnut', data: tasksByStatusData });
                }

                // Fetch Recent Activity
                const activityQuery = query(collection(db, 'audit_logs'), where("firmId", "==", firmId), orderBy("timestamp", "desc"), limit(5));
                const activitySnapshot = await getDocs(activityQuery);
                setRecentActivity(activitySnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        actorName: data.actorName,
                        action: `${data.actionType} ${data.targetType}: ${data.targetName}`,
                        timestamp: data.timestamp.toDate().toLocaleString('ar-SA')
                    }
                }));

            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();

    }, [firmId]);

    const kpiCards = [
        { label: "إجمالي العملاء", value: stats?.totalClients },
        { label: "عملاء جدد هذا الشهر", value: stats?.newClientsThisMonth },
        { label: "المهام المفتوحة", value: stats?.openTasks },
        { label: "نسبة الإنجاز", value: `${stats?.taskCompletionPercentage}%` }
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {isLoading ? Array(4).fill(0).map((_, i) => ( <div key={i} className="bg-gray-200 rounded-lg h-32 animate-pulse"></div> ))
                : kpiCards.map(card => (
                    <div key={card.label} className="bg-white rounded-xl shadow-lg p-6 flex items-center space-x-6 space-x-reverse">
                        <div className="bg-gradient-to-tr from-primary-medium to-primary-dark p-4 rounded-full">
                            <KpiIcon />
                        </div>
                        <div>
                            <p className="text-lg font-semibold text-gray-500">{card.label}</p>
                            <p className="text-4xl font-bold text-primary-dark mt-1">{card.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
                    <h3 className="text-xl font-semibold text-primary-dark mb-4">نمو العملاء (آخر 6 أشهر)</h3>
                    <div className="h-80">{isLoading ? <div className="bg-gray-200 h-full rounded-md animate-pulse"></div> : <canvas ref={clientChartRef}></canvas>}</div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h3 className="text-xl font-semibold text-primary-dark mb-4">المهام حسب الحالة</h3>
                        <div className="h-40">{isLoading ? <div className="bg-gray-200 h-full rounded-md animate-pulse"></div> : <canvas ref={taskChartRef}></canvas>}</div>
                    </div>
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h3 className="text-xl font-semibold text-primary-dark mb-4">إجراءات سريعة</h3>
                        <div className="flex flex-col space-y-3">
                            <button onClick={() => navigate('/dashboard/clients/add')} className="w-full text-right flex items-center p-3 rounded-md bg-primary-dark text-white hover:bg-primary-medium transition-colors">
                                <AddIcon/> إضافة عميل جديد
                            </button>
                            <button onClick={() => navigate('/dashboard/users/bulk-add')} className="w-full text-right flex items-center p-3 rounded-md bg-primary-dark text-white hover:bg-primary-medium transition-colors">
                                <AddIcon/> إضافة مستخدم جديد
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-xl font-semibold text-primary-dark mb-4">آخر الأنشطة</h3>
                <ul className="space-y-2">
                    {isLoading ? Array(5).fill(0).map((_, i) => (<div key={i} className="h-8 bg-gray-200 rounded-md animate-pulse"></div>))
                    : recentActivity.map(activity => (
                        <li key={activity.id} className="flex justify-between items-center py-3 border-b last:border-none">
                            <p className="text-gray-700">{activity.actorName} <span className="text-gray-500">{activity.action}</span></p>
                            <span className="text-sm text-gray-400">{activity.timestamp}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default AdminDashboardContent;