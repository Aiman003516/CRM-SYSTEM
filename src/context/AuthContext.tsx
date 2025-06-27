// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import { onAuthStateChanged, type User, signOut, type Auth } from 'firebase/auth';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase.ts';

// CORRECTED: UserProfile interface now matches the data in your Firestore 'users' collection
interface UserProfile {
    role: 'Manager' | 'Employee';
    nameAr: string;
    nameEn: string;
    // Add any other fields you store in the user's document
}

interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    authLoading: boolean;
    logout: () => Promise<void>;
    refreshUserProfile: () => Promise<void>; // Function to allow components to refetch profile
    auth: Auth;
    db: Firestore;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [authLoading, setAuthLoading] = useState(true);

    const fetchUserProfile = useCallback(async (currentUser: User | null) => {
        if (currentUser) {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
                setUserProfile(userDoc.data() as UserProfile);
            } else {
                console.log("No user profile found in Firestore for UID:", currentUser.uid);
                setUserProfile(null);
            }
        } else {
            setUserProfile(null);
        }
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            await fetchUserProfile(currentUser);
            setAuthLoading(false);
        });

        return () => unsubscribe();
    }, [fetchUserProfile]);

    const logout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };

    const refreshUserProfile = useCallback(async () => {
        if (user) {
           await fetchUserProfile(user);
        }
    }, [user, fetchUserProfile]);


    const value = {
        user,
        userProfile,
        authLoading,
        logout,
        refreshUserProfile, // Expose the function via context
        auth,
        db,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};