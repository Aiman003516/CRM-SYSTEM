// src/pages/SignupPage.tsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext'; // Removed .tsx extension
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

// Removed SignupPageProps interface as setCurrentView will be taken from context
// interface SignupPageProps {
//     setCurrentView: (view: string) => void;
// }

const SignupPage: React.FC = () => { // Removed setCurrentView from direct destructuring and props
    const { auth, db, firebaseFirestore, goBack, canGoBack, setCurrentView } = useAuth(); // Get all needed functions from context
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        // Basic client-side validation
        if (!fullName || !email || !password || !confirmPassword) {
            setError('الرجاء تعبئة جميع الحقول المطلوبة.');
            setLoading(false);
            return;
        }

        if (password.length < 6) {
            setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
            setLoading(false);
            return;
        }

        if (password !== confirmPassword) {
            setError('كلمة المرور وتأكيد كلمة المرور غير متطابقتين.');
            setLoading(false);
            return;
        }

        if (!agreeTerms) {
            setError('يجب الموافقة على شروط الخدمة وسياسة الخصوصية.');
            setLoading(false);
            return;
        }

        // Ensure Firebase services are available from context
        if (!auth || !db || !firebaseFirestore) {
            setError('خطأ: خدمات Firebase غير متوفرة. الرجاء التحقق من إعدادات Firebase.');
            setLoading(false);
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            if (user) {
                // Update user's display name in Auth profile
                await updateProfile(user, { displayName: fullName });

                // Save user data to Firestore
                await firebaseFirestore.setDoc(firebaseFirestore.doc(firebaseFirestore.collection(db, 'users'), user.uid), {
                    fullName: fullName,
                    email: email,
                    createdAt: firebaseFirestore.serverTimestamp(),
                    profilePictureUrl: user.photoURL || 'https://via.placeholder.com/112/cccccc/FFFFFF?text=User'
                });
            }
            // AuthContext's onAuthStateChanged listener will automatically
            // change the view to 'dashboard' upon successful user creation/login.
        } catch (err: any) {
            console.error('Error during registration or Firestore save:', err.message, err.code);
            let errorMessage = 'فشل إنشاء الحساب. يرجرى المحاولة مرة أخرى.';
            if (err.code === 'auth/email-already-in-use') {
                errorMessage = 'هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول.';
            } else if (err.code === 'auth/weak-password') {
                errorMessage = 'كلمة المرور ضعيفة جداً. يرجى اختيار كلمة مرور أقوى.';
            } else if (err.code === 'auth/invalid-email') {
                errorMessage = 'تنسيق البريد الإلكتروني غير صالح.';
            } else if (err.code === 'permission-denied') {
                errorMessage = 'خطأ في الأذونات: لا يمكن حفظ بيانات المستخدم. يرجى التحقق من قواعد الأمان الخاصة بـ Firestore.';
            } else if (err.code === 'unavailable' || err.code === 'internal') {
                errorMessage = 'خطأ في الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت.';
            }
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-primary-light flex items-center justify-center min-h-screen p-4 sm:p-6 md:p-8 font-tajawal">
            <div className="bg-white p-6 sm:p-8 md:p-10 rounded-lg shadow-lg w-full max-w-sm sm:max-w-md lg:max-w-lg text-right relative">
                 {/* Conditionally render Back button based on canGoBack */}
                 {canGoBack && (
                    <button
                        type="button"
                        onClick={goBack} // Call the new goBack function from AuthContext
                        className="absolute top-4 right-4 text-primary-dark hover:text-primary-medium transition-colors text-sm sm:text-base font-medium flex items-center"
                        aria-label="العودة إلى الصفحة السابقة"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 ml-1">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                        العودة
                    </button>
                )}

                <h2 className="text-2xl sm:text-3xl font-bold text-center text-primary-dark mb-2 mt-8">إنشاء حساب</h2>
                <p className="text-center text-text-dark text-sm sm:text-base mb-6">
                    أو <button type="button" onClick={() => setCurrentView('login', true)} className="text-primary-medium hover:underline">تسجيل الدخول إلى حسابك الحالي</button>
                </p>

                <form onSubmit={handleSignup}>
                    <div className="mb-4">
                        <label htmlFor="fullName" className="block text-text-dark text-base sm:text-lg font-medium mb-2">الاسم الكامل</label>
                        <input
                            type="text"
                            id="fullName"
                            name="fullName"
                            placeholder="أدخل اسمك الكامل"
                            className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-medium text-right text-text-dark text-sm sm:text-base"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="email" className="block text-text-dark text-base sm:text-lg font-medium mb-2">البريد الإلكتروني</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="أدخل بريدك الإلكتروني"
                            className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-medium text-right text-text-dark text-sm sm:text-base"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="password" className="block text-text-dark text-base sm:text-lg font-medium mb-2">كلمة المرور</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="أدخل كلمة المرور"
                            className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-medium text-right text-text-dark text-sm sm:text-base"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-6">
                        <label htmlFor="confirmPassword" className="block text-text-dark text-base sm:text-lg font-medium mb-2">تأكيد كلمة المرور</label>
                        <input
                            type="password"
                            id="confirmPassword"
                            name="confirmPassword"
                            placeholder="أعد إدخال كلمة المرور"
                            className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-medium text-right text-text-dark text-sm sm:text-base"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>
                    <div className="mb-6 sm:mb-8 flex items-center justify-start">
                        <input
                            type="checkbox"
                            id="agreeTerms"
                            name="agreeTerms"
                            className="form-checkbox h-4 w-4 sm:h-5 sm:w-5 rounded focus:ring-primary-medium mr-2 ml-1"
                            checked={agreeTerms}
                            onChange={(e) => setAgreeTerms(e.target.checked)}
                            required
                        />
                        <label htmlFor="agreeTerms" className="text-text-dark text-xs sm:text-sm cursor-pointer ml-1">أوافق على</label>
                        <a href="#" className="text-primary-medium hover:underline text-xs sm:text-sm">شروط الخدمة</a>
                        <span className="text-text-dark text-xs sm:text-sm mr-1 ml-1">و</span>
                        <a href="#" className="text-primary-medium hover:underline text-xs sm:text-sm">سياسة الخصوصية</a>
                    </div>
                    {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}
                    <button
                        type="submit"
                        className="w-full bg-primary-medium text-text-light font-bold cursor-pointer py-2.5 sm:py-3 px-4 rounded-md hover:bg-primary-medium-hover transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary-medium focus:ring-offset-2 text-base sm:text-lg"
                        disabled={loading}
                    >
                        {loading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب'}
                    </button>
                </form>

                <div className="text-center text-text-dark my-4 sm:my-6 text-sm sm:text-base">
                    أو التسجيل بواسطة
                </div>

                <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-2 space-x-reverse">
                    <button type="button" className="flex items-center justify-center cursor-pointer w-full sm:w-1/2 social-button py-2.5 px-4 rounded-md border text-base font-medium hover:bg-gray-100 transition-colors duration-200">
                        <i className="fa-brands fa-github text-xl ml-3"></i> GitHub
                    </button>
                    <button type="button" className="flex items-center justify-center cursor-pointer w-full sm:w-1/2 social-button py-2.5 px-4 rounded-md border text-base font-medium hover:bg-gray-100 transition-colors duration-200">
                        <i className="fa-brands fa-twitter text-xl ml-3"></i> Twitter
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SignupPage;