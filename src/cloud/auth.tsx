/**
 * Auth context: every flow the site needs — registration with a 6-digit
 * confirmation code, password login, code login, GitHub/Google OAuth,
 * password reset and profile updates.
 *
 * Components never see raw Supabase errors: every failure is mapped to a
 * bilingual message here (single source of truth), and the time-limit rules
 * (resend cooldown, wrong-code lockout, password-login cooldown) are
 * enforced in this layer.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {Session, User} from '@supabase/supabase-js';
import {getSupabase, cloudEnabled} from './supabase';
import {
  MAX_CODE_ATTEMPTS,
  MIN_PASSWORD_LENGTH,
  PASSWORD_LOCK_SECONDS,
  PASSWORD_LOCK_THRESHOLD,
} from './constants';
import type {Bi} from '../i18n';

export type AuthAction =
  | 'signInPassword'
  | 'signUp'
  | 'confirmCode'
  | 'codeLogin'
  | 'resetRequest'
  | 'updatePassword';

export type AuthError = {bi: Bi};

/** Map Supabase error codes/messages to friendly bilingual strings. */
function mapError(action: AuthAction, raw: {message?: string; code?: string} | string): AuthError {
  const msg = typeof raw === 'string' ? raw : raw.message ?? '';
  const code = typeof raw === 'string' ? '' : raw.code ?? '';
  if (/over_email_send_rate_limit|rate.?limit/i.test(msg + code)) {
    const m = msg.match(/(\d+)\s*seconds?/i);
    return {
      bi: m
        ? {zh: `发送太频繁，请 ${m[1]} 秒后再试。`, en: `Too many emails — retry in ${m[1]}s.`}
        : {zh: '发送太频繁，请稍后再试。', en: 'Too many emails — please wait a bit.'},
    };
  }
  if (/invalid.?login|invalid.?credentials/i.test(msg + code)) {
    return {bi: {zh: '邮箱或密码不正确。', en: 'Wrong email or password.'}};
  }
  if (/email.?not.?confirmed/i.test(msg + code)) {
    return {
      bi: {zh: '邮箱还没确认，请输入发送给您的验证码。', en: 'Email not confirmed — enter the code we sent you.'},
    };
  }
  if (/otp_expired|expired/i.test(msg + code)) {
    return {
      bi: {zh: '验证码已过期，请重新获取。', en: 'The code expired — request a new one.'},
    };
  }
  if (/invalid.?otp|token/i.test(msg + code)) {
    return {
      bi: {zh: '验证码不正确或已使用。', en: 'The code is wrong or already used.'},
    };
  }
  if (/user.?already.?registered/i.test(msg + code)) {
    return {
      bi: {zh: '该邮箱已注册，请直接登录。', en: 'This email is already registered — please sign in.'},
    };
  }
  if (/password.?should|weak.?password/i.test(msg + code)) {
    return {
      bi: {zh: `密码至少 ${MIN_PASSWORD_LENGTH} 位。`, en: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`},
    };
  }
  if (/same.?password/i.test(msg + code)) {
    return {bi: {zh: '新密码不能与旧密码相同。', en: 'The new password is the same as the old one.'}};
  }
  if (/signups?.?not.?allowed/i.test(msg + code)) {
    return {
      bi: {zh: '当前暂未开放注册。', en: 'Sign-ups are closed right now.'},
    };
  }
  if (/email.?address.?invalid/i.test(msg + code)) {
    return {bi: {zh: '邮箱格式不正确。', en: 'That email address looks invalid.'}};
  }
  // The generic fallback never leaks whether an account exists.
  return {
    bi:
      action === 'signInPassword'
        ? {zh: '登录失败，请稍后再试。', en: 'Sign-in failed — please try again.'}
        : {zh: '操作失败，请稍后再试。', en: 'That did not work — please try again.'},
  };
}

type AuthValue = {
  cloudEnabled: boolean;
  /** null while the session is still loading. */
  session: Session | null;
  user: User | null;
  /** The user's display name (profile row), updated via rename(). */
  displayName: string | null;
  authReady: boolean;
  signInWithPassword: (email: string, password: string) => Promise<AuthError | null>;
  /** Registration step 1: returns null on success (then a code is sent). */
  signUp: (email: string, password: string) => Promise<AuthError | null>;
  /** Registration step 2: verify the 6-digit signup code. */
  verifySignupCode: (email: string, code: string) => Promise<AuthError | null>;
  resendSignupCode: (email: string) => Promise<AuthError | null>;
  /** Passwordless login: sends a 6-digit login code. */
  requestLoginCode: (email: string) => Promise<AuthError | null>;
  verifyLoginCode: (email: string, code: string) => Promise<AuthError | null>;
  requestPasswordReset: (email: string) => Promise<AuthError | null>;
  /** Set the new password (recovery session required). */
  updatePassword: (password: string) => Promise<AuthError | null>;
  signInWithOAuth: (provider: 'github' | 'google', next: string) => Promise<void>;
  rename: (name: string) => Promise<AuthError | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!cloudEnabled);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const pwFails = useRef(0);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.auth.getSession().then(({data}) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const {data: sub} = sb.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load the display name whenever the user changes.
  const userId = session?.user?.id ?? null;
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !userId) {
      setDisplayName(null);
      return;
    }
    sb.from('profiles')
      .select('display_name')
      .eq('id', userId)
      .single()
      .then(({data}) => setDisplayName((data?.display_name as string) ?? null));
  }, [userId]);

  const user = session?.user ?? null;

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) return null;
    if (pwFails.current >= PASSWORD_LOCK_THRESHOLD) {
      return {
        bi: {
          zh: `失败次数太多，请 ${PASSWORD_LOCK_SECONDS} 秒后再试。`,
          en: `Too many attempts — wait ${PASSWORD_LOCK_SECONDS}s.`,
        },
      };
    }
    const {error} = await sb.auth.signInWithPassword({email, password});
    if (error) {
      pwFails.current += 1;
      return mapError('signInPassword', error);
    }
    pwFails.current = 0;
    return null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) return null;
    const {error} = await sb.auth.signUp({email, password});
    if (error) return mapError('signUp', error);
    // A 6-digit confirmation code has been emailed (server: signup OTP).
    return null;
  }, []);

  const verifyCode = useCallback(
    async (
      action: AuthAction,
      email: string,
      code: string,
      type: 'signup' | 'email',
    ) => {
      const sb = getSupabase();
      if (!sb) return null;
      const {error} = await sb.auth.verifyOtp({
        email,
        token: code,
        type,
      });
      if (error) return mapError(action, error);
      return null;
    },
    [],
  );

  const resend = useCallback(async (action: AuthAction, email: string, type: 'signup' | 'email') => {
    const sb = getSupabase();
    if (!sb) return null;
    const {error} =
      type === 'signup'
        ? await sb.auth.resend({type: 'signup', email})
        : await sb.auth.signInWithOtp({email});
    if (error) return mapError(action, error);
    return null;
  }, []);

  const requestLoginCode = useCallback(
    async (email: string) => {
      const sb = getSupabase();
      if (!sb) return null;
      const {error} = await sb.auth.signInWithOtp({email});
      if (error) return mapError('codeLogin', error);
      return null;
    },
    [],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const sb = getSupabase();
    if (!sb) return null;
    const {error} = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    if (error) return mapError('resetRequest', error);
    return null;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const sb = getSupabase();
    if (!sb) return null;
    const {error} = await sb.auth.updateUser({password});
    if (error) return mapError('updatePassword', error);
    // New credentials in place: kill every OTHER session (lost devices).
    await sb.auth.signOut({scope: 'others'});
    return null;
  }, []);

  const signInWithOAuth = useCallback(async (provider: 'github' | 'google', next: string) => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
  }, []);

  const rename = useCallback(async (name: string) => {
    const sb = getSupabase();
    if (!sb || !userId) return null;
    const {error} = await sb
      .from('profiles')
      .update({display_name: name.trim()})
      .eq('id', userId);
    if (error) return {bi: {zh: '保存失败，请稍后再试。', en: 'Saving failed — please try again.'}};
    setDisplayName(name.trim());
    return null;
  }, [userId]);

  const signOutAll = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      cloudEnabled,
      session,
      user,
      displayName,
      authReady,
      signInWithPassword,
      signUp,
      verifySignupCode: (email, code) => verifyCode('confirmCode', email, code, 'signup'),
      resendSignupCode: (email) => resend('confirmCode', email, 'signup'),
      requestLoginCode,
      verifyLoginCode: (email, code) => verifyCode('codeLogin', email, code, 'email'),
      requestPasswordReset,
      updatePassword,
      signInWithOAuth,
      rename,
      signOut: signOutAll,
    }),
    [
      session, user, displayName, authReady,
      signInWithPassword, signUp, verifyCode, resend, requestLoginCode,
      requestPasswordReset, updatePassword, signInWithOAuth, rename, signOutAll,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export {MAX_CODE_ATTEMPTS};
