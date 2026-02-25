import {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    type ReactNode,
} from "react";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDocs,
    getDoc,
    setDoc,
    query,
    where,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { encrypt, decrypt } from "../lib/crypto";

const VERIFICATION_TOKEN = "vaultly_verification_v1";
const INACTIVITY_MS = 15 * 60 * 1000; // 15 minutes

export interface VaultItem {
    id: string;
    title: string;
    username: string;
    password: string;
    url: string;
    notes: string;
    category: string;
    favorite: boolean;
    createdAt: string;
    updatedAt: string;
}

interface VaultContextType {
    items: VaultItem[];
    loading: boolean;
    isUnlocked: boolean;
    needsSetup: boolean;
    fetchItems: () => Promise<void>;
    addItem: (item: Omit<VaultItem, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    updateItem: (id: string, item: Partial<VaultItem>) => Promise<void>;
    deleteItem: (id: string) => Promise<void>;
    getDecryptedPassword: (encryptedPw: string) => Promise<string>;
    setupMasterPassword: (password: string) => Promise<void>;
    unlockVault: (password: string) => Promise<boolean>;
    lockVault: () => void;
}

const VaultContext = createContext<VaultContextType | null>(null);

export function useVault() {
    const context = useContext(VaultContext);
    if (!context) throw new Error("useVault must be used within VaultProvider");
    return context;
}

export function VaultProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [items, setItems] = useState<VaultItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [masterPassword, setMasterPassword] = useState<string | null>(null);
    const [needsSetup, setNeedsSetup] = useState(false);

    const isUnlocked = masterPassword !== null;

    // Check if user has configured a master password
    useEffect(() => {
        if (!user) {
            setMasterPassword(null);
            setNeedsSetup(false);
            setItems([]);
            return;
        }
        (async () => {
            try {
                const snap = await getDoc(doc(db, "users", user.uid));
                if (snap.exists() && snap.data().masterVerification) {
                    setNeedsSetup(false);
                } else {
                    setNeedsSetup(true);
                }
            } catch {
                setNeedsSetup(true);
            }
        })();
    }, [user]);

    const fetchItems = useCallback(async () => {
        if (!user || !masterPassword) return;
        setLoading(true);
        try {
            const q = query(collection(db, "vault"), where("userId", "==", user.uid));
            const snapshot = await getDocs(q);
            const vaultItems: VaultItem[] = [];

            for (const docSnap of snapshot.docs) {
                const data = docSnap.data();
                try {
                    const decryptedTitle = await decrypt(data.title, masterPassword);
                    const decryptedUsername = await decrypt(data.username, masterPassword);
                    const decryptedUrl = data.url ? await decrypt(data.url, masterPassword) : "";
                    const decryptedNotes = data.notes ? await decrypt(data.notes, masterPassword) : "";

                    vaultItems.push({
                        id: docSnap.id,
                        title: decryptedTitle,
                        username: decryptedUsername,
                        password: data.password, // kept encrypted
                        url: decryptedUrl,
                        notes: decryptedNotes,
                        category: data.category || "general",
                        favorite: data.favorite || false,
                        createdAt: data.createdAt,
                        updatedAt: data.updatedAt,
                    });
                } catch {
                    console.warn("Failed to decrypt item:", docSnap.id);
                }
            }

            setItems(vaultItems);
        } catch (error) {
            console.error("Error fetching vault items:", error);
        } finally {
            setLoading(false);
        }
    }, [user, masterPassword]);

    // Auto-fetch when vault is unlocked
    useEffect(() => {
        if (user && masterPassword) {
            fetchItems();
        } else {
            setItems([]);
        }
    }, [user, masterPassword, fetchItems]);

    /**
     * First-time setup: encrypt a known token with the chosen master password
     * and store it in the user profile for future verification.
     */
    const setupMasterPassword = useCallback(
        async (password: string) => {
            const currentUser = user ?? auth.currentUser;
            if (!currentUser) throw new Error("Not signed in.");
            try {
                const verification = await encrypt(VERIFICATION_TOKEN, password);
                const userRef = doc(db, "users", currentUser.uid);
                const snap = await getDoc(userRef);
                if (snap.exists()) {
                    await setDoc(userRef, { masterVerification: verification }, { merge: true });
                } else {
                    await setDoc(userRef, {
                        email: currentUser.email ?? "",
                        displayName: currentUser.displayName ?? "",
                        role: "user",
                        createdAt: new Date().toISOString(),
                        lastLogin: new Date().toISOString(),
                        masterVerification: verification,
                    });
                }
                setMasterPassword(password);
                setNeedsSetup(false);
            } catch (err) {
                throw err;
            }
        },
        [user]
    );

    /**
     * Unlock vault by verifying the master password against the stored token.
     * Returns true on success, false on wrong password.
     */
    const unlockVault = useCallback(
        async (password: string): Promise<boolean> => {
            const currentUser = user ?? auth.currentUser;
            if (!currentUser) return false;
            try {
                const snap = await getDoc(doc(db, "users", currentUser.uid));
                if (!snap.exists()) return false;
                const verification = snap.data().masterVerification;
                if (!verification) return false;
                const decrypted = await decrypt(verification, password);
                if (decrypted === VERIFICATION_TOKEN) {
                    setMasterPassword(password);
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        },
        [user]
    );

    /** Lock vault — clear the master password and all decrypted items from memory. */
    const lockVault = useCallback(() => {
        setMasterPassword(null);
        setItems([]);
    }, []);

    // Auto-lock after 15 minutes of inactivity
    useEffect(() => {
        if (!isUnlocked) return;
        let timer: ReturnType<typeof setTimeout>;
        const reset = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                setMasterPassword(null);
                setItems([]);
            }, INACTIVITY_MS);
        };
        const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "click"] as const;
        events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
        reset();
        return () => {
            clearTimeout(timer);
            events.forEach((e) => window.removeEventListener(e, reset));
        };
    }, [isUnlocked]);

    const addItem = useCallback(
        async (item: Omit<VaultItem, "id" | "createdAt" | "updatedAt">) => {
            if (!user || !masterPassword) return;
            const now = new Date().toISOString();

            const encryptedData: Record<string, string | boolean> = {
                userId: user.uid,
                title: await encrypt(item.title, masterPassword),
                username: await encrypt(item.username, masterPassword),
                password: await encrypt(item.password, masterPassword),
                url: item.url ? await encrypt(item.url, masterPassword) : "",
                notes: item.notes ? await encrypt(item.notes, masterPassword) : "",
                category: item.category,
                favorite: item.favorite,
                createdAt: now,
                updatedAt: now,
            };

            const docRef = await addDoc(collection(db, "vault"), encryptedData);

            setItems((prev) => [
                ...prev,
                { ...item, id: docRef.id, createdAt: now, updatedAt: now },
            ]);
        },
        [user, masterPassword]
    );

    const updateItem = useCallback(
        async (id: string, item: Partial<VaultItem>) => {
            if (!user || !masterPassword) return;
            const now = new Date().toISOString();

            const encryptedUpdates: Record<string, string | boolean> = { updatedAt: now };
            if (item.title) encryptedUpdates.title = await encrypt(item.title, masterPassword);
            if (item.username) encryptedUpdates.username = await encrypt(item.username, masterPassword);
            if (item.password) encryptedUpdates.password = await encrypt(item.password, masterPassword);
            if (item.url !== undefined) encryptedUpdates.url = item.url ? await encrypt(item.url, masterPassword) : "";
            if (item.notes !== undefined) encryptedUpdates.notes = item.notes ? await encrypt(item.notes, masterPassword) : "";
            if (item.category) encryptedUpdates.category = item.category;
            if (item.favorite !== undefined) encryptedUpdates.favorite = item.favorite;

            await updateDoc(doc(db, "vault", id), encryptedUpdates);

            setItems((prev) =>
                prev.map((existing) =>
                    existing.id === id ? { ...existing, ...item, updatedAt: now } : existing
                )
            );
        },
        [user, masterPassword]
    );

    const deleteItem = useCallback(
        async (id: string) => {
            if (!user) return;
            await deleteDoc(doc(db, "vault", id));
            setItems((prev) => prev.filter((item) => item.id !== id));
        },
        [user]
    );

    const getDecryptedPassword = useCallback(
        async (encryptedPw: string) => {
            if (!masterPassword) return "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
            try {
                return await decrypt(encryptedPw, masterPassword);
            } catch {
                return "Decryption failed";
            }
        },
        [masterPassword]
    );

    return (
        <VaultContext.Provider
            value={{
                items,
                loading,
                isUnlocked,
                needsSetup,
                fetchItems,
                addItem,
                updateItem,
                deleteItem,
                getDecryptedPassword,
                setupMasterPassword,
                unlockVault,
                lockVault,
            }}
        >
            {children}
        </VaultContext.Provider>
    );
}
