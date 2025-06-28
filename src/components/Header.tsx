// src/components/Header.tsx
import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// --- SVG Icons ---
const BellIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>;
const UserIconDropdownArrow = ({ isOpen }: { isOpen: boolean }) => <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-primary-dark transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;

const Header: React.FC = () => {
    const { user, userProfile, logout, notifications, markNotificationAsRead, markAllNotificationsAsRead } = useAuth();
    const navigate = useNavigate();
    
    // State for dropdowns
    const [userDropdownOpen, setUserDropdownOpen] = useState(false);
    const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);

    // Refs for closing dropdowns on outside click
    const userDropdownRef = useRef<HTMLDivElement>(null);
    const notificationDropdownRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter(n => !n.isRead).length;
    const displayName = userProfile?.nameAr || user?.displayName || 'المستخدم';

    // Effect to handle clicks outside of dropdowns
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
                setUserDropdownOpen(false);
            }
            if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target as Node)) {
                setNotificationDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleUserLinkClick = () => setUserDropdownOpen(false);
    const handleLogoutClick = () => { logout(); setUserDropdownOpen(false); };
    const handleNotificationClick = async (id: string, link: string) => {
        await markNotificationAsRead(id);
        navigate(link);
        setNotificationDropdownOpen(false);
    };

    return (
        <header className="bg-white shadow-sm p-4 flex justify-between items-center">
            <div>
                <h2 className="text-xl font-semibold text-primary-dark">مرحباً بك، {displayName}!</h2>
                <p className="text-sm text-gray-500">لنتفقد أعمالك اليوم.</p>
            </div>

            <div className="flex items-center space-x-4 space-x-reverse">
                {/* --- Notification Menu --- */}
                <div className="relative" ref={notificationDropdownRef}>
                    <button onClick={() => setNotificationDropdownOpen(p => !p)} className="text-gray-500 hover:text-primary-dark relative">
                        <BellIcon />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">{unreadCount}</span>
                        )}
                    </button>
                    {notificationDropdownOpen && (
                        <div className="absolute left-0 mt-2 w-80 bg-white rounded-md shadow-lg z-50 border border-card-border">
                            <div className="p-3 flex justify-between items-center border-b">
                                <h3 className="font-semibold text-primary-dark">الإشعارات</h3>
                                {unreadCount > 0 && <button onClick={markAllNotificationsAsRead} className="text-xs text-primary-medium hover:underline">تعليم الكل كمقروء</button>}
                            </div>
                            <div className="max-h-80 overflow-y-auto custom-scrollbar">
                                {notifications.length === 0 ? (
                                    <p className="text-center text-gray-500 p-4">لا توجد إشعارات</p>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} onClick={() => handleNotificationClick(n.id, n.link)}
                                             className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-dashboard-bg ${!n.isRead ? 'bg-primary-light/50' : ''}`}>
                                            <p className="text-sm text-text-dark">{n.message}</p>
                                            <p className="text-xs text-gray-400 mt-1">{new Date(n.createdAt?.toDate()).toLocaleString()}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* --- User Menu --- */}
                <div className="relative" ref={userDropdownRef}>
                    <button onClick={() => setUserDropdownOpen(p => !p)} className="flex items-center space-x-2 space-x-reverse focus:outline-none">
                        <img src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'U'}&background=0F3D3E&color=fff`} alt="User Avatar" className="h-10 w-10 rounded-full border-2 border-primary-light"/>
                        <span className="hidden sm:inline text-primary-dark font-medium">{displayName}</span>
                        <UserIconDropdownArrow isOpen={userDropdownOpen} />
                    </button>
                    {userDropdownOpen && (
                        <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-card-border">
                            <NavLink to="/dashboard/profile" className="block px-4 py-2 text-sm text-text-dark hover:bg-dashboard-bg" onClick={handleUserLinkClick}>الملف الشخصي</NavLink>
                            <NavLink to="/dashboard/settings" className="block px-4 py-2 text-sm text-text-dark hover:bg-dashboard-bg" onClick={handleUserLinkClick}>الإعدادات</NavLink>
                            <div className="border-t border-gray-200 my-1"></div>
                            <button onClick={handleLogoutClick} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-dashboard-bg">تسجيل الخروج</button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;