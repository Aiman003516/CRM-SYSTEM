// src/App.tsx
import React, {type ReactNode, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LayoutProvider } from './context/LayoutContext';

// Import Pages
import DashboardLayout from './layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import LandingPage from './pages/LandingPage';
import DashboardContent from './components/DashboardContent';
import AdminDashboardContent from './components/AdminDashboardContent';
import ReportsContent from './components/ReportsContent';
import SettingsContent from './components/SettingsContent';
import ProfileContent from './components/ProfileContent';
import UsersDataContent from './components/UsersDataContent';
import RolesManagementContent from './components/RolesManagementContent';
import ClientsDataContent from './components/ClientsDataContent';
import ClientFormPage from './components/ClientFormPage';
import RepsDataContent from './components/RepsDataContent';
import OfficeDataContent from './components/OfficeDataContent';
import AuditOfficesContent from './components/AuditOfficesContent';
import AssignRolePage from './components/AssignRolePage';
import BulkAddUsersPage from './components/BulkAddUsersPage';
import TasksContent from './components/TasksContent';
import AuditLogContent from './components/AuditLogContent';

const ProtectedRoute: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) {
        return <div className="flex justify-center items-center h-screen">Loading...</div>;
    }
    return user ? <>{children}</> : <Navigate to="/login" />;
};

const PublicRoute: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) {
        return <div className="flex justify-center items-center h-screen">Loading...</div>;
    }
    return !user ? <>{children}</> : <Navigate to="/dashboard" />;
};

// --- NEW: Smart redirect component for the dashboard index ---
const DashboardIndex: React.FC = () => {
    const { hasPermission, authLoading } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!authLoading) {
            if (hasPermission('reports', 'read')) {
                // User is an admin/manager
                navigate('/dashboard/admin-dashboard', { replace: true });
            } else {
                // User is a regular employee
                navigate('/dashboard/overview', { replace: true });
            }
        }
    }, [authLoading, hasPermission, navigate]);
    
    // Render a loading indicator while the redirect is being determined
    return <div className="flex justify-center items-center h-full">Loading Dashboard...</div>;
};

const AppContent: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />

            <Route path="/dashboard" element={
                <ProtectedRoute>
                    <LayoutProvider>
                        <DashboardLayout />
                    </LayoutProvider>
                </ProtectedRoute>
            }>
                {/* --- UPDATED: The index route now uses the smart redirect component --- */}
                <Route index element={<DashboardIndex />} />
                <Route path="overview" element={<DashboardContent />} />
                <Route path="admin-dashboard" element={<AdminDashboardContent />} />
                <Route path="reports" element={<ReportsContent />} />
                <Route path="settings" element={<SettingsContent />} />
                <Route path="profile" element={<ProfileContent />} />
                <Route path="users" element={<UsersDataContent />} />
                <Route path="users/assign-role/:userId" element={<AssignRolePage />} />
                <Route path="users/bulk-add" element={<BulkAddUsersPage />} />
                <Route path="roles-management" element={<RolesManagementContent />} />
                <Route path="clients" element={<ClientsDataContent />} />
                <Route path="clients/add" element={<ClientFormPage />} />
                <Route path="clients/edit/:clientId" element={<ClientFormPage />} />
                <Route path="reps" element={<RepsDataContent />} />
                <Route path="office-data" element={<OfficeDataContent />} />
                <Route path="audit-offices" element={<AuditOfficesContent />} />
                <Route path="tasks" element={<TasksContent />} />
                <Route path="audit-log" element={<AuditLogContent />} />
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