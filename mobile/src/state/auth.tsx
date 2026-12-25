// Who is signed in. On launch we ask the server (/me): if Android kept the
// session cookie, the user is signed in without typing anything again.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import * as authApi from '@/api/auth';
import type { User } from '@/api/auth';
import { setUnauthorizedListener } from '@/api/client';
import { userMessage } from '@/api/errors';
import { waitForServer } from '@/api/health';

type Status = 'starting' | 'waking' | 'offline' | 'signedOut' | 'signedIn';

interface AuthState {
  status: Status;
  user: User | null;
  /** True when this launch was signed in automatically from the saved cookie. */
  restoredOnLaunch: boolean;
  /** Why the user was signed out, e.g. session expiry. Shown on the sign-in screen. */
  notice: string | null;
  startupError: string | null;
  retryStartup: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const EXPIRED = 'Your session has ended. Please sign in again.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('starting');
  const [user, setUser] = useState<User | null>(null);
  const [restoredOnLaunch, setRestored] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);
  const attempt = useRef(0);

  const endSession = useCallback((message: string | null) => {
    setUser(null);
    setRestored(false);
    setNotice(message);
    setStatus('signedOut');
  }, []);

  // Only sets state after awaits, so it is safe to start from an effect.
  const bootstrap = useCallback(async (id: number) => {
    try {
      await waitForServer({ onWaiting: () => id === attempt.current && setStatus('waking') });
      const me = await authApi.fetchMe();
      if (id !== attempt.current) return;
      setUser(me);
      setRestored(!!me);
      setStatus(me ? 'signedIn' : 'signedOut');
    } catch (error) {
      if (id !== attempt.current) return;
      setStartupError(userMessage(error));
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    const counter = attempt;
    void bootstrap(++counter.current);
    return () => {
      counter.current++;
    };
  }, [bootstrap]);

  const retryStartup = useCallback(() => {
    setStartupError(null);
    setStatus('starting');
    void bootstrap(++attempt.current);
  }, [bootstrap]);

  // Any 401 "session_expired" from any request signs the user out.
  useEffect(() => {
    setUnauthorizedListener(() => endSession(EXPIRED));
    return () => setUnauthorizedListener(null);
  }, [endSession]);

  // Sign out locally when the server-side session's 8 hours are up.
  useEffect(() => {
    if (!user) return;
    const ms = Math.min(2_147_000_000, Math.max(0, user.expires_at * 1000 - Date.now()));
    const timer = setTimeout(() => endSession(EXPIRED), ms);
    return () => clearTimeout(timer);
  }, [user, endSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const signedIn = await authApi.login(email, password);
    setNotice(null);
    setRestored(false);
    setUser(signedIn);
    setStatus('signedIn');
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const created = await authApi.signup(name, email, password);
    setNotice(null);
    setRestored(false);
    setUser(created);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      // Even if the network call fails, forget the user on this device.
      endSession(null);
    }
  }, [endSession]);

  return (
    <AuthContext.Provider
      value={{ status, user, restoredOnLaunch, notice, startupError, retryStartup, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
