// src/layout/DashboardLayout.tsx
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

const DashboardLayout: React.FC = () => {
    // State to manage whether the sidebar is open or collapsed
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="bg-dashboard-bg h-screen flex overflow-hidden font-tajawal text-text-dark" dir="rtl">
            
            {/* --- UPDATED: Sidebar container with hover events --- */}
            <div 
                onMouseEnter={() => setIsSidebarOpen(true)}
                onMouseLeave={() => setIsSidebarOpen(false)}
                className="flex-shrink-0"
            >
                <Sidebar isOpen={isSidebarOpen} />
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto custom-scrollbar">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;