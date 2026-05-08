import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db, handleFirestoreError } from "./firebase";
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut, setPersistence, browserLocalPersistence } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  error: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Force local persistence to avoid session loss on tab close/refresh
    setPersistence(auth, browserLocalPersistence).catch(console.error);

    const unsubscribe = onAuthStateChanged(auth, async (authenticatedUser) => {
      try {
        setError(null);
        if (authenticatedUser) {
          // Identify user first to keep the session "logged in" even if profile fetch is slow
          setUser(authenticatedUser);
          
          try {
            const userDoc = await getDoc(doc(db, "users", authenticatedUser.uid));
            if (userDoc.exists()) {
              const data = userDoc.data();
              if (!data.role) {
                const isAdminUser = authenticatedUser.email === "debjithazra3011@gmail.com";
                data.role = isAdminUser ? "Admin" : "Viewer";
                await setDoc(doc(db, "users", authenticatedUser.uid), data, { merge: true });
              }
              setProfile(data);
            } else {
              const isAdminUser = authenticatedUser.email === "debjithazra3011@gmail.com";
              const newProfile = {
                username: authenticatedUser.displayName || authenticatedUser.email?.split("@")[0] || "User",
                role: isAdminUser ? "Admin" : "Viewer",
                createdAt: new Date().toISOString(),
                email: authenticatedUser.email || "",
              };
              await setDoc(doc(db, "users", authenticatedUser.uid), newProfile);
              setProfile(newProfile);
            }
          } catch (profileError: any) {
            console.error("Profile sync error:", profileError);
            // Non-blocking error for UI. User stays logged in but shows warning.
            setError("Profile sync failed. You may have restricted access.");
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (authError: any) {
        console.error("Critical Auth Error:", authError);
        setError("The authentication service encountered a problem.");
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === "auth/cancelled-popup-request") {
        console.warn("Authentication popup was closed or replaced.");
      } else {
        throw error;
      }
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, error, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
