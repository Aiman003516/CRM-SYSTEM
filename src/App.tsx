// src/App.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layout
import DashboardLayout from './layout/DashboardLayout';

// Page Components
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';

// Dashboard Content Components
import DashboardContent from './components/DashboardContent';
import ReportsContent from './components/ReportsContent';
import OfficeDataContent from './components/OfficeDataContent';
import RepsDataContent from './components/RepsDataContent';
import UsersDataContent from './components/UsersDataContent';
import ClientsDataContent from './components/ClientsDataContent';
import ClientFormPage from './components/ClientFormPage';
import AuditOfficesContent from './components/AuditOfficesContent';
import ProfileContent from './components/ProfileContent';
import SettingsContent from './components/SettingsContent';
import TasksContent from './components/TasksContent';
import RolesManagementContent from './components/RolesManagementContent';
import AuditLogContent from './components/AuditLogContent';
import BulkAddUsersPage from './components/BulkAddUsersPage'; // IMPORT ADDED


// --- Route Protection ---
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!user) return <Navigate to="/login" replace />;
    return children;
};

// NEW: Admin-only route protection
const AdminRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { hasPermission, authLoading } = useAuth();
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    // Check if the user has permission to manage roles or users
    if (!hasPermission('roles', 'write') && !hasPermission('users', 'write')) {
        return <Navigate to="/dashboard/overview" replace />;
    }
    return children;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (user) return <Navigate to="/dashboard" replace />;
    return children;
};

// --- App Routing ---
const AppContent: React.FC = () => {
    return (
        <Routes>
            {/* Public Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />
            
            {/* Protected Dashboard */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="overview" replace />} />
                <Route path="overview" element={<DashboardContent />} />
                <Route path="profile" element={<ProfileContent />} />
                <Route path="settings" element={<SettingsContent />} />
                <Route path="reports" element={<ReportsContent />} />
                <Route path="office-data" element={<OfficeDataContent />} />
                <Route path="clients" element={<ClientsDataContent />} />
                <Route path="clients/add" element={<ClientFormPage />} />
                <Route path="clients/edit/:clientId" element={<ClientFormPage />} />
                <Route path="users" element={<UsersDataContent />} />
                {/* START OF MODIFIED SECTION */}
                <Route path="users/bulk-add" element={<AdminRoute><BulkAddUsersPage /></AdminRoute>} />
                {/* END OF MODIFIED SECTION */}
                <Route path="reps" element={<RepsDataContent />} />
                <Route path="audit-offices" element={<AuditOfficesContent />} />
                <Route path="tasks" element={<TasksContent />} />
                <Route path="roles-management" element={<AdminRoute><RolesManagementContent /></AdminRoute>} />
                <Route path="audit-log" element={<AuditLogContent />} />
            </Route>
            
            {/* Fallback Route */}
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

// --- Main App Component ---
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