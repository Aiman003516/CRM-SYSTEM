// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, signOut, type User, type Auth } from 'firebase/auth';
import {
    getFirestore,
    collection,
    doc,
    setDoc,
    serverTimestamp,
    type Firestore,
} from 'firebase/firestore';


declare const __firebase_config: string;
declare const __app_id: string;
declare const __initial_auth_token: string;

interface AuthContextType {
    currentUser: User | null;
    authLoading: boolean;
    auth: Auth | null;
    db: Firestore | null;
    userId: string | null;
    currentView: string;
    setCurrentView: (view: string, pushHistory?: boolean) => void;
    goBack: () => void; // New function to go back in app history
    canGoBack: boolean; // New boolean to indicate if back is possible
    logout: () => Promise<void>;
    firebaseFirestore: {
        collection: typeof collection;
        doc: typeof doc;
        setDoc: typeof setDoc;
        serverTimestamp: typeof serverTimestamp;
    } | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [authLoading, setAuthLoading] = useState<boolean>(true);
    const [auth, setAuth] = useState<Auth | null>(null);
    const [db, setDb] = useState<Firestore | null>(null);
    const [userId, setUserId] = useState<string | null>(null);

    // Internal state for the current view and history stack
    const [currentView, setCurrentViewInternal] = useState<string>('landing'); // Default initial view
    const [historyStack, setHistoryStack] = useState<string[]>([]); // To store previous views

    // Custom setCurrentView to manage internal history stack
    const setCurrentView = (view: string, pushHistory: boolean = true) => {
        console.log(`AuthContext: setCurrentView called. Target: ${view}, Current: ${currentView}, Push History: ${pushHistory}`);

        // Only push if we intend to push history AND the view is actually changing
        if (pushHistory && currentView !== view) {
            setHistoryStack(prevStack => {
                const newStack = [...prevStack]; // Push the *current* view before changing to new view
                if (newStack[newStack.length - 1] !== currentView) { // Avoid pushing duplicate consecutive views
                    newStack.push(currentView);
                }
                console.log('AuthContext: Pushed to history stack:', newStack);
                return newStack;
            });
        }
        // If we are NOT pushing history, and it's a change of view (e.g. auth redirect, initial load)
        // then we reset the history stack. This ensures no 'back' from initial state.
        else if (!pushHistory && currentView !== view) {
             setHistoryStack([]); // Clear stack for non-history-adding navigation
             console.log('AuthContext: History stack cleared for non-push navigation.');
        }

        // Always update the current view
        setCurrentViewInternal(view);
        console.log(`AuthContext: currentViewInternal updated to: ${view}`);
    };

    // Function to go back in internal history
    const goBack = () => {
        if (historyStack.length > 0) {
            setHistoryStack(prevStack => {
                const newStack = [...prevStack];
                const previousView = newStack.pop(); // Get the last view from stack
                console.log('AuthContext: Popped from history stack. New stack:', newStack, 'Previous view:', previousView);
                if (previousView) {
                    setCurrentViewInternal(previousView); // Set the previous view
                } else {
                    setCurrentViewInternal('landing'); // Fallback if somehow empty after pop
                }
                return newStack;
            });
        } else {
            setCurrentViewInternal('landing'); // If stack is empty, always go to landing
            console.log('AuthContext: History stack empty, defaulting to landing.');
        }
    };

    // Determine if back button should be enabled
    const canGoBack = historyStack.length > 0;

    useEffect(() => {
        let app: FirebaseApp;
        let authInstance: Auth;
        let dbInstance: Firestore;

        try {
            const parsedFirebaseConfig = typeof __firebase_config !== 'undefined'
                ? JSON.parse(__firebase_config)
                : {};

            app = initializeApp(parsedFirebaseConfig);
            authInstance = getAuth(app);
            dbInstance = getFirestore(app);

            setAuth(authInstance);
            setDb(dbInstance);

            const unsubscribe = authInstance.onAuthStateChanged(async (user) => {
                if (user) {
                    setCurrentUser(user);
                    setUserId(user.uid);
                    console.log('AuthContext: User logged in. Setting view to dashboard (no history push).');
                    setCurrentView('dashboard', false); // Do not push history, reset stack
                } else {
                    try {
                        const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : '';
                        if (initialAuthToken) {
                            await signInWithCustomToken(authInstance, initialAuthToken);
                        } else {
                            await signInAnonymously(authInstance);
                        }
                    } catch (error) {
                        console.error("Firebase Auth error during anonymous/custom sign-in:", error);
                    }
                    setCurrentUser(null);
                    setUserId(null);
                    console.log('AuthContext: User logged out or no user. Setting view to landing (no history push).');
                    setCurrentView('landing', false); // Do not push history, reset stack
                }
                setAuthLoading(false);
                console.log('AuthContext: Auth loading finished.');
            });

            // IMPORTANT: Removed all window.history listeners (popstate, hashchange)
            // as we are now managing history internally within React state.

            return () => {
                unsubscribe();
                console.log('AuthContext: Cleanup: Removed auth listener.');
            };
        } catch (error) {
            console.error("AuthContext: Failed to initialize Firebase:", error);
            setAuthLoading(false);
            setAuth(null);
            setDb(null);
            setCurrentView('landing', false); // Ensure view is landing even on init error, reset stack
            console.log('AuthContext: Firebase init error. Setting view to landing.');
        }
    }, []); // Empty dependency array means this effect runs once on mount

    const logout = async () => {
        if (auth) {
            try {
                await signOut(auth);
                setCurrentUser(null);
                setUserId(null);
                setCurrentView('landing', false); // Go to landing page, reset history
                console.log('AuthContext: User logged out successfully.');
            } catch (error) {
                console.error('AuthContext: Error during logout:', error);
                console.log('فشل تسجيل الخروج. يرجى المحاولة مرة أخرى.');
            }
        } else {
            console.log('AuthContext: Auth service not available for logout.');
        }
    };

    const value = {
        currentUser,
        authLoading,
        auth,
        db,
        userId,
        currentView, // This is the state that AppContent consumes
        setCurrentView,
        goBack, // Provide goBack
        canGoBack, // Provide canGoBack
        logout,
        firebaseFirestore: db ? {
            collection,
            doc,
            setDoc,
            serverTimestamp
        } : null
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