// src/App.tsx
import React, {type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LayoutProvider } from './context/LayoutContext';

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
import DashboardEntryPoint from './components/DashboardEntryPoint'; // Import the new component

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
                {/* UPDATED: The index route now uses the smart entry point */}
                <Route index element={<DashboardEntryPoint />} />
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