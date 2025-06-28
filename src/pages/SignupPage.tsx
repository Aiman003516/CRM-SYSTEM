// src/pages/SignupPage.tsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, writeBatch, serverTimestamp, collection } from 'firebase/firestore';
import { useNavigate, useSearchParams } from 'react-router-dom';

const SignupPage: React.FC = () => {
    const { auth, db } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // State for the form fields
    const [firmName, setFirmName] = useState(''); 
    const [nameAr, setNameAr] = useState('');
    const [nameEn, setNameEn] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    
    // State to hold the selected plan from the URL
    const [selectedPlan, setSelectedPlan] = useState('basic');

    // useEffect to read the plan from the URL when the component loads
    useEffect(() => {
        const planFromUrl = searchParams.get('plan');
        if (planFromUrl && ['basic', 'pro', 'premium'].includes(planFromUrl)) {
            setSelectedPlan(planFromUrl);
        }
        // If no plan is in the URL, it defaults to 'basic'
    }, [searchParams]);


    const handleFirmSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!firmName.trim()) {
            setError('يرجى إدخال اسم الشركة.');
            return;
        }
        if (password !== confirmPassword) {
            setError('كلمة المرور وتأكيد كلمة المرور غير متطابقتين.');
            return;
        }
        if (!agreeTerms) {
            setError('يجب الموافقة على شروط الخدمة.');
            return;
        }

        setLoading(true);
        console.log(`Starting firm signup process for plan: ${selectedPlan}`);

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            await updateProfile(user, { displayName: nameEn });

            const batch = writeBatch(db);

            // Create the Firm Document, now with the correct subscriptionType
            const firmRef = doc(collection(db, 'firms')); 
            batch.set(firmRef, {
                firmName: firmName,
                subscriptionType: selectedPlan, // <-- USE THE SELECTED PLAN HERE
                createdAt: serverTimestamp(),
                ownerUid: user.uid
            });

            // Create the Super Admin Role for this Firm
            const roleRef = doc(collection(db, 'roles')); 
            batch.set(roleRef, {
                name: 'Super Admin',
                firmId: firmRef.id, 
                permissions: { 
                    clients: 'write', users: 'write', reps: 'write',
                    offices: 'write', auditOffices: 'write', tasks: 'write',
                    reports: 'read', roles: 'write',
                }
            });

            // Create the User's Document in Firestore
            const userRef = doc(db, 'users', user.uid);
            batch.set(userRef, {
                nameAr: nameAr, nameEn: nameEn, email: email,
                firmId: firmRef.id,
                roleId: roleRef.id,
                status: 'Active',
                startDate: new Date().toISOString().split('T')[0],
                jobTitle: 'Administrator',
                phone: '',
            });

            await batch.commit();
            console.log("Batch committed successfully!");

            navigate('/dashboard');

        } catch (err: any) {
            console.error("ERROR during signup process:", err);
            setError(`An error occurred: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    // Helper to display a user-friendly plan name
    const getPlanDisplayName = (plan: string) => {
        if (plan === 'pro') return 'الاحترافية';
        if (plan === 'premium') return 'المميزة';
        return 'الأساسية';
    };

    return (
        <div className="bg-primary-light flex items-center justify-center min-h-screen p-4 font-tajawal">
            <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-lg text-right">
                <h2 className="text-3xl font-bold text-center text-primary-dark mb-1">إنشاء حساب شركة جديد</h2>
                <p className="text-center text-lg text-primary-medium mb-6">
                    أنت على وشك الاشتراك في الخطة <span className="font-bold">{getPlanDisplayName(selectedPlan)}</span>.
                </p>

                <form onSubmit={handleFirmSignup} className="space-y-4">
                    {/* ... (The rest of the form JSX remains the same) ... */}
                    <div>
                        <label htmlFor="firmName" className="block text-text-dark font-medium mb-2">اسم الشركة</label>
                        <input type="text" id="firmName" value={firmName} onChange={(e) => setFirmName(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="nameAr" className="block text-text-dark font-medium mb-2">الاسم (عربي)</label>
                        <input type="text" id="nameAr" value={nameAr} onChange={(e) => setNameAr(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="nameEn" className="block text-text-dark font-medium mb-2">الاسم (انجليزي)</label>
                        <input type="text" id="nameEn" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-text-dark font-medium mb-2">البريد الإلكتروني</label>
                        <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="password" className="block text-text-dark font-medium mb-2">كلمة المرور</label>
                        <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div>
                        <label htmlFor="confirmPassword" className="block text-text-dark font-medium mb-2">تأكيد كلمة المرور</label>
                        <input type="password" id="confirmPassword" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="w-full p-3 border rounded-md" />
                    </div>
                    <div className="flex items-center">
                        <input type="checkbox" id="agreeTerms" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} required className="ml-2" />
                        <label htmlFor="agreeTerms" className="text-text-dark text-sm">أوافق على <a href="#" className="text-primary-medium hover:underline">شروط الخدمة</a></label>
                    </div>
                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                    <button type="submit" className="w-full bg-primary-medium text-text-light font-bold py-3 rounded-md" disabled={loading}>
                        {loading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب الشركة'}
                    </button>
                </form>

            </div>
        </div>
    );
};

export default SignupPage;