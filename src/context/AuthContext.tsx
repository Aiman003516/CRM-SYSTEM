// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect,type ReactNode } from 'react';
import { onAuthStateChanged,type User, signOut,type Auth } from 'firebase/auth';
import { Firestore, doc, setDoc, serverTimestamp, collection } from 'firebase/firestore';
import { auth, db } from '../firebase'; // You need a firebase-config.js file to export your initialized firebase services

// Define a separate namespace-like object for Firestore functions
// This matches the structure you used in SignupPage.tsx
const firebaseFirestore = {
    doc,
    setDoc,
    serverTimestamp,
    collection,
};

interface AuthContextType {
    user: User | null;
    authLoading: boolean;
    logout: () => Promise<void>;
    auth: Auth;
    db: Firestore;
    firebaseFirestore: typeof firebaseFirestore;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        // This listener from Firebase Auth handles user state changes globally
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setAuthLoading(false);
        });

        // Cleanup subscription on unmount
        return () => unsubscribe();
    }, []);

    const logout = async () => {
        try {
            await signOut(auth);
            // After signing out, the onAuthStateChanged listener will set user to null,
            // and the routing logic in App.tsx will automatically redirect to a public page.
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };

    // The value provided to consuming components
    const value = {
        user,
        authLoading,
        logout,
        auth,
        db,
        firebaseFirestore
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