// src/App.tsx
import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import HomePage from './pages/HomePage';

const AppContent: React.FC = () => {
    const { currentView, setCurrentView, authLoading } = useAuth();

    console.log('AppContent: Current view from AuthContext:', currentView);

    if (authLoading) {
        console.log('AppContent: Auth is loading...');
        return (
            <div className="min-h-screen flex items-center justify-center bg-primary-light font-tajawal text-primary-dark">
                جاري التحميل...
            </div>
        );
    }

    const renderCurrentView = () => {
        switch (currentView) {
            case 'landing':
                console.log('AppContent: Rendering LandingPage');
                return <LandingPage key="landing-page" />;
            case 'login':
                console.log('AppContent: Rendering LoginPage');
                return <LoginPage key="login-page" />;
            case 'signup':
                console.log('AppContent: Rendering SignupPage');
                return <SignupPage key="signup-page" />;
            case 'dashboard':
                console.log('AppContent: Rendering HomePage');
                return <HomePage key="dashboard-page" setCurrentView={setCurrentView} />;
            default:
                console.log('AppContent: Rendering default LandingPage (unknown view)');
                return <LandingPage key="landing-default" />;
        }
    };

    return (
        <>
            {renderCurrentView()}
        </>
    );
};

const App: React.FC = () => {
    console.log('App: App component rendered');
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
};

export default App;