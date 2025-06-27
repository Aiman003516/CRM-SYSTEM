// src/components/SettingsContent.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

const SettingsContent: React.FC = () => {
    const { user, userProfile, authLoading, refreshUserProfile } = useAuth();
    const [formData, setFormData] = useState({ nameAr: '', nameEn: '' });
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (userProfile) {
            setFormData({
                nameAr: userProfile.nameAr || '',
                nameEn: userProfile.nameEn || '',
            });
        }
    }, [userProfile]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            setMessage('You must be logged in to update your profile.');
            return;
        }

        setIsLoading(true);
        setMessage('');
        const userDocRef = doc(db, 'users', user.uid);
        try {
            await updateDoc(userDocRef, {
                nameAr: formData.nameAr,
                nameEn: formData.nameEn,
            });

            await refreshUserProfile(); // Refresh profile data across the app

            setMessage('Profile updated successfully!');

            // Navigate back to the profile page after a short delay
            setTimeout(() => {
                navigate('/dashboard/profile');
            }, 1500);

        } catch (error) {
            setMessage('Error updating profile.');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading) {
        return <div className="p-8 text-center">Loading settings...</div>;
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 md:p-8 border border-card-border">
            <h1 className="text-2xl font-bold text-primary-dark mb-6">إعدادات الملف الشخصي</h1>
            
            <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                    <label htmlFor="nameAr" className="block text-sm font-medium text-gray-700">الاسم (عربي)</label>
                    <input
                        type="text"
                        name="nameAr"
                        id="nameAr"
                        value={formData.nameAr}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                    />
                </div>
                 <div>
                    <label htmlFor="nameEn" className="block text-sm font-medium text-gray-700">الاسم (انجليزي)</label>
                    <input
                        type="text"
                        name="nameEn"
                        id="nameEn"
                        value={formData.nameEn}
                        onChange={handleInputChange}
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"
                    />
                </div>

                <div className="flex justify-end pt-4">
                    <button type="submit" className="bg-primary-dark text-white font-bold py-2 px-6 rounded-lg hover:bg-primary-medium transition-colors" disabled={isLoading}>
                        {isLoading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                    </button>
                </div>
            </form>

            {message && <p className="mt-4 text-center text-sm text-green-600">{message}</p>}
        </div>
    );
};

export default SettingsContent;