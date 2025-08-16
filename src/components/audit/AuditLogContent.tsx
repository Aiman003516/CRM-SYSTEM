// src/components/AuditLogContent.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';

import { ResourceDataTable, type ColumnDefinition } from '../shared/ResourceDataTable';
import type { FilterRule, FieldOption } from '../../types';
import type { TableDensity } from '../shared/DensityMenu';

import { Box, Typography, CircularProgress, Chip } from '@mui/material';

// Defines the structure of a log entry
interface AuditLog {
    id: string;
    actorName: string;
    actionType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';
    targetType: string;
    targetName: string;
    firmId: string;
    timestamp: Timestamp;
}

// --- Data Fetching ---
const fetchLogs = async (firmId: string): Promise<AuditLog[]> => {
    if (!firmId) throw new Error("Firm ID is required.");
    
    const logsQuery = query(
        collection(db, "audit_logs"),
        where("firmId", "==", firmId),
        orderBy("timestamp", "desc")
    );
    const snapshot = await getDocs(logsQuery);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditLog));
};

const AuditLogContent: React.FC = () => {
    const { user, firmId, hasPermission, authLoading } = useAuth();

    // --- State Management for UI Controls ---
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [appliedFilters, setAppliedFilters] = useState<FilterRule[]>([]);
    const [density, setDensity] = useState<TableDensity>('compact');
    const [visibleColumnKeys, setVisibleColumnKeys] = useState<string[] | null>(null);

    // --- Data and Preferences Loading ---
    useEffect(() => {
        if (user) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'auditLogTable');
            getDoc(prefDocRef).then(docSnap => {
                if (docSnap.exists() && docSnap.data().visibleColumns) {
                    setVisibleColumnKeys(docSnap.data().visibleColumns);
                } else {
                    // Default visible columns
                    setVisibleColumnKeys(['actorName', 'actionType', 'details', 'timestamp']);
                }
            });
        }
    }, [user]);

    const { data: logs, isLoading, error } = useQuery({
        queryKey: ['auditLogs', firmId, appliedFilters],
        // Note: For server-side filtering, appliedFilters would be passed to fetchLogs
        queryFn: () => fetchLogs(firmId!),
        enabled: !!firmId,
    });

    // --- Column and Filter Definitions ---
    const allAuditLogColumns: ColumnDefinition<AuditLog>[] = useMemo(() => [
        { key: 'actorName', label: 'المستخدم' },
        {
            key: 'actionType',
            label: 'نوع الإجراء',
            render: (log: AuditLog) => {
                const chipProps = {
                    CREATE: { label: 'إنشاء', color: 'success' },
                    UPDATE: { label: 'تعديل', color: 'primary' },
                    DELETE: { label: 'حذف', color: 'error' },
                    LOGIN: { label: 'تسجيل دخول', color: 'info' },
                    LOGOUT: { label: 'تسجيل خروج', color: 'warning' }
                }[log.actionType] || { label: log.actionType, color: 'default' };

                return <Chip label={chipProps.label} color={chipProps.color as any} size="small" />;
            }
        },
        {
            key: 'details',
            label: 'البيان والتفاصيل',
            render: (log: AuditLog) => `"${log.targetType}" على: "${log.targetName}"`
        },
        {
            key: 'timestamp',
            label: 'التاريخ والوقت',
            render: (log: AuditLog) => log.timestamp?.toDate().toLocaleString('ar-SA')
        },
    ], []);

    const auditLogFieldOptions: FieldOption[] = useMemo(() => [
        { value: 'actorName', label: 'اسم المستخدم', type: 'string' },
        { value: 'actionType', label: 'نوع الإجراء', type: 'select', options: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'] },
        { value: 'targetType', label: 'نوع البيان', type: 'string' },
    ], []);

    const filteredLogs = useMemo(() => {
        if (!logs) return [];
        let filteredData = [...logs];

        // Client-side search
        if (searchTerm) {
            const lowercasedFilter = searchTerm.toLowerCase();
            filteredData = filteredData.filter(log =>
                Object.values(log).some(value =>
                    String(value).toLowerCase().includes(lowercasedFilter)
                )
            );
        }
        // Client-side filtering (if not handled by backend)
        if(appliedFilters.length > 0) {
             filteredData = filteredData.filter(log => {
                return appliedFilters.every(filter => {
                    const logValue = (log as any)[filter.field];
                    if (filter.operator === '==') return logValue === filter.value;
                    // Add other operators if needed
                    return true;
                });
            });
        }

        return filteredData;
    }, [logs, searchTerm, appliedFilters]);
    
    const handleSaveColumnPreferences = async () => {
        if (user && visibleColumnKeys) {
            const prefDocRef = doc(db, 'users', user.uid, 'preferences', 'auditLogTable');
            try {
                await setDoc(prefDocRef, { visibleColumns: visibleColumnKeys });
            } catch (error) {
                console.error("Error saving preferences:", error);
            }
        }
    };
    
    // --- Render Logic ---
    if (authLoading || !visibleColumnKeys) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress /></Box>;
    }

    if (!hasPermission('audit_log', 'read')) {
        return <Box sx={{ p: 8, textAlign: 'center' }}><Typography color="error">ليس لديك الصلاحية لعرض هذه الصفحة.</Typography></Box>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <ResourceDataTable
                resourceName="السجل الرقابي"
                resourceSubtitle="عرض جميع الإجراءات والتغييرات التي تمت في النظام"
                allColumns={allAuditLogColumns}
                visibleColumnKeys={visibleColumnKeys}
                onVisibleColumnKeysChange={setVisibleColumnKeys}
                onSaveColumnPreferences={handleSaveColumnPreferences}
                data={filteredLogs}
                isLoading={isLoading}
                error={error as Error | null}
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                // --- Disable write/edit actions for this read-only view ---
                canWrite={false}
                onAdd={() => {}} // No-op
                customToolbarActions={<Box />} // Hides the default "Add" button
                onDelete={() => {}} // No-op
                onRowDoubleClick={() => {}} // No-op
                // --- Standard table controls ---
                filterFieldOptions={auditLogFieldOptions}
                onApplyFilters={setAppliedFilters}
                tableDensity={density}
                onDensityChange={setDensity}
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                onExport={() => alert("Export functionality not yet implemented.")}
            />
        </Box>
    );
};

export default AuditLogContent;