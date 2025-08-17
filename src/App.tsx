// src/App.tsx
import './i18n'; // <-- INITIALIZE I18NEXT
import React, { type ReactNode, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LayoutProvider } from './context/LayoutContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import rtlPlugin from 'stylis-plugin-rtl';

import { CssBaseline, ThemeProvider } from "@mui/material";
import { ColorModeContext, useMode } from "./theme/theme";

// --- Your Page and Component Imports ---
import DashboardLayout from './layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import LandingPage from './pages/LandingPage';
import AdminDashboardContent from './components/dashboard/AdminDashboardContent';
import ReportsContent from './components/reports/ReportsContent';
import AnalysisStudio from './components/reports/AnalysisStudio';
import ReportDesigner from './components/reports/ReportDesigner';
import ReportViewer from './components/reports/ReportViewer';
import SettingsContent from './components/settings/SettingsContent';
import ProfileContent from './components/profile/ProfileContent';
import UsersDataContent from './components/users/UsersDataContent';
import RolesManagementContent from './components/users/RolesManagementContent';
import ClientsDataContent from './components/clients/ClientsDataContent';
import ClientFormPage from './components/clients/ClientFormPage';
import RepsDataContent from './components/reps/RepsDataContent';
import OfficeDataContent from './components/offices/OfficeDataContent';
import AuditOfficesContent from './components/offices/AuditOfficesContent';
import AssignRolePage from './components/users/AssignRolePage';
import BulkAddUsersPage from './components/users/BulkAddUsersPage';
import TasksContent from './components/tasks/TasksContent';
import AuditLogContent from './components/audit/AuditLogContent';
import ServicesContent from './components/services/ServicesContent';
import ServiceFormPage from './components/services/ServiceFormPage';
import ReportMarketplace from './components/reports/ReportMarketplace';

const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [rtlPlugin],
});
const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="flex justify-center items-center h-screen">Loading...</div>;
    return user ? <>{children}</> : <Navigate to="/login" />;
};

const PublicRoute: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, authLoading } = useAuth();
    if (authLoading) return <div className="flex justify-center items-center h-screen">Loading...</div>;
    return !user ? <>{children}</> : <Navigate to="/dashboard" />;
};

const AppContent: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><LayoutProvider><DashboardLayout /></LayoutProvider></ProtectedRoute>}>
                <Route index element={<AdminDashboardContent />} />
                <Route path="reports" element={<ReportsContent />} />
                <Route path="analysis-studio/:reportId" element={<AnalysisStudio />} />
                <Route path="report-designer/:reportId" element={<ReportDesigner />} />
                <Route path="reports/viewer" element={<ReportViewer />} />
                <Route path="report-marketplace" element={<ReportMarketplace />} />
                <Route path="settings" element={<SettingsContent />} />
                <Route path="profile" element={<ProfileContent />} />
                <Route path="users" element={<UsersDataContent />} />
                <Route path="users/assign-role/:userId" element={<AssignRolePage />} />
                <Route path="users/bulk-add" element={<BulkAddUsersPage />} />
                <Route path="roles-management" element={<RolesManagementContent />} />
                <Route path="clients" element={<ClientsDataContent />} />
                <Route path="clients/add" element={<ClientFormPage />} />
                <Route path="clients/edit/:clientId" element={<ClientFormPage />} />
                <Route path="clients/:clientId/add-service" element={<ServiceFormPage />} />
                <Route path="reps" element={<RepsDataContent />} />
                <Route path="office-data" element={<OfficeDataContent />} />
                <Route path="audit-offices" element={<AuditOfficesContent />} />
                <Route path="tasks" element={<TasksContent />} />
                <Route path="audit-log" element={<AuditLogContent />} />
                <Route path="services" element={<ServicesContent />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
};

const App: React.FC = () => {
    const { i18n } = useTranslation();
    const [theme, colorMode] = useMode();

    useEffect(() => {
        document.documentElement.dir = i18n.dir();
        document.documentElement.lang = i18n.language;
    }, [i18n, i18n.language]);

    return (
        <CacheProvider value={cacheRtl}>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <ColorModeContext.Provider value={colorMode}>
                        <ThemeProvider theme={theme}>
                            <CssBaseline />
                            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                                <AppContent />
                            </BrowserRouter>
                        </ThemeProvider>
                    </ColorModeContext.Provider>
                </AuthProvider>
            </QueryClientProvider>
        </CacheProvider>
    );
};

export default App;