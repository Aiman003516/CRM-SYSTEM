// src/components/Header.tsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Header: React.FC = () => {
    const { user, logout } = useAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);

    return (
        <header className="bg-white shadow-sm p-4 flex justify-between items-center">
            {/* Welcome Message */}
            <div>
                <h2 className="text-xl font-semibold text-primary-dark">
                    مرحباً بك، {user?.displayName || 'المستخدم'}!
                </h2>
                <p className="text-sm text-gray-500">لنتفقد أعمالك اليوم.</p>
            </div>

            {/* Search and User Menu */}
            <div className="flex items-center space-x-4 space-x-reverse">
                {/* User Menu */}
                <div className="relative">
                    <button onClick={() => setDropdownOpen(!dropdownOpen)} className="flex items-center space-x-2 space-x-reverse focus:outline-none">
                        <img
                            src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'User'}&background=0F3D3E&color=fff`}
                            alt="User Avatar"
                            className="h-10 w-10 rounded-full border-2 border-primary-light"
                        />
                        <span className="hidden sm:inline text-primary-dark font-medium">{user?.displayName || user?.email}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-primary-dark transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                    </button>

                    {/* Dropdown Menu */}
                    {dropdownOpen && (
                        <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-card-border">
                            <a href="#" className="block px-4 py-2 text-sm text-text-dark hover:bg-dashboard-bg">الملف الشخصي</a>
                            <a href="#" className="block px-4 py-2 text-sm text-text-dark hover:bg-dashboard-bg">الإعدادات</a>
                            <div className="border-t border-gray-200 my-1"></div>
                            <button onClick={logout} className="w-full text-right block px-4 py-2 text-sm text-red-600 hover:bg-dashboard-bg">
                                تسجيل الخروج
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;