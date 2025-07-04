// src/components/DashboardEntryPoint.tsx
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardEntryPoint: React.FC = () => {
    const { hasPermission, authLoading, permissions } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // Wait until the authentication check is complete AND the permissions object is available
        if (!authLoading && permissions) {
            // Check if the user has permission to see reports, which we use to identify an admin
            if (hasPermission('reports', 'read')) {
                // If they are an admin, redirect them to the admin dashboard
                navigate('/dashboard/admin-dashboard', { replace: true });
            } else {
                // Otherwise, they are a regular user, send them to the general overview
                navigate('/dashboard/overview', { replace: true });
            }
        }
    }, [authLoading, permissions, hasPermission, navigate]);

    // Render a full-page loading indicator while the check is in progress
    return (
        <div className="flex justify-center items-center h-full w-full">
            <p className="text-xl font-semibold text-gray-500">Loading Dashboard...</p>
        </div>
    );
};

export default DashboardEntryPoint;