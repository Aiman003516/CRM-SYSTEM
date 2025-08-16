// src/components/ProfileContent.tsx
import React from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { NavLink } from 'react-router-dom';

// Simple SVG Icons for UI enhancement
const MailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const PhoneIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>;


const ProfileContent: React.FC = () => {
    const { user, userProfile } = useAuth();

    if (!user || !userProfile) {
        return <div className="p-8 text-center">Loading profile...</div>;
    }

    // Access new fields, assuming they exist on the userProfile object
    const jobTitle = (userProfile as any).jobTitle || 'N/A';
    const phone = (userProfile as any).phone || 'N/A';

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 md:p-8 border border-card-border max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-center sm:items-start sm:space-x-8 sm:space-x-reverse">
                {/* Avatar */}
                <img
                    src={user.photoURL || `https://ui-avatars.com/api/?name=${userProfile.nameEn || 'User'}&background=0F3D3E&color=fff&size=128`}
                    alt="User Avatar"
                    className="h-32 w-32 rounded-full border-4 border-primary-light shadow-md flex-shrink-0"
                />

                {/* Main Info */}
                <div className="text-center sm:text-right mt-4 sm:mt-0 flex-grow">
                    <h1 className="text-3xl font-bold text-primary-dark">{userProfile.nameAr}</h1>
                    <p className="text-xl text-primary-medium">{jobTitle}</p>
                    <div className="mt-2 flex items-center justify-center sm:justify-start space-x-2 space-x-reverse">
                        <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full ${userProfile.role === 'Manager' ? 'bg-primary-dark text-white' : 'bg-gray-200 text-gray-800'}`}>
                            {userProfile.role}
                        </span>
                         <p className="text-md text-gray-500">({userProfile.nameEn})</p>
                    </div>
                </div>

                {/* Edit Button */}
                <div className="mt-4 sm:mt-0">
                     <NavLink to="/dashboard/settings" className="bg-primary-dark text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-medium transition-colors">
                        تعديل الملف الشخصي
                    </NavLink>
                </div>
            </div>

            <div className="border-t border-gray-200 my-8"></div>

            {/* Contact & Details Section */}
            <div>
                <h2 className="text-xl font-semibold text-primary-dark mb-4">معلومات الاتصال والتفاصيل</h2>
                <div className="space-y-4">
                    <div className="flex items-center space-x-3 space-x-reverse">
                        <MailIcon />
                        <div>
                            <span className="text-sm font-semibold text-gray-500">البريد الإلكتروني</span>
                            <p className="text-primary-dark">{user.email}</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3 space-x-reverse">
                        <PhoneIcon />
                        <div>
                            <span className="text-sm font-semibold text-gray-500">رقم الهاتف</span>
                            <p className="text-primary-dark">{phone}</p>
                        </div>
                    </div>
                     <div className="pt-2">
                        <span className="text-sm font-semibold text-gray-500">معرف المستخدم (UID)</span>
                        <p className="text-gray-500 text-xs font-mono">{user.uid}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileContent;