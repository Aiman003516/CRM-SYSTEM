// src/components/AuditLogContent.tsx
import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

// Defines the structure of a log entry
interface AuditLog {
    id: string;
    actorName: string;      // Corresponds to 'المدخل' or 'اخر معدل'
    actionType: string;
    targetType: string;
    targetName: string;
    timestamp: {
        toDate: () => Date; // Corresponds to 'تأريخ الإدخال' or 'اخر تأريخ التعديل'
    };
}

const AuditLogContent: React.FC = () => {
    const { firmId, hasPermission, authLoading } = useAuth();
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        // Don't fetch logs until we know the firmId
        if (!firmId) return;

        const fetchLogs = async () => {
            setIsLoading(true);
            // Create a query to get logs only for the current firm, ordered by most recent
            const q = query(
                collection(db, "audit_logs"), 
                where("firmId", "==", firmId), 
                orderBy("timestamp", "desc")
            );
            try {
                const snapshot = await getDocs(q);
                setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditLog)));
            } catch (error) {
                console.error("Error fetching audit logs:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchLogs();
    }, [firmId]);

    // Helper to style the action type badge
    const getActionStyle = (action: string) => {
        switch (action) {
            case 'CREATE': return 'bg-green-100 text-green-800';
            case 'UPDATE': return 'bg-blue-100 text-blue-800';
            case 'DELETE': return 'bg-red-100 text-red-800';
            case 'LOGIN': return 'bg-gray-200 text-gray-800';
            case 'LOGOUT': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };
    
    // Authorization and loading checks
    if (authLoading) return <div className="p-8 text-center">Loading...</div>;
    if (!hasPermission('audit_log', 'read')) {
        return <div className="p-8 text-center text-red-500">ليس لديك الصلاحية لعرض هذه الصفحة.</div>;
    }

    return (
        <main className="flex-1">
            <div className="bg-white rounded-lg shadow-lg p-6 border border-card-border">
                <h2 className="text-xl font-semibold text-primary-dark mb-4">السجل الرقابي (سجل الإجراءات)</h2>
                {/* This div makes the table scrollable horizontally on small screens */}
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="text-right py-3 px-4 font-semibold text-sm">المستخدم (المدخل/المعدل)</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm">نوع الإجراء</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm">البيان والتفاصيل</th>
                                <th className="text-right py-3 px-4 font-semibold text-sm">التاريخ والوقت</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={4} className="text-center p-8">جاري تحميل السجلات...</td></tr>
                            ) : logs.length === 0 ? (
                                <tr><td colSpan={4} className="text-center p-8 text-gray-500">لا توجد سجلات لعرضها.</td></tr>
                            ) : logs.map(log => (
                                <tr key={log.id} className="border-b hover:bg-gray-50">
                                    <td className="py-3 px-4 font-medium whitespace-nowrap">{log.actorName}</td>
                                    <td className="py-3 px-4">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getActionStyle(log.actionType)}`}>
                                            {log.actionType}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-sm">
                                        {`قام بـ "${log.actionType}" على ${log.targetType}: "${log.targetName}"`}
                                    </td>
                                    <td className="py-3 px-4 text-sm text-gray-500 whitespace-nowrap" dir="ltr">
                                        {log.timestamp?.toDate().toLocaleString('en-GB')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
};

export default AuditLogContent;