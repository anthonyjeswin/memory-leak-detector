import { createContext, useContext, useState, useEffect } from 'react';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    updateProfile,
    updatePassword
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                // Get additional user data from Firestore
                const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                const userData = userDoc.exists() ? userDoc.data() : {};

                const userObj = {
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    displayName: firebaseUser.displayName || userData.displayName,
                    ...userData
                };
                setUser(userObj);

                // Apply theme immediately on load
                const theme = userObj.settings?.theme || 'dark';
                if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
            } else {
                setUser(null);
                // Default to dark mode when logged out
                document.documentElement.classList.add('dark');
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    // Effect to watch user state changes and update theme dynamically
    useEffect(() => {
        if (user?.settings?.theme) {
            console.log('Applying theme:', user.settings.theme);
            if (user.settings.theme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        }
    }, [user?.settings?.theme]);

    const login = async (email, password) => {
        try {
            const result = await signInWithEmailAndPassword(auth, email, password);
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    const register = async (email, password, displayName) => {
        try {
            const result = await createUserWithEmailAndPassword(auth, email, password);

            // Update profile with display name
            await updateProfile(result.user, { displayName });

            // Create user document in Firestore
            await setDoc(doc(db, 'users', result.user.uid), {
                email,
                displayName,
                createdAt: serverTimestamp(),
                settings: {
                    notifications: true,
                    emailAlerts: true,
                    theme: 'dark'
                }
            });

            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    const updateUserData = async (data) => {
        try {
            if (!user) throw new Error('No user logged in');

            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, { ...data }, { merge: true });

            // If displayName is changed, update auth profile as well
            if (data.displayName && auth.currentUser) {
                await updateProfile(auth.currentUser, { displayName: data.displayName });
            }

            // Update local user state
            setUser(prev => ({ ...prev, ...data }));

            return { success: true };
        } catch (error) {
            console.error("Error updating user data:", error);
            return { success: false, error: error.message };
        }
    };

    const updateUserPassword = async (newPassword) => {
        try {
            if (!auth.currentUser) throw new Error('No user logged in');
            await updatePassword(auth.currentUser, newPassword);
            return { success: true };
        } catch (error) {
            console.error("Error updating password:", error);
            // Handle requirement for recent login
            if (error.code === 'auth/requires-recent-login') {
                return { success: false, error: 'Please log out and log back in to change your password.' };
            }
            return { success: false, error: error.message };
        }
    };

    const deleteUserAccount = async () => {
        try {
            if (!auth.currentUser) throw new Error('No user logged in');
            await import('firebase/auth').then(({ deleteUser }) =>
                deleteUser(auth.currentUser)
            );
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        updateUserData,
        updateUserPassword,
        deleteUserAccount,
        isAuthenticated: !!user
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
