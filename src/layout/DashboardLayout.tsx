// src/layout/DashboardLayout.tsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { useLayout } from '../context/LayoutContext';

const DashboardLayout: React.FC = () => {
    const { setIsSidebarOpen } = useLayout();

    return (
        <div className="bg-dashboard-bg h-screen flex overflow-hidden font-tajawal text-text-dark" dir="rtl">
            <div 
                onMouseEnter={() => setIsSidebarOpen(true)}
                onMouseLeave={() => setIsSidebarOpen(false)}
                className="flex-shrink-0 z-20"
            >
                <Sidebar />
            </div>

            <div className="flex-1 flex flex-col overflow-hidden relative">
                <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto custom-scrollbar">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;