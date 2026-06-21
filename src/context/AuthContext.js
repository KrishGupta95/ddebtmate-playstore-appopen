import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import * as Linking from 'expo-linking';
import { makeRedirectUri } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../services/supabase';
import { ensureSettings } from '../services/settings';

const AuthContext = createContext(undefined);
const APP_SCHEME = 'debtmate';
const AUTH_CALLBACK_PATH = 'auth/callback';
const AUTH_CALLBACK_URL = `${APP_SCHEME}://${AUTH_CALLBACK_PATH}`;
const PASSWORD_RECOVERY_FLAG_KEY = 'debtmate.auth.passwordRecovery';

const AUTH_ERRORS = {
  signIn: 'Unable to sign in. Please check your email and password.',
  googleSignIn: 'Unable to sign in with Google. Please try again.',
  signUp: 'Unable to create account. Please check your details and try again.',
  forgotPassword: 'Unable to send reset link. Please check your email and try again.',
  recovery: 'This reset link is invalid or expired. Please request a new one.',
  updatePassword: 'Unable to update password. Please request a new reset link.',
};

WebBrowser.maybeCompleteAuthSession();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function logAuthError(context, error) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[Auth] ${context}:`, error);
  }
}

function getAuthDisplayName(authUser, fallbackName = '') {
  return (
    fallbackName ||
    authUser?.user_metadata?.full_name ||
    authUser?.user_metadata?.name ||
    authUser?.user_metadata?.user_name ||
    authUser?.email ||
    ''
  );
}

function getDisplayName(authUser, profile, fallbackName = '') {
  return profile?.full_name || getAuthDisplayName(authUser, fallbackName);
}

function mapUser(authUser, profile, fallbackName = '') {
  if (!authUser) return null;
  const email = profile?.email || authUser.email || '';
  const name = getDisplayName(authUser, profile, fallbackName);

  return {
    id: authUser.id,
    email,
    name,
    fullName: name,
  };
}

function getAuthRedirectUrl() {
  return makeRedirectUri({
    scheme: APP_SCHEME,
    path: AUTH_CALLBACK_PATH,
    native: AUTH_CALLBACK_URL,
  });
}

function isAllowedAuthCallback(url) {
  if (!url || typeof url !== 'string') return false;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== `${APP_SCHEME}:`) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        return Linking.parse(url).path === AUTH_CALLBACK_PATH;
      }
      return false;
    }

    const path = parsed.pathname.replace(/^\/+/, '');
    return parsed.hostname === 'auth' && path === 'callback';
  } catch (_) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      const parsed = Linking.parse(url);
      return parsed.path === AUTH_CALLBACK_PATH;
    }
    return false;
  }
}

function getUrlParams(url) {
  const queryStart = url.indexOf('?');
  const hashStart = url.indexOf('#');
  const queryString = queryStart >= 0
    ? url.slice(queryStart + 1, hashStart >= 0 ? hashStart : undefined)
    : '';
  const hashString = hashStart >= 0 ? url.slice(hashStart + 1) : '';

  return {
    query: new URLSearchParams(queryString),
    hash: new URLSearchParams(hashString),
  };
}

async function sessionFromUrl(url) {
  if (!isAllowedAuthCallback(url)) {
    return { error: AUTH_ERRORS.recovery };
  }

  const { query, hash } = getUrlParams(url);
  const errorCode = query.get('error_code') || hash.get('error_code') || query.get('error') || hash.get('error');
  if (errorCode) {
    logAuthError('auth callback error', errorCode);
    return { error: AUTH_ERRORS.recovery };
  }

  const code = query.get('code');
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      logAuthError('code exchange failed', error);
      return { error: AUTH_ERRORS.recovery };
    }
    return { session: data.session, type: data.redirectType || query.get('type') || null };
  }

  const tokenHash = query.get('token_hash');
  const type = query.get('type');
  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) {
      logAuthError('otp verification failed', error);
      return { error: AUTH_ERRORS.recovery };
    }
    return { session: data.session, type };
  }

  const accessToken = hash.get('access_token');
  const refreshToken = hash.get('refresh_token');
  if (accessToken && refreshToken) {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      logAuthError('implicit session failed', error);
      return { error: AUTH_ERRORS.recovery };
    }
    return { session: data.session, type: hash.get('type') || null };
  }

  return { error: AUTH_ERRORS.recovery };
}

async function setStoredPasswordRecovery(isRecovering) {
  try {
    if (isRecovering) {
      await SecureStore.setItemAsync(PASSWORD_RECOVERY_FLAG_KEY, '1', {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    } else {
      await SecureStore.deleteItemAsync(PASSWORD_RECOVERY_FLAG_KEY);
    }
  } catch (error) {
    logAuthError('password recovery flag update failed', error);
  }
}

async function getStoredPasswordRecovery() {
  try {
    return (await SecureStore.getItemAsync(PASSWORD_RECOVERY_FLAG_KEY)) === '1';
  } catch (error) {
    logAuthError('password recovery flag read failed', error);
    return false;
  }
}

async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id,full_name,email,created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function ensureProfile(authUser, fallbackName = '') {
  const existing = await getProfile(authUser.id);
  const authDisplayName = getAuthDisplayName(authUser, fallbackName);
  const fullName = existing?.full_name || authDisplayName;
  const email = existing?.email || authUser.email || '';

  if (!existing) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: authUser.id,
        full_name: fullName,
        email,
      })
      .select('id,full_name,email,created_at')
      .single();

    if (error) throw error;
    return data;
  }

  const shouldUpdateName =
    authDisplayName &&
    (
      !existing.full_name ||
      existing.full_name === existing.email ||
      (fallbackName && existing.full_name !== fallbackName)
    );
  const shouldUpdateEmail = !existing.email && email;

  if (shouldUpdateName || shouldUpdateEmail) {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: shouldUpdateName ? authDisplayName : existing.full_name,
        email: shouldUpdateEmail ? email : existing.email,
      })
      .eq('id', authUser.id)
      .select('id,full_name,email,created_at')
      .single();

    if (error) throw error;
    return data;
  }

  return existing;
}

async function hydrateUser(authUser, fallbackName = '') {
  const profile = await ensureProfile(authUser, fallbackName);
  await ensureSettings(authUser.id);
  return mapUser(authUser, profile, fallbackName);
}

async function waitForSession(maxAttempts = 8, intervalMs = 250) {
  let lastError = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (session?.user) return { session };
    if (error) lastError = error;
    if (attempt < maxAttempts - 1) await delay(intervalMs);
  }

  return { error: lastError };
}

function getSessionHydrationKey(session) {
  if (!session?.user?.id) return null;
  return `${session.user.id}:${session.access_token || ''}`;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [passwordRecoverySession, setPasswordRecoverySession] = useState(null);
  const handledCallbackUrls = useRef(new Set());
  const pendingCallbackPromises = useRef(new Map());
  const isRecoveringPassword = useRef(false);
  const googleOAuthInFlight = useRef(false);
  const hydratedSessionRef = useRef({ key: null, user: null });
  const pendingHydrationRef = useRef(null);

  const clearHydrationGuard = useCallback(() => {
    hydratedSessionRef.current = { key: null, user: null };
    pendingHydrationRef.current = null;
  }, []);

  const applyUser = useCallback((currentUser, session) => {
    const key = getSessionHydrationKey(session);
    if (key && currentUser) {
      hydratedSessionRef.current = { key, user: currentUser };
    }

    setUser((existingUser) => {
      if (
        existingUser?.id === currentUser?.id &&
        existingUser?.email === currentUser?.email &&
        existingUser?.name === currentUser?.name &&
        existingUser?.fullName === currentUser?.fullName
      ) {
        return existingUser;
      }

      return currentUser;
    });
  }, []);

  const getHydratedSessionUser = useCallback(async (session, fallbackName = '') => {
    if (!session?.user) return null;

    const key = getSessionHydrationKey(session);
    if (!fallbackName && hydratedSessionRef.current.key === key && hydratedSessionRef.current.user) {
      return hydratedSessionRef.current.user;
    }

    const pending = pendingHydrationRef.current;
    if (pending?.key === key && (!fallbackName || pending.fallbackName)) {
      return pending.promise;
    }

    const promise = hydrateUser(session.user, fallbackName);
    pendingHydrationRef.current = { key, fallbackName, promise };

    try {
      const currentUser = await promise;
      hydratedSessionRef.current = { key, user: currentUser };
      return currentUser;
    } finally {
      if (pendingHydrationRef.current?.promise === promise) {
        pendingHydrationRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        const storedPasswordRecovery = await getStoredPasswordRecovery();

        if (session?.user && storedPasswordRecovery) {
          isRecoveringPassword.current = true;
          if (isMounted) {
            clearHydrationGuard();
            setPasswordRecoverySession(session);
            setUser(null);
          }
        } else if (session?.user && !isRecoveringPassword.current) {
          const currentUser = await getHydratedSessionUser(session);
          if (isMounted) applyUser(currentUser, session);
        } else if (isMounted) {
          if (storedPasswordRecovery) await setStoredPasswordRecovery(false);
          isRecoveringPassword.current = false;
          clearHydrationGuard();
          setPasswordRecoverySession(null);
          setUser(null);
        }
      } catch (e) {
        if (isMounted) {
          clearHydrationGuard();
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setTimeout(async () => {
        if (!isMounted) return;

        if (event === 'PASSWORD_RECOVERY') {
          isRecoveringPassword.current = true;
          await setStoredPasswordRecovery(true);
          clearHydrationGuard();
          setPasswordRecoverySession(session);
          setUser(null);
          return;
        }

        if (isRecoveringPassword.current) return;

        if (session?.user) {
          try {
            const currentUser = await getHydratedSessionUser(session);
            if (isMounted) applyUser(currentUser, session);
          } catch (e) {
            if (isMounted) applyUser(mapUser(session.user), session);
          }
        } else {
          clearHydrationGuard();
          setUser(null);
        }
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [applyUser, clearHydrationGuard, getHydratedSessionUser]);

  const completeSession = useCallback(async (session, fallbackName = '') => {
    if (!session?.user) return { error: AUTH_ERRORS.signIn };

    try {
      const currentUser = await getHydratedSessionUser(session, fallbackName);
      applyUser(currentUser, session);
      return { user: currentUser, session };
    } catch (error) {
      logAuthError('session hydration failed', error);
      const currentUser = mapUser(session.user, undefined, fallbackName);
      applyUser(currentUser, session);
      return { user: currentUser, session };
    }
  }, [applyUser, getHydratedSessionUser]);

  const handleAuthCallback = useCallback(async (url) => {
    if (!isAllowedAuthCallback(url)) return { ignored: true };
    if (pendingCallbackPromises.current.has(url)) {
      return pendingCallbackPromises.current.get(url);
    }
    if (handledCallbackUrls.current.has(url)) return { ignored: true };

    const callbackPromise = (async () => {
      handledCallbackUrls.current.add(url);
      const result = await sessionFromUrl(url);

      if (result.error) {
        handledCallbackUrls.current.delete(url);
        return result;
      }

      if (result.type === 'recovery') {
        if (!result.session?.user) return { error: AUTH_ERRORS.recovery };
        isRecoveringPassword.current = true;
        await setStoredPasswordRecovery(true);
        setPasswordRecoverySession(result.session);
        setUser(null);
        return { recovery: true, session: result.session };
      }

      isRecoveringPassword.current = false;
      setPasswordRecoverySession(null);
      await setStoredPasswordRecovery(false);
      return completeSession(result.session);
    })();

    pendingCallbackPromises.current.set(url, callbackPromise);

    try {
      return await callbackPromise;
    } finally {
      pendingCallbackPromises.current.delete(url);
    }
  }, [completeSession]);

  useEffect(() => {
    let isMounted = true;

    const handleIncomingUrl = async (eventOrUrl) => {
      const incomingUrl = typeof eventOrUrl === 'string' ? eventOrUrl : eventOrUrl?.url;
      if (!incomingUrl || !isMounted) return;

      const result = await handleAuthCallback(incomingUrl);
      if (result?.error) logAuthError('auth callback failed', result.error);
    };

    Linking.getInitialURL().then(handleIncomingUrl).catch((error) => {
      logAuthError('initial deep link failed', error);
    });

    const subscription = Linking.addEventListener('url', handleIncomingUrl);

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [handleAuthCallback]);

  const signIn = useCallback(async (email, password) => {
    await setStoredPasswordRecovery(false);
    isRecoveringPassword.current = false;
    setPasswordRecoverySession(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      logAuthError('sign in failed', error);
      return { error: AUTH_ERRORS.signIn };
    }

    try {
      const session = data.session || { user: data.user };
      const currentUser = await getHydratedSessionUser(session);
      applyUser(currentUser, session);
      return { user: currentUser, session: data.session };
    } catch (error) {
      logAuthError('sign in hydration failed', error);
      return { error: AUTH_ERRORS.signIn };
    }
  }, [applyUser, getHydratedSessionUser]);

  const signInWithGoogle = useCallback(async () => {
    if (googleOAuthInFlight.current) {
      return { error: AUTH_ERRORS.googleSignIn };
    }

    googleOAuthInFlight.current = true;

    try {
      await setStoredPasswordRecovery(false);
      isRecoveringPassword.current = false;
      setPasswordRecoverySession(null);

      const redirectTo = getAuthRedirectUrl();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error || !data?.url) {
        logAuthError('google oauth url failed', error || 'Missing OAuth URL');
        return { error: AUTH_ERRORS.googleSignIn };
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo, {
        showInRecents: true,
      });

      if (result.type === 'cancel' || result.type === 'dismiss') {
        return { cancelled: true };
      }

      if (result.type !== 'success' || !result.url) {
        logAuthError('google browser auth failed', result);
        return { error: AUTH_ERRORS.googleSignIn };
      }

      const callbackResult = await handleAuthCallback(result.url);
      if (callbackResult?.error) {
        return { error: AUTH_ERRORS.googleSignIn };
      }

      if (callbackResult?.ignored) {
        const { session, error: sessionError } = await waitForSession();

        if (sessionError || !session?.user) {
          logAuthError('google callback duplicate session lookup failed', sessionError);
          return { error: AUTH_ERRORS.googleSignIn };
        }

        return completeSession(session);
      }

      return callbackResult;
    } catch (error) {
      logAuthError('google sign in failed', error);
      return { error: AUTH_ERRORS.googleSignIn };
    } finally {
      googleOAuthInFlight.current = false;
    }
  }, [completeSession, handleAuthCallback]);

  const signUp = useCallback(async (name, email, password) => {
    await setStoredPasswordRecovery(false);
    isRecoveringPassword.current = false;
    setPasswordRecoverySession(null);

    const fullName = name.trim();
    const normalizedEmail = email.trim();

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      logAuthError('sign up failed', error);
      return { error: AUTH_ERRORS.signUp };
    }

    let authUser = data.user;
    let session = data.session;

    if (!session) {
      const signInResult = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInResult.error) {
        logAuthError('post-signup sign in failed', signInResult.error);
        return { error: AUTH_ERRORS.signUp };
      }

      authUser = signInResult.data.user;
      session = signInResult.data.session;
    }

    try {
      const sessionForHydration = session || { user: authUser };
      const currentUser = await getHydratedSessionUser(sessionForHydration, fullName);
      applyUser(currentUser, sessionForHydration);
      return { user: currentUser, session };
    } catch (error) {
      logAuthError('sign up hydration failed', error);
      return { error: AUTH_ERRORS.signUp };
    }
  }, [applyUser, getHydratedSessionUser]);

  const sendPasswordReset = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl(),
    });

    if (error) {
      logAuthError('password reset email failed', error);
      return { error: AUTH_ERRORS.forgotPassword };
    }

    return { success: true };
  }, []);

  const updatePassword = useCallback(async (password) => {
    if (!passwordRecoverySession?.user) {
      return { error: AUTH_ERRORS.recovery };
    }

    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) {
      logAuthError('password update failed', error);
      return { error: AUTH_ERRORS.updatePassword };
    }

    setPasswordRecoverySession(null);
    isRecoveringPassword.current = false;
    await setStoredPasswordRecovery(false);
    const session = data?.user
      ? { ...passwordRecoverySession, user: data.user }
      : passwordRecoverySession;

    return completeSession(session);
  }, [completeSession, passwordRecoverySession]);

  const cancelPasswordRecovery = useCallback(async () => {
    setPasswordRecoverySession(null);
    isRecoveringPassword.current = false;
    await setStoredPasswordRecovery(false);
    await supabase.auth.signOut();
    clearHydrationGuard();
    setUser(null);
  }, [clearHydrationGuard]);

  const signOut = useCallback(async () => {
    setPasswordRecoverySession(null);
    isRecoveringPassword.current = false;
    await setStoredPasswordRecovery(false);
    await supabase.auth.signOut();
    clearHydrationGuard();
    setUser(null);
  }, [clearHydrationGuard]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isPasswordRecovery: Boolean(passwordRecoverySession),
        authRedirectUrl: getAuthRedirectUrl(),
        signIn,
        signInWithGoogle,
        signUp,
        sendPasswordReset,
        updatePassword,
        cancelPasswordRecovery,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
