// src/components/SettingsContent.tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db, storage } from '../../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';

interface UserSettingsData {
    nameAr: string;
    nameEn: string;
    jobTitle: string;
    phone: string;
}

const SettingsContent: React.FC = () => {
    const { user, userProfile, authLoading, refreshUserProfile } = useAuth();
    const [formData, setFormData] = useState<UserSettingsData>({ nameAr: '', nameEn: '', jobTitle: '', phone: '' });
    const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        // This is the new, more resilient logic for populating the form
        if (user) {
            setFormData({
                nameAr: userProfile?.nameAr || user.displayName || '',
                nameEn: userProfile?.nameEn || user.displayName || '',
                jobTitle: userProfile?.jobTitle || '', 
                phone: userProfile?.phone || '',
            });

            if (user.photoURL) {
                setPhotoPreview(user.photoURL);
            }
        }
    }, [user, userProfile]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        if (name in formData) {
            setFormData(prev => ({ ...prev, [name]: value }));
        } else {
            setPasswordData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setPhotoFile(file);
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            setError('You must be logged in.');
            return;
        }

        setIsLoading(true);
        setMessage('');
        setError('');

        try {
            // Update Password (if fields are filled)
            const { currentPassword, newPassword, confirmPassword } = passwordData;
            if (currentPassword && newPassword) {
                if (newPassword !== confirmPassword) throw new Error("Passwords do not match.");
                const credential = EmailAuthProvider.credential(user.email!, currentPassword);
                await reauthenticateWithCredential(user, credential);
                await updatePassword(user, newPassword);
            }

            // Update Photo (if a new one is selected)
            let photoURL = user.photoURL;
            if (photoFile) {
                const photoPath = `user_photos/${user.uid}/${photoFile.name}`;
                const photoStorageRef = ref(storage, photoPath);
                await uploadBytes(photoStorageRef, photoFile);
                photoURL = await getDownloadURL(photoStorageRef);
            }

            // Update Firebase Auth Profile (for the header)
            await updateProfile(user, {
                displayName: formData.nameEn || formData.nameAr,
                photoURL: photoURL
            });
            
            // Update Firestore User Document (for settings/profile pages)
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, {
                nameAr: formData.nameAr,
                nameEn: formData.nameEn,
                jobTitle: formData.jobTitle,
                phone: formData.phone,
            });

            // Refresh context and show success
            await refreshUserProfile();
            setMessage('Profile updated successfully!');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });

        } catch (err: any) {
            setError(err.message || 'An error occurred while updating the profile.');
        } finally {
            setIsLoading(false);
        }
    };

    if (authLoading) {
        return <div className="p-8 text-center">Loading Settings...</div>;
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-8 border border-card-border">
            <h1 className="text-2xl font-bold text-primary-dark mb-6">إعدادات الحساب</h1>
            <form onSubmit={handleFormSubmit} className="space-y-8">
                <fieldset className="border p-4 rounded-lg">
                    <legend className="px-2 font-semibold">المعلومات الشخصية</legend>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                        <div className="md:col-span-1 flex flex-col items-center">
                             <img
                                src={photoPreview || `https://ui-avatars.com/api/?name=${formData.nameEn || 'U'}&background=0F3D3E&color=fff&size=128`}
                                alt="Profile Avatar"
                                className="h-32 w-32 rounded-full object-cover border-4 border-primary-light"
                            />
                            <label htmlFor="photo-upload" className="cursor-pointer mt-4 text-sm font-medium text-primary-dark hover:underline">
                                تغيير الصورة
                            </label>
                            <input id="photo-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="nameAr" className="block text-sm font-medium">الاسم (عربي)</label>
                                <input type="text" name="nameAr" id="nameAr" value={formData.nameAr} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                            </div>
                            <div>
                                <label htmlFor="nameEn" className="block text-sm font-medium">الاسم (انجليزي)</label>
                                <input type="text" name="nameEn" id="nameEn" value={formData.nameEn} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="jobTitle" className="block text-sm font-medium">المسمى الوظيفي</label>
                                <input type="text" name="jobTitle" id="jobTitle" value={formData.jobTitle} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="phone" className="block text-sm font-medium">رقم الهاتف</label>
                                <input type="tel" name="phone" id="phone" value={formData.phone} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                            </div>
                        </div>
                    </div>
                </fieldset>
                {/* Account Security Fieldset remains the same */}
                <fieldset className="border p-4 rounded-lg">
                    <legend className="px-2 font-semibold">أمان الحساب</legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label htmlFor="email" className="block text-sm font-medium">البريد الإلكتروني</label>
                            <input type="email" id="email" value={user?.email || ''} readOnly className="mt-1 w-full p-2 border bg-gray-100 rounded-md" />
                        </div>
                        <div>
                             <label htmlFor="currentPassword">كلمة المرور الحالية</label>
                             <input type="password" name="currentPassword" id="currentPassword" value={passwordData.currentPassword} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                        </div>
                        <div />
                        <div>
                             <label htmlFor="newPassword">كلمة المرور الجديدة</label>
                             <input type="password" name="newPassword" id="newPassword" value={passwordData.newPassword} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                        </div>
                        <div>
                             <label htmlFor="confirmPassword">تأكيد كلمة المرور الجديدة</label>
                             <input type="password" name="confirmPassword" id="confirmPassword" value={passwordData.confirmPassword} onChange={handleInputChange} className="mt-1 w-full p-2 border rounded-md" />
                        </div>
                    </div>
                </fieldset>
                {message && <p className="text-center text-sm text-green-600 p-3 bg-green-50 rounded-md">{message}</p>}
                {error && <p className="text-center text-sm text-red-600 p-3 bg-red-50 rounded-md">{error}</p>}
                <div className="flex justify-end">
                    <button type="submit" className="bg-primary-dark text-white font-bold py-2 px-6 rounded-lg" disabled={isLoading}>
                        {isLoading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SettingsContent;