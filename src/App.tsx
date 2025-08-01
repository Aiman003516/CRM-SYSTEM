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
import AdminDashboardContent from './components/AdminDashboardContent';
import ReportsContent from './components/ReportsContent';
// import AIReportGenerator from './components/AIReportGenerator'; // <-- REMOVED OLD IMPORT
import ReportEditor from './components/ReportEditor'; // <-- ADDED NEW IMPORT (File to be created)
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
import ServicesContent from './components/ServicesContent';
import ServiceFormPage from './components/ServiceFormPage';
import ReportMarketplace from './components/ReportMarketplace';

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
                {/* <Route path="reports/new" element={<AIReportGenerator />} /> */} {/* <-- REMOVED OLD ROUTE */}
                <Route path="reports/edit/:reportId" element={<ReportEditor />} /> {/* <-- ADDED NEW ROUTE for editor */}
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