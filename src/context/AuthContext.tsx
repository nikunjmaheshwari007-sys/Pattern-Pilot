import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type { SupportedLanguage } from '../../shared/patterns';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  ensureUserProfile,
  updateUserPreferredLanguage,
  type UserProfile,
} from '../lib/userData';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  profileReady: boolean;
  authBusy: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  savePreferredLanguage: (language: SupportedLanguage) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setProfile(null);
        setProfileReady(false);
        return;
      }

      setProfileReady(false);
      let cancelled = false;
      ensureUserProfile(firebaseUser)
        .then((loadedProfile) => {
          if (!cancelled) {
            setProfile(loadedProfile);
            setProfileReady(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setProfileReady(false);
            showToast('Could not load your account profile. Please refresh.', 'error');
          }
        });

      return () => {
        cancelled = true;
      };
    });

    return () => unsubscribe();
  }, [showToast]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.');
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        showToast('Popup was blocked. Please allow popups and try again.', 'error');
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        showToast(
          `Add ${window.location.hostname} to Firebase Authorized Domains to enable sign-in here.`,
          'error'
        );
        return;
      }
      showToast('Could not sign in right now. Please try again.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setProfile(null);
      setProfileReady(false);
      showToast('Signed out.');
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const savePreferredLanguage = useCallback(
    async (language: SupportedLanguage) => {
      if (!user || !profileReady) return;
      setProfile((prev) => (prev ? { ...prev, preferredLanguage: language } : prev));
      try {
        await updateUserPreferredLanguage(user.uid, language);
      } catch {
        showToast('Could not save your language preference.', 'error');
      }
    },
    [user, profileReady, showToast]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      profileReady,
      authBusy,
      signInWithGoogle,
      signOutUser,
      savePreferredLanguage,
    }),
    [user, profile, authReady, profileReady, authBusy, signInWithGoogle, signOutUser, savePreferredLanguage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
