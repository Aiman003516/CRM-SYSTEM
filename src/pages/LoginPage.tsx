// src/pages/LoginPage.tsx
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext'; // Removed .tsx extension
import { signInWithEmailAndPassword } from 'firebase/auth'; // Import specific auth function

// Removed LoginPageProps interface as setCurrentView will be taken from context
// interface LoginPageProps {
//     setCurrentView: (view: string) => void;
// }

const LoginPage: React.FC = () => { // Removed setCurrentView from props destructuring
    const { auth, setCurrentView, goBack, canGoBack } = useAuth(); // Get auth, setCurrentView, goBack, canGoBack from context
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        if (!auth) {
            setError('خطأ: خدمة المصادقة غير متوفرة. الرجاء التحقق من إعدادات Firebase.');
            setLoading(false);
            return;
        }

        try {
            await signInWithEmailAndPassword(auth, email, password);
            // AuthContext's onAuthStateChanged listener will handle redirection on success.
            // No explicit redirect here as AuthProvider manages the global view state.
        } catch (err: any) {
            console.error('Error during login:', err.message, err.code);
            let errorMessage = 'فشل تسجيل الدخول. يرجى التحقق من البريد الإلكتروني وكلمة المرور.';
            if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
                errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
            } else if (err.code === 'auth/invalid-email') {
                errorMessage = 'صيغة البريد الإلكتروني غير صحيحة.';
            } else if (err.code === 'auth/network-request-failed') {
                errorMessage = 'خطأ في الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت.';
            }
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-primary-light flex items-center justify-center min-h-screen p-4 sm:p-6 md:p-8 font-tajawal">
            <div className="bg-white p-6 sm:p-8 md:p-10 rounded-lg shadow-lg w-full max-w-sm sm:max-w-md lg:max-w-lg text-right relative">
                {/* Back button added here, using goBack from context */}
                {canGoBack && ( // Conditionally render back button
                    <button
                        type="button"
                        onClick={goBack} // Use goBack function from AuthContext
                        className="cursor-pointer absolute top-4 right-4 text-primary-dark hover:text-primary-medium transition-colors text-sm sm:text-base font-medium flex items-center"
                        aria-label="العودة إلى الصفحة الرئيسية"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 ml-1">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                        العودة
                    </button>
                )}


                <h2 className="text-2xl sm:text-3xl font-bold text-center text-primary-dark mb-2 mt-8">تسجيل الدخول</h2> {/* Adjusted margin-top */}
                <p className="text-center text-text-dark text-sm sm:text-base mb-6">
                    أو قم بـ <button type="button" onClick={() => setCurrentView('signup', true)} className="text-primary-medium hover:underline">إنشاء حساب جديد</button>
                </p>

                <form onSubmit={handleLogin}>
                    <div className="mb-2 sm:mb-3">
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
                    <div className="mb-2 sm:mb-3">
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
                    <div className="flex items-center justify-between mb-4 sm:mb-6">
                        <div className="flex items-center">
                            <input type="checkbox" id="rememberMe" name="rememberMe" className="form-checkbox h-4 w-4 sm:h-5 sm:w-5 rounded focus:ring-primary-medium ml-2" />
                            <label htmlFor="rememberMe" className="text-text-dark text-xs sm:text-sm cursor-pointer">تذكرني</label>
                        </div>
                        <a href="#" className="text-primary-medium hover:underline text-xs sm:text-sm">هل نسيت كلمة المرور؟</a>
                    </div>
                    {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}
                    <button
                        type="submit"
                        className="w-full bg-primary-medium text-text-light font-bold py-2.5 sm:py-3 px-4 rounded-md hover:bg-primary-medium-hover transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary-medium focus:ring-offset-2 text-base sm:text-lg cursor-pointer"
                        disabled={loading}
                    >
                        {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                    </button>
                </form>

                <div className="text-center text-text-dark my-4 sm:my-6 text-sm sm:text-base">
                    أو التسجيل بواسطة
                </div>

                <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-2 space-x-reverse">
                    <button type="button" className="flex items-center justify-center cursor-pointer w-full sm:w-1/2 social-button py-2.5 px-4 rounded-md border text-base font-medium hover:bg-gray-100 transition-colors duration-200">
                        <i className="fa-brands fa-github text-xl ml-3"></i> GitHub
                    </button>
                    <button type="button" className="flex items-center justify-center w-full cursor-pointer sm:w-1/2 social-button py-2.5 px-4 rounded-md border text-base font-medium hover:bg-gray-100 transition-colors duration-200">
                        <i className="fa-brands fa-twitter text-xl ml-3"></i> Twitter
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;