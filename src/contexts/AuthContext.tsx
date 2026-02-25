import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    type User,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

interface UserProfile {
    email: string;
    displayName: string;
    role: "user" | "admin";
    createdAt: string;
    lastLogin: string;
}

interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    loading: boolean;
    isAdmin: boolean;
    register: (email: string, password: string, name: string) => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    const fetchProfile = useCallback(async (u: User) => {
        try {
            const snap = await getDoc(doc(db, "users", u.uid));
            if (snap.exists()) {
                const data = snap.data() as UserProfile;
                setUserProfile(data);
                setIsAdmin(data.role === "admin");
                setDoc(doc(db, "users", u.uid), { lastLogin: new Date().toISOString() }, { merge: true })
                    .catch(() => { /* non-critical */ });
            } else {
                setUserProfile({
                    email: u.email || "",
                    displayName: u.displayName || "",
                    role: "user",
                    createdAt: u.metadata.creationTime || new Date().toISOString(),
                    lastLogin: new Date().toISOString(),
                });
                setIsAdmin(false);
            }
        } catch {
            setUserProfile({
                email: u.email || "",
                displayName: u.displayName || "",
                role: "user",
                createdAt: u.metadata.creationTime || new Date().toISOString(),
                lastLogin: new Date().toISOString(),
            });
            setIsAdmin(false);
        }
    }, []);

    useEffect(() => {
        const safetyTimer = setTimeout(() => setLoading(false), 5000);
        const unsubscribe = onAuthStateChanged(auth, async (u) => {
            clearTimeout(safetyTimer);
            try {
                setUser(u);
                if (u) {
                    await fetchProfile(u);
                } else {
                    setUserProfile(null);
                    setIsAdmin(false);
                }
            } catch {
                setUserProfile(null);
                setIsAdmin(false);
            } finally {
                setLoading(false);
            }
        });
        return () => { clearTimeout(safetyTimer); unsubscribe(); };
    }, [fetchProfile]);

    async function register(email: string, password: string, name: string) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
    }

    async function login(email: string, password: string) {
        await signInWithEmailAndPassword(auth, email, password);
    }

    async function logout() {
        await signOut(auth);
        setUserProfile(null);
        setIsAdmin(false);
    }

    return (
        <AuthContext.Provider value={{ user, userProfile, loading, isAdmin, register, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
