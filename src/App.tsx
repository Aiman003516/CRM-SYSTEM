// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';

// Layout
import DashboardLayout from './layout/DashboardLayout.tsx';

// Page Components (These remain as pages)
import LandingPage from './pages/LandingPage.tsx';
import LoginPage from './pages/LoginPage.tsx';
import SignupPage from './pages/SignupPage.tsx';

// Dashboard Content Components
import DashboardContent from './components/DashboardContent.tsx';
import ReportsContent from './components/ReportsContent.tsx';
import OfficeDataContent from './components/OfficeDataContent.tsx';
import RepsDataContent from './components/RepsDataContent.tsx';
import UsersDataContent from './components/UsersDataContent.tsx';
import ClientsDataContent from './components/ClientsDataContent.tsx';
import ClientFormPage from './components/ClientFormPage.tsx';
import AuditOfficesContent from './components/AuditOfficesContent.tsx';
import ProfileContent from './components/ProfileContent.tsx';   // <-- Import Profile Component
import SettingsContent from './components/SettingsContent.tsx'; // <-- Import Settings Component
import ModuleContent from './components/ModuleContent.tsx';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="p-8">Loading...</div>;
    if (!user) return <Navigate to="/login" replace />;
    return children;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="p-8">Loading...</div>;
    if (user) return <Navigate to="/dashboard" replace />;
    return children;
};

const AppContent: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />
            
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="overview" replace />} />
                <Route path="overview" element={<DashboardContent />} />
                
                {/* --- NEW ROUTES --- */}
                <Route path="profile" element={<ProfileContent />} />
                <Route path="settings" element={<SettingsContent />} />

                <Route path="reports" element={<ReportsContent />} />
                <Route path="office-data" element={<OfficeDataContent />} />
                <Route path="clients" element={<ClientsDataContent />} />
                <Route path="clients/add" element={<ClientFormPage />} />
                <Route path="clients/edit/:clientId" element={<ClientFormPage />} />
                <Route path="users" element={<UsersDataContent />} />
                <Route path="reps" element={<RepsDataContent />} />
                <Route path="audit-offices" element={<AuditOfficesContent />} />
                <Route path="tasks" element={<ModuleContent title="المهام" description="." content="." />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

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