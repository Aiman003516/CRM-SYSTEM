// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import { onAuthStateChanged, type User, signOut, type Auth } from 'firebase/auth';
import { Firestore, doc, getDoc, collection, query, where, onSnapshot, writeBatch, orderBy, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { Permissions } from '../types'; // <-- CORRECTED IMPORT PATH

interface UserProfile {
    role: string;
    roleId: string;
    firmId: string;
    nameAr: string;
    nameEn: string;
    status: 'Active' | 'Inactive' | 'Pending';
    jobTitle?: string;
    phone?: string;
}
interface Notification {
    id: string;
    message: string;
    link: string;
    isRead: boolean;
    createdAt: any;
    firmId: string;
}
interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    firmId: string | null;
    permissions: Permissions | null;
    authLoading: boolean;
    notifications: Notification[];
    logout: () => Promise<void>;
    refreshUserProfile: () => Promise<void>;
    markNotificationAsRead: (id: string) => Promise<void>;
    markAllNotificationsAsRead: () => Promise<void>;
    hasPermission: (resource: keyof Permissions, level: 'read' | 'write') => boolean;
    updateCurrentPermissions: (newPermissions: Permissions) => void;
    auth: Auth;
    db: Firestore;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [firmId, setFirmId] = useState<string | null>(null);
    const [permissions, setPermissions] = useState<Permissions | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        let notificationUnsubscribe: (() => void) | null = null;
        const authUnsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setAuthLoading(true); // <-- FIX APPLIED HERE
            console.log("AuthContext: Starting authentication check...");
            setUser(currentUser);
            if (notificationUnsubscribe) notificationUnsubscribe();

            if (currentUser) {
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDoc = await getDoc(userDocRef);
                
                if (!userDoc.exists()) {
                    console.error("AuthContext FATAL ERROR: User document does not exist for authenticated user.", { uid: currentUser.uid });
                    setPermissions(null);
                    setAuthLoading(false);
                    return;
                }

                const profile = userDoc.data() as UserProfile;
                setUserProfile(profile);
                setFirmId(profile.firmId);

                if (!profile.roleId) {
                    console.error("AuthContext FATAL ERROR: User profile is missing 'roleId'.", profile);
                    setPermissions(null);
                    setAuthLoading(false);
                    return;
                }
                
                const roleDocRef = doc(db, 'roles', profile.roleId);
                const roleDoc = await getDoc(roleDocRef);

                if (!roleDoc.exists()) {
                    console.error("AuthContext FATAL ERROR: Role document not found for roleId:", profile.roleId);
                    setPermissions(null);
                    setAuthLoading(false);
                    return;
                }

                if (roleDoc.data().firmId !== profile.firmId) {
                    console.error("AuthContext FATAL ERROR: Role's firmId does not match user's firmId.");
                    setPermissions(null);
                    setAuthLoading(false);
                    return;
                }
                
                const loadedPermissions = roleDoc.data().permissions as Permissions;
                console.log("AuthContext SUCCESS: Successfully loaded permissions object.", loadedPermissions);
                setPermissions(loadedPermissions);

                if (profile.status === 'Pending') {
                    await updateDoc(userDocRef, { status: 'Active' });
                }
                
                const q = query(collection(db, "notifications"), where("userId", "==", currentUser.uid), where("firmId", "==", profile.firmId), orderBy("createdAt", "desc"));
                notificationUnsubscribe = onSnapshot(q, (snapshot) => {
                    setNotifications(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Notification)));
                });

            } else {
                setUserProfile(null);
                setFirmId(null);
                setPermissions(null);
                setNotifications([]);
            }
            setAuthLoading(false);
        });

        return () => {
            authUnsubscribe();
            if (notificationUnsubscribe) notificationUnsubscribe();
        };
    }, []);

    const hasPermission = useCallback((resource: keyof Permissions, level: 'read' | 'write'): boolean => {
        if (!permissions) {
            return false;
        }
        const userPermission = permissions[resource];
        if (level === 'read') return userPermission === 'read' || userPermission === 'write';
        if (level === 'write') return userPermission === 'write';
        return false;
    }, [permissions]);
    
    const updateCurrentPermissions = useCallback((newPermissions: Permissions) => {
        setPermissions(newPermissions);
    }, []);

    const logout = useCallback(async () => await signOut(auth), []);
    
    const markNotificationAsRead = useCallback(async (id: string) => {
        const notifRef = doc(db, 'notifications', id);
        await updateDoc(notifRef, { isRead: true });
    }, []);

    const markAllNotificationsAsRead = useCallback(async () => {
        const unreadNotifications = notifications.filter(n => !n.isRead);
        if (unreadNotifications.length === 0) return;
        const batch = writeBatch(db);
        unreadNotifications.forEach(notification => {
            const notifRef = doc(db, 'notifications', notification.id);
            batch.update(notifRef, { isRead: true });
        });
        await batch.commit();
    }, [notifications]);

    const refreshUserProfile = useCallback(async () => {
        if (user) {
            const userDocRef = doc(db, 'users', user.uid);
            const docSnap = await getDoc(userDocRef);
            if (docSnap.exists()) {
                const profile = docSnap.data() as UserProfile;
                setUserProfile(profile);
                setFirmId(profile.firmId);
                 if (profile.roleId) {
                    const roleDocRef = doc(db, 'roles', profile.roleId);
                    const roleDoc = await getDoc(roleDocRef);
                     if (roleDoc.exists() && roleDoc.data().firmId === profile.firmId) {
                        setPermissions(roleDoc.data().permissions as Permissions);
                    }
                }
            }
        }
    }, [user]);

    const value = {
        user, userProfile, firmId, permissions, authLoading, notifications,
        logout, refreshUserProfile, markNotificationAsRead, markAllNotificationsAsRead,
        hasPermission, updateCurrentPermissions,
        auth, db,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};