import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { setGlobalCurrency } from '../utils/formatting';
import { useAuth } from './AuthContext';
import { ensureSettings, subscribeToSettings, updateSettings } from '../services/settings';
import { supabase } from '../services/supabase';

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: '₹ INR', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: '$ USD', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: '€ EUR', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', label: '£ GBP', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', label: '¥ JPY', locale: 'ja-JP' },
  { code: 'KRW', symbol: '₩', label: '₩ KRW', locale: 'ko-KR' },
  { code: 'AUD', symbol: 'A$', label: 'A$ AUD', locale: 'en-AU' },
  { code: 'CAD', symbol: 'C$', label: 'C$ CAD', locale: 'en-CA' },
];

const CurrencyContext = createContext(undefined);

function isSupportedCurrency(code) {
  return CURRENCIES.some((currency) => currency.code === code);
}

export function CurrencyProvider({ children }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [isLoaded, setIsLoaded] = useState(false);

  // Guard: skip realtime echoes for changes we just made locally
  const lastLocalChangeRef = useRef(0);
  const loadRequestRef = useRef(0);

  const setCurrency = useCallback((code) => {
    const curr = CURRENCIES.find((c) => c.code === code) || CURRENCIES[1];
    setGlobalCurrency(curr.symbol, curr.code);
    setCurrencyCode(curr.code);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const requestId = loadRequestRef.current + 1;
    loadRequestRef.current = requestId;
    const canApply = () => isMounted && loadRequestRef.current === requestId;

    const loadCurrency = async () => {
      if (isAuthLoading) return;

      if (!user?.id) {
        if (canApply()) {
          setCurrency('USD');
          setIsLoaded(true);
        }
        return;
      }

      try {
        const settings = await ensureSettings(user.id);
        if (canApply() && settings?.currency && isSupportedCurrency(settings.currency)) {
          setCurrency(settings.currency);
        }
      } catch (e) {
        if (canApply()) setCurrency('USD');
      } finally {
        if (canApply()) setIsLoaded(true);
      }
    };

    setIsLoaded(false);
    loadCurrency();

    return () => {
      isMounted = false;
    };
  }, [user?.id, isAuthLoading, setCurrency]);

  useEffect(() => {
    if (!user?.id) return undefined;

    const channel = subscribeToSettings(user.id, (payload) => {
      // Skip realtime echoes from our own recent local changes
      if (Date.now() - lastLocalChangeRef.current < 2000) return;

      const nextCurrency = payload.new?.currency;
      if (nextCurrency && isSupportedCurrency(nextCurrency)) {
        setCurrency(nextCurrency);
      }
    }, 'currency');

    return () => {
      supabase.removeChannel(channel);
    };
  }, [setCurrency, user?.id]);

  const changeCurrency = useCallback(
    async (code) => {
      if (!isSupportedCurrency(code) || code === currencyCode || !user?.id) return;

      const previous = currencyCode;
      setCurrency(code);
      lastLocalChangeRef.current = Date.now();

      try {
        await updateSettings(user.id, { currency: code });
      } catch (e) {
        setCurrency(previous);
      }
    },
    [currencyCode, setCurrency, user?.id]
  );

  const currentCurrency = useMemo(
    () => CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[1],
    [currencyCode]
  );

  const value = useMemo(
    () => ({
      currencyCode,
      currentCurrency,
      currencies: CURRENCIES,
      changeCurrency,
    }),
    [changeCurrency, currencyCode, currentCurrency]
  );

  if (!isLoaded) return null;

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
}
