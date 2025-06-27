// src/components/ProfileContent.tsx
import React from 'react';
import { useAuth } from '../context/AuthContext.tsx'; // Corrected import path
import { NavLink } from 'react-router-dom';

const ProfileContent: React.FC = () => {
    const { user, userProfile } = useAuth();

    if (!user || !userProfile) {
        return <div className="p-8 text-center">Loading profile...</div>;
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 md:p-8 border border-card-border">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-8 md:space-x-reverse">
                <img
                    src={user.photoURL || `https://ui-avatars.com/api/?name=${userProfile.nameEn || 'User'}&background=0F3D3E&color=fff&size=128`}
                    alt="User Avatar"
                    className="h-32 w-32 rounded-full border-4 border-primary-light shadow-md"
                />
                <div className="text-center md:text-right">
                    <h1 className="text-3xl font-bold text-primary-dark">{userProfile.nameAr}</h1>
                    <p className="text-lg text-gray-600">{userProfile.nameEn}</p>
                    <span className={`inline-block mt-2 px-3 py-1 text-sm font-semibold rounded-full ${userProfile.role === 'Manager' ? 'bg-primary-dark text-white' : 'bg-gray-200 text-gray-800'}`}>
                        {userProfile.role}
                    </span>
                </div>
            </div>

            <div className="border-t border-gray-200 my-8"></div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-lg">
                <div className="info-field">
                    <span className="font-semibold text-gray-500">البريد الإلكتروني:</span>
                    <p className="text-primary-dark">{user.email}</p>
                </div>
                 <div className="info-field">
                    <span className="font-semibold text-gray-500">معرف المستخدم:</span>
                    <p className="text-primary-dark text-sm">{user.uid}</p>
                </div>
            </div>
            
             <div className="mt-8 flex justify-end">
                <NavLink to="/dashboard/settings" className="bg-primary-dark text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-medium transition-colors">
                    تعديل الملف الشخصي
                </NavLink>
            </div>
        </div>
    );
};

export default ProfileContent;
