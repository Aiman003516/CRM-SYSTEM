// src/components/Sidebar.tsx
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';

const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const OfficeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h6m-6 4h6m-6 4h6" /></svg>;
const ClientsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.653-.122-1.28-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.653.122-1.28.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>;
const UsersIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" /></svg>;
const RepsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-5.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-5.998 12.078 12.078 0 01.665-6.479L12 14z" /></svg>;
const AuditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const TasksIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>;
const ReportsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const RolesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21a6 6 0 00-9-5.197M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const AuditLogIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>;

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string; isOpen: boolean }> = ({ to, icon, label, isOpen }) => {
    const location = useLocation();
    const isActive = location.pathname.startsWith(to);

    return (
        <li>
            <NavLink
                to={to}
                className={`flex items-center p-3 my-1 rounded-lg transition-colors duration-200 text-primary-light/80 hover:bg-white/10 relative ${
                    isOpen ? 'space-x-4 space-x-reverse' : 'justify-center'
                } ${
                    isActive ? 'bg-primary-medium text-white font-semibold shadow-inner' : ''
                }`}
            >
                {isActive && <div className="absolute right-0 top-0 h-full w-1 bg-primary-light rounded-r-full"></div>}
                {icon}
                <span className={`font-medium whitespace-nowrap ${isOpen ? 'block' : 'hidden'}`}>{label}</span>
            </NavLink>
        </li>
    );
};

const Sidebar: React.FC = () => {
    const { isSidebarOpen } = useLayout();
    const { logout, hasPermission } = useAuth();
    
    // --- UPDATED: This determines where the main "Overview" link should go ---
    const overviewLink = hasPermission('reports', 'read') ? "/dashboard/admin-dashboard" : "/dashboard/overview";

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
                    <NavItem to={overviewLink} icon={<HomeIcon />} label="نظرة عامة" isOpen={isSidebarOpen} />
                    {hasPermission('reports', 'read') && <NavItem to="/dashboard/reports" icon={<ReportsIcon />} label="التقارير" isOpen={isSidebarOpen} />}
                    {hasPermission('audit_log', 'read') && <NavItem to="/dashboard/audit-log" icon={<AuditLogIcon />} label="السجل الرقابي" isOpen={isSidebarOpen} />}
                    
                    <hr className={`my-4 transition-all duration-300 ${isSidebarOpen ? 'border-white/10' : 'border-transparent'}`} />

                    {hasPermission('offices', 'read') && <NavItem to="/dashboard/office-data" icon={<OfficeIcon />} label="بيانات المكتب" isOpen={isSidebarOpen} />}
                    {hasPermission('clients', 'read') && <NavItem to="/dashboard/clients" icon={<ClientsIcon />} label="العملاء" isOpen={isSidebarOpen} />}
                    {hasPermission('users', 'read') && <NavItem to="/dashboard/users" icon={<UsersIcon />} label="المستخدمين" isOpen={isSidebarOpen} />}
                    {hasPermission('reps', 'read') && <NavItem to="/dashboard/reps" icon={<RepsIcon />} label="المناديب" isOpen={isSidebarOpen} />}
                    {hasPermission('auditOffices', 'read') && <NavItem to="/dashboard/audit-offices" icon={<AuditIcon />} label="مكاتب المراجعة" isOpen={isSidebarOpen} />}
                    {hasPermission('tasks', 'read') && <NavItem to="/dashboard/tasks" icon={<TasksIcon />} label="المهام" isOpen={isSidebarOpen} />}
                    {hasPermission('roles', 'write') && <NavItem to="/dashboard/roles-management" icon={<RolesIcon />} label="الأدوار والصلاحيات" isOpen={isSidebarOpen} />}
                </ul>
            </nav>

            <div className={`pt-4 mt-auto border-t transition-colors duration-300 ${isSidebarOpen ? 'border-white/10 px-4' : 'border-transparent px-2'}`}>
                 <button onClick={logout} className={`w-full flex items-center p-3 rounded-lg transition-colors duration-200 text-red-400 hover:bg-red-500/20 hover:text-white ${isSidebarOpen ? 'space-x-4 space-x-reverse' : 'justify-center'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                    <span className={`font-medium whitespace-nowrap ${isSidebarOpen ? 'block' : 'hidden'}`}>تسجيل الخروج</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;