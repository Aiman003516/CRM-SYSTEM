// src/components/Sidebar.tsx
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import { 
    HiOutlineHome, 
    HiOutlineBuildingOffice2, 
    HiOutlineUserGroup, 
    HiOutlineIdentification, 
    HiOutlineBriefcase, 
    HiOutlineClipboardDocumentList, 
    HiOutlineChartPie, 
    HiOutlineShieldCheck, 
    HiOutlineEye, 
    HiOutlineArrowLeftOnRectangle,
    HiOutlineBuildingLibrary,
    HiOutlineCog // New icon for Services
} from 'react-icons/hi2';

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string; isOpen: boolean }> = ({ to, icon, label, isOpen }) => {
    const location = useLocation();
    const isActive = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to));

    // Special handling for the main dashboard link to only be active on the index route
    const isDashboardActive = location.pathname === '/dashboard';

    return (
        <li>
            <NavLink
                to={to}
                className={`flex items-center p-3 my-1 rounded-lg transition-colors duration-200 text-primary-light/80 hover:bg-white/10 relative ${
                    isOpen ? 'space-x-4 space-x-reverse' : 'justify-center'
                } ${
                    (to === '/dashboard' ? isDashboardActive : isActive) ? 'bg-primary-medium text-white font-semibold shadow-inner' : ''
                }`}
            >
                {(to === '/dashboard' ? isDashboardActive : isActive) && <div className="absolute right-0 top-0 h-full w-1 bg-primary-light rounded-r-full"></div>}
                <span className="h-6 w-6 flex items-center justify-center text-xl">{icon}</span>
                <span className={`font-medium whitespace-nowrap ${isOpen ? 'block' : 'hidden'}`}>{label}</span>
            </NavLink>
        </li>
    );
};


const Sidebar: React.FC = () => {
    const { isSidebarOpen } = useLayout();
    const { logout, hasPermission } = useAuth();
    
    // This is the only line that needs to change. The link is now always /dashboard.
    const overviewLink = "/dashboard";

    return (
        <aside className={`h-full bg-gradient-to-b from-primary-dark to-[#0a2d2e] text-primary-light flex-shrink-0 flex flex-col shadow-2xl transition-all duration-300 ease-in-out overflow-hidden ${isSidebarOpen ? 'w-64' : 'w-20'}`}>
            <div className={`text-center py-6 border-b border-primary-medium/20 transition-all duration-300 ${isSidebarOpen ? 'mb-4 px-4' : 'mb-2 px-2'}`}>
                <h1 className={`font-bold text-white tracking-wider transition-all duration-300 ${isSidebarOpen ? 'text-4xl' : 'text-xl'}`} style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                    {isSidebarOpen ? 'دفاتر' : 'D'}
                </h1>
                <p className={`text-sm text-primary-light/60 mt-1 ${isSidebarOpen ? 'block' : 'hidden'}`}>
                    نظام إدارة علاقات العملاء
                </p>
            </div>

            <nav className="flex-1 overflow-y-auto custom-scrollbar">
                <ul className="space-y-1 px-2">
                    <NavItem to={overviewLink} icon={<HiOutlineHome />} label="نظرة عامة" isOpen={isSidebarOpen} />
                    {hasPermission('reports', 'read') && <NavItem to="/dashboard/reports" icon={<HiOutlineChartPie />} label="التقارير" isOpen={isSidebarOpen} />}
                    {hasPermission('audit_log', 'read') && <NavItem to="/dashboard/audit-log" icon={<HiOutlineEye />} label="السجل الرقابي" isOpen={isSidebarOpen} />}
                    
                    <hr className={`my-4 transition-all duration-300 ${isSidebarOpen ? 'border-white/10' : 'border-transparent'}`} />

                    {hasPermission('offices', 'read') && <NavItem to="/dashboard/office-data" icon={<HiOutlineBuildingOffice2 />} label="بيانات المكتب" isOpen={isSidebarOpen} />}
                    {hasPermission('clients', 'read') && <NavItem to="/dashboard/clients" icon={<HiOutlineUserGroup />} label="العملاء" isOpen={isSidebarOpen} />}
                    {hasPermission('users', 'read') && <NavItem to="/dashboard/users" icon={<HiOutlineIdentification />} label="المستخدمين" isOpen={isSidebarOpen} />}
                    {hasPermission('reps', 'read') && <NavItem to="/dashboard/reps" icon={<HiOutlineBriefcase />} label="المناديب" isOpen={isSidebarOpen} />}
                    {hasPermission('auditOffices', 'read') && <NavItem to="/dashboard/audit-offices" icon={<HiOutlineBuildingLibrary />} label="مكاتب المراجعة" isOpen={isSidebarOpen} />}
                    {hasPermission('tasks', 'read') && <NavItem to="/dashboard/tasks" icon={<HiOutlineClipboardDocumentList />} label="المهام" isOpen={isSidebarOpen} />}
                    {hasPermission('services', 'write') && <NavItem to="/dashboard/services" icon={<HiOutlineCog />} label="الخدمات" isOpen={isSidebarOpen} />}
                    {hasPermission('roles', 'write') && <NavItem to="/dashboard/roles-management" icon={<HiOutlineShieldCheck />} label="الأدوار والصلاحيات" isOpen={isSidebarOpen} />}
                </ul>
            </nav>

            <div className={`pt-4 mt-auto border-t transition-colors duration-300 ${isSidebarOpen ? 'border-white/10 px-4' : 'border-transparent px-2'}`}>
                 <button onClick={logout} className={`w-full flex items-center p-3 rounded-lg transition-colors duration-200 text-red-400 hover:bg-red-500/20 hover:text-white ${isSidebarOpen ? 'space-x-4 space-x-reverse' : 'justify-center'}`}>
                    <span className="h-6 w-6 flex items-center justify-center text-xl"><HiOutlineArrowLeftOnRectangle /></span>
                    <span className={`font-medium whitespace-nowrap ${isSidebarOpen ? 'block' : 'hidden'}`}>تسجيل الخروج</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;