// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import HomePage from './pages/HomePage';

// A component to protect routes that require authentication
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-primary-light font-tajawal text-primary-dark">
                جاري التحميل...
            </div>
        );
    }

    // If the user is not logged in, redirect them to the login page, saving the location they were trying to access
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // If the user is logged in, render the component they are trying to access
    return children;
};

// A component to handle routes that should only be accessible to non-logged-in users (e.g., login, signup)
const PublicOnlyRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();

    if (authLoading) {
        return (
             <div className="min-h-screen flex items-center justify-center bg-primary-light font-tajawal text-primary-dark">
                جاري التحميل...
            </div>
        );
    }

    // If the user is logged in, redirect them away from public-only pages to the dashboard
    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    // If the user is not logged in, render the public component
    return children;
};

// The AppContent component defines the routes of the application
const AppContent: React.FC = () => {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />

            {/* Protected Route for the main application dashboard */}
            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute>
                        <HomePage />
                    </ProtectedRoute>
                }
            />

            {/* Fallback route to redirect any unknown paths to the landing page */}
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

// The main App component wraps everything in the providers
const App: React.FC = () => {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppContent />
            </BrowserRouter>
        </AuthProvider>
    );
};

export default App;