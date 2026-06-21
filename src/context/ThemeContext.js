import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { darkColors, lightColors } from '../theme/colors';
import { fonts, fontSizes, lineHeights, letterSpacings } from '../theme/typography';
import { spacing, radii, shadows, AD_BANNER_HEIGHT, TAB_BAR_HEIGHT } from '../theme/spacing';
import { useAuth } from './AuthContext';
import { ensureSettings, subscribeToSettings, updateSettings } from '../services/settings';
import { supabase } from '../services/supabase';

const ThemeContext = createContext(undefined);

export function ThemeProvider({ children }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isDark, setIsDark] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  // Guard: skip realtime echoes for changes we just made locally
  const lastLocalChangeRef = useRef(0);
  const isDarkRef = useRef(isDark);
  const loadRequestRef = useRef(0);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    let isMounted = true;
    const requestId = loadRequestRef.current + 1;
    loadRequestRef.current = requestId;
    const canApply = () => isMounted && loadRequestRef.current === requestId;

    const loadTheme = async () => {
      if (isAuthLoading) return;

      if (!user?.id) {
        if (canApply()) {
          setIsDark(true);
          setIsLoaded(true);
        }
        return;
      }

      try {
        const settings = await ensureSettings(user.id);
        if (canApply()) {
          setIsDark(Boolean(settings?.dark_mode));
        }
      } catch (e) {
        if (canApply()) setIsDark(true);
      } finally {
        if (canApply()) setIsLoaded(true);
      }
    };

    setIsLoaded(false);
    loadTheme();

    return () => {
      isMounted = false;
    };
  }, [user?.id, isAuthLoading]);

  useEffect(() => {
    if (!user?.id) return undefined;

    const channel = subscribeToSettings(user.id, (payload) => {
      // Skip realtime echoes from our own recent local changes
      if (Date.now() - lastLocalChangeRef.current < 2000) return;

      if (payload.new && typeof payload.new.dark_mode === 'boolean') {
        setIsDark((current) => (
          current === payload.new.dark_mode ? current : payload.new.dark_mode
        ));
      }
    }, 'theme');

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const toggleTheme = useCallback(async () => {
    if (!user?.id) return;

    const nextIsDark = !isDarkRef.current;
    isDarkRef.current = nextIsDark;
    setIsDark(nextIsDark);
    lastLocalChangeRef.current = Date.now();

    try {
      await updateSettings(user.id, { dark_mode: nextIsDark });
    } catch (e) {
      isDarkRef.current = !nextIsDark;
      setIsDark(!nextIsDark);
    }
  }, [user?.id]);

  const colors = isDark ? darkColors : lightColors;

  const theme = useMemo(
    () => ({
      isDark,
      colors,
      fonts,
      fontSizes,
      lineHeights,
      letterSpacings,
      spacing,
      radii,
      shadows,
      AD_BANNER_HEIGHT,
      TAB_BAR_HEIGHT,
      toggleTheme,
    }),
    [colors, isDark, toggleTheme]
  );

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
