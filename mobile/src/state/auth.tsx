// Who is using the app, and whether the server session is usable.
//
// Two separate things:
//  - The account on this phone (name, email, id; no password or token) is saved
//    after sign-in. It keeps the planner and reminders working even when the
//    server is asleep, unreachable, or has forgotten the session. Only
//    "Sign out" removes it.
//  - The server session (HttpOnly cookie kept by Android's cookie store) is
//    checked in the background. Screens that need the server (scan, review,
//    medicine info, expiry, prices) wait for it via <NeedsServer>.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import * as authApi from '@/api/auth';
import type { User } from '@/api/auth';
import { setUnauthorizedListener } from '@/api/client';
import { userMessage } from '@/api/errors';
import { getHealth, waitForServer, type Health } from '@/api/health';

/** loading: reading the phone; starting/waking/offline: no saved account, waking the server before sign-in. */
type Status = 'loading' | 'starting' | 'waking' | 'offline' | 'signedOut' | 'signedIn';
/** Server session state while an account is on this phone. */
export type Session = 'checking' | 'waking' | 'active' | 'expired' | 'unreachable';

interface AuthState {
  status: Status;
  user: User | null;
  /** Key for data saved on this phone (plans, reminders). Survives a server reset. */
  accountKey: string | null;
  session: Session;
  sessionError: string | null;
  health: Health | null;
  /** True when this launch's session came back from the saved cookie. */
  restoredOnLaunch: boolean;
  startupError: string | null;
  retryStartup: () => void;
  reconnect: () => void;
  signIn: (email: string, password: string, onWaking?: () => void) => Promise<void>;
  signUp: (name: string, email: string, password: string, onWaking?: () => void) => Promise<void>;
  /** Sign in again as the account already on this phone. */
  signInAgain: (password: string, onWaking?: () => void) => Promise<void>;
  /** The demo server lost the account: create it again with the same name and email. */
  recreateAccount: (password: string, onWaking?: () => void) => Promise<void>;
  signOut: () => Promise<void>;
  /** The server returned an updated profile (Settings). */
  updateUser: (user: User) => void;
  /** The server already ended the session (password change, account deleted): forget it here too. */
  forgetSession: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const ACCOUNT_KEY = 'medisaathi.account.v1';

export const accountKeyFor = (email: string) => email.trim().toLowerCase();

function parseSaved(raw: string | null): User | null {
  try {
    const u = raw ? (JSON.parse(raw) as Partial<User>) : null;
    if (u && typeof u.id === 'string' && typeof u.full_name === 'string' && typeof u.email === 'string') {
      return { id: u.id, full_name: u.full_name, email: u.email, expires_at: Number(u.expires_at) || 0 };
    }
  } catch {
    // Corrupt entry: treat as no account.
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session>('checking');
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [restoredOnLaunch, setRestored] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  const sessionRef = useRef<Session>('checking');
  // Each server check gets an id; results of older checks are ignored.
  const attempt = useRef(0);

  const updateSession = useCallback((next: Session) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const adopt = useCallback(
    (next: User) => {
      userRef.current = next;
      setUser(next);
      setStatus('signedIn');
      updateSession('active');
      setSessionError(null);
      AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(next)).catch(() => {});
    },
    [updateSession],
  );

  /** Background check: is the server up, and is the saved cookie still a session for this account? */
  const verify = useCallback(
    async (id: number, firstOfLaunch: boolean) => {
      try {
        const result = await waitForServer({ onWaiting: () => id === attempt.current && updateSession('waking') });
        if (id !== attempt.current) return;
        setHealth(result);
        const me = await authApi.fetchMe();
        const account = userRef.current;
        if (id !== attempt.current || !account) return;
        if (me && accountKeyFor(me.email) === accountKeyFor(account.email)) {
          adopt(me);
          if (firstOfLaunch) setRestored(true);
        } else {
          updateSession('expired');
        }
      } catch (error) {
        if (id !== attempt.current) return;
        setSessionError(userMessage(error));
        updateSession('unreachable');
      }
    },
    [adopt, updateSession],
  );

  /** No saved account: wake the server before showing sign-in. */
  const wake = useCallback(async (id: number) => {
    try {
      const result = await waitForServer({ onWaiting: () => id === attempt.current && setStatus('waking') });
      if (id !== attempt.current) return;
      setHealth(result);
      setStatus('signedOut');
    } catch (error) {
      if (id !== attempt.current) return;
      setStartupError(userMessage(error));
      setStatus('offline');
    }
  }, []);

  // Launch: a saved account opens the app at once; the server is checked behind it.
  useEffect(() => {
    const counter = attempt;
    const id = ++counter.current;
    AsyncStorage.getItem(ACCOUNT_KEY)
      .catch(() => null)
      .then((raw) => {
        if (id !== counter.current) return;
        const saved = parseSaved(raw);
        if (saved) {
          userRef.current = saved;
          setUser(saved);
          setStatus('signedIn');
          void verify(id, true);
        } else {
          setStatus('starting');
          void wake(id);
        }
      });
    return () => {
      counter.current++;
    };
  }, [verify, wake]);

  const retryStartup = useCallback(() => {
    setStartupError(null);
    setStatus('starting');
    void wake(++attempt.current);
  }, [wake]);

  const reconnect = useCallback(() => {
    if (!userRef.current) return;
    setSessionError(null);
    updateSession('checking');
    void verify(++attempt.current, false);
  }, [verify, updateSession]);

  // Back in the app with the server unreachable: try again quietly.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && userRef.current && sessionRef.current === 'unreachable') reconnect();
    });
    return () => sub.remove();
  }, [reconnect]);

  // Any 401 "session_expired": the server session is gone, but the account stays on this phone.
  useEffect(() => {
    setUnauthorizedListener(() => {
      if (userRef.current) updateSession('expired');
    });
    return () => setUnauthorizedListener(null);
  }, [updateSession]);

  // The server session lasts 8 hours from sign-in.
  useEffect(() => {
    if (!user || session !== 'active' || !user.expires_at) return;
    const ms = Math.min(2_147_000_000, Math.max(0, user.expires_at * 1000 - Date.now()));
    const timer = setTimeout(() => updateSession('expired'), ms);
    return () => clearTimeout(timer);
  }, [user, session, updateSession]);

  /** Every sign-in path makes sure the server is awake first (cold start ~45 s). */
  const awake = useCallback(async (onWaking?: () => void) => {
    const result = await waitForServer({ onWaiting: onWaking });
    setHealth(result);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, onWaking?: () => void) => {
      await awake(onWaking);
      const signedIn = await authApi.login(email, password);
      attempt.current++; // supersedes any background check still running
      adopt(signedIn);
      setRestored(false);
    },
    [adopt, awake],
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string, onWaking?: () => void) => {
      await awake(onWaking);
      const created = await authApi.signup(name, email, password);
      attempt.current++;
      adopt(created);
      setRestored(false);
    },
    [adopt, awake],
  );

  const signInAgain = useCallback(
    async (password: string, onWaking?: () => void) => {
      const account = userRef.current;
      if (account) await signIn(account.email, password, onWaking);
    },
    [signIn],
  );

  const recreateAccount = useCallback(
    async (password: string, onWaking?: () => void) => {
      const account = userRef.current;
      if (account) await signUp(account.full_name, account.email, password, onWaking);
    },
    [signUp],
  );

  const signOut = useCallback(async () => {
    attempt.current++;
    try {
      // Short timeout: signing out must also work with the server asleep.
      await authApi.logout(10_000);
    } catch {
      // The server session ends on its own within 8 hours.
    }
    await AsyncStorage.removeItem(ACCOUNT_KEY).catch(() => {});
    userRef.current = null;
    setUser(null);
    setRestored(false);
    updateSession('checking');
    setStatus('signedOut');
  }, [updateSession]);

  const forgetSession = useCallback(async () => {
    attempt.current++;
    await AsyncStorage.removeItem(ACCOUNT_KEY).catch(() => {});
    userRef.current = null;
    setUser(null);
    setRestored(false);
    updateSession('checking');
    setStatus('signedOut');
  }, [updateSession]);

  // Keep the "Connected" notice accurate after a sign-in that skipped the launch check.
  useEffect(() => {
    if (status === 'signedIn' && session === 'active' && !health) getHealth().then(setHealth, () => {});
  }, [status, session, health]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        accountKey: user ? accountKeyFor(user.email) : null,
        session,
        sessionError,
        health,
        restoredOnLaunch,
        startupError,
        retryStartup,
        reconnect,
        signIn,
        signUp,
        signInAgain,
        recreateAccount,
        signOut,
        updateUser: adopt,
        forgetSession,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
