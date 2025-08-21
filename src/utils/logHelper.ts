// src/utils/logHelper.ts
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

// Defines the types of actions we can log
type ActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';
// Defines the types of items that can be acted upon
type TargetType = 'Client' | 'User' | 'Role' | 'Rep' | 'Office' | 'Audit Office' | 'Task' | 'Profile' | 'System' | 'Service' | 'Report';

/**
 * Logs a user action to the audit_logs collection in Firestore.
 * @param actorId - The UID of the user performing the action.
 * @param actorName - The name of the user for easy display.
 * @param firmId - The firm ID to scope the log entry.
 * @param actionType - The type of action (e.g., 'CREATE', 'UPDATE').
 * @param targetType - The type of entity being affected (e.g., 'Client').
 * @param targetName - A descriptive name of the entity for the log message.
 */
export const logAction = async (
    actorId: string,
    actorName: string,
    firmId: string,
    actionType: ActionType,
    targetType: TargetType,
    targetName: string
) => {
    try {
        const logData = {
            actorId,
            actorName,
            firmId,
            actionType,
            targetType,
            targetName,
            timestamp: serverTimestamp() // Adds a server-side timestamp
        };
        await addDoc(collection(db, 'audit_logs'), logData);
    } catch (error) {
        console.error("Failed to write to audit log:", error);
    }
};