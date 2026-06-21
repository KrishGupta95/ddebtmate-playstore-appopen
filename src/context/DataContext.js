import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { dataService } from '../services/data';
import { useAuth } from './AuthContext';
import { supabase } from '../services/supabase';

const DataContext = createContext(undefined);

export function DataProvider({ children }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const loadRequestRef = useRef(0);
  const userIdRef = useRef(user?.id);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  const loadAllData = useCallback(async () => {
    if (isAuthLoading) return;

    const requestId = loadRequestRef.current + 1;
    loadRequestRef.current = requestId;
    const userId = user?.id;
    const canApply = () => (
      loadRequestRef.current === requestId && userIdRef.current === userId
    );

    if (!user?.id) {
      if (canApply()) {
        setContacts([]);
        setEntries([]);
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      const [loadedContacts, loadedEntries] = await Promise.all([
        dataService.getContacts(userId),
        dataService.getEntries(userId),
      ]);
      if (canApply()) {
        setContacts(loadedContacts);
        setEntries(autoUpdateStatuses(loadedEntries));
      }
    } catch (e) {
      console.warn('Failed to load Supabase data:', e);
      if (canApply()) {
        setContacts([]);
        setEntries([]);
      }
    } finally {
      if (canApply()) setIsLoading(false);
    }
  }, [user?.id, isAuthLoading]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Use a ref so the subscription callback always calls the latest loadAllData
  // without needing to re-create the channel when loadAllData's reference changes.
  const loadAllDataRef = useRef(loadAllData);
  useEffect(() => {
    loadAllDataRef.current = loadAllData;
  }, [loadAllData]);

  // Guard: skip realtime echoes for changes we just made locally.
  // This prevents redundant data reloads that cause popups/modals to bounce.
  const lastMutationRef = useRef(0);

  useEffect(() => {
    if (!user?.id) return undefined;

    const channel = dataService.subscribe(user.id, () => {
      // Skip realtime echoes from our own recent local mutations
      if (Date.now() - lastMutationRef.current < 2000) return;
      loadAllDataRef.current();
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // Auto-mark entries as overdue in UI if dueDate has passed.
  const autoUpdateStatuses = (entryList) => {
    const now = new Date();
    return entryList.map(entry => {
      if (
        entry.dueDate &&
        entry.status !== 'paid' &&
        new Date(entry.dueDate) < now
      ) {
        return { ...entry, status: 'overdue' };
      }
      return entry;
    });
  };

  const addContact = useCallback(async (contactData) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const newContact = await dataService.addContact(contactData, userId);
    if (userIdRef.current === userId) {
      setContacts(prev => [...prev, newContact]);
    }
    return newContact;
  }, [user?.id]);

  const updateContact = useCallback(async (id, updates) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updated = await dataService.updateContact(id, updates, userId);
    if (userIdRef.current === userId) {
      setContacts(prev => prev.map(c => c.id === id ? updated : c));
    }
    return updated;
  }, [user?.id]);

  const deleteContact = useCallback(async (id) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    await dataService.deleteContact(id, userId);
    if (userIdRef.current === userId) {
      setContacts(prev => prev.filter(c => c.id !== id));
      setEntries(prev => prev.filter(e => e.contactId !== id));
    }
  }, [user?.id]);

  const addEntry = useCallback(async (entryData) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const newEntry = await dataService.addEntry(entryData, userId);
    if (userIdRef.current === userId) {
      setEntries(prev => [newEntry, ...prev]);
    }
    return newEntry;
  }, [user?.id]);

  const updateEntry = useCallback(async (id, updates) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updated = await dataService.updateEntry(id, updates, userId);
    if (userIdRef.current === userId) {
      setEntries(prev => prev.map(e => e.id === id ? { ...e, ...updated } : e));
    }
    return updated;
  }, [user?.id]);

  const deleteEntry = useCallback(async (id) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    await dataService.deleteEntry(id, userId);
    if (userIdRef.current === userId) {
      setEntries(prev => prev.filter(e => e.id !== id));
    }
  }, [user?.id]);

  const recordReturn = useCallback(async (entryId, returnData) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updatedEntry = await dataService.recordReturn(entryId, returnData, userId);
    const loadedEntries = await dataService.getEntries(userId);
    if (userIdRef.current === userId) {
      setEntries(autoUpdateStatuses(loadedEntries));
    }
    return updatedEntry;
  }, [user?.id]);

  const markFullyPaid = useCallback(async (entryId) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updatedEntry = await dataService.markFullyPaid(entryId, userId);
    const loadedEntries = await dataService.getEntries(userId);
    if (userIdRef.current === userId) {
      setEntries(autoUpdateStatuses(loadedEntries));
    }
    return updatedEntry;
  }, [user?.id]);

  const recordContactReturn = useCallback(async (contactId, returnData) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updatedEntries = await dataService.recordContactReturn(contactId, returnData, userId);
    const loadedEntries = await dataService.getEntries(userId);
    if (userIdRef.current === userId) {
      setEntries(autoUpdateStatuses(loadedEntries));
    }
    return updatedEntries;
  }, [user?.id]);

  const markContactFullyPaid = useCallback(async (contactId) => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    const updatedEntries = await dataService.markContactFullyPaid(contactId, userId);
    const loadedEntries = await dataService.getEntries(userId);
    if (userIdRef.current === userId) {
      setEntries(autoUpdateStatuses(loadedEntries));
    }
    return updatedEntries;
  }, [user?.id]);

  const getContactEntries = useCallback((contactId) => {
    return entries.filter(e => e.contactId === contactId);
  }, [entries]);

  const getContactById = useCallback((id) => {
    return contacts.find(c => c.id === id);
  }, [contacts]);

  const stats = React.useMemo(() => {
    const totalLent = entries.reduce((sum, e) => sum + e.amountLent, 0);
    const totalReturned = entries.reduce((sum, e) => sum + e.amountReturned, 0);
    const pendingRecovery = totalLent - totalReturned;
    return { totalLent, totalReturned, pendingRecovery };
  }, [entries]);

  const clearAllData = useCallback(async () => {
    const userId = user.id;
    lastMutationRef.current = Date.now();
    await dataService.clearAll(userId);
    if (userIdRef.current === userId) {
      setContacts([]);
      setEntries([]);
    }
  }, [user?.id]);

  return (
    <DataContext.Provider value={{
      contacts,
      entries,
      isLoading,
      stats,
      addContact,
      updateContact,
      deleteContact,
      addEntry,
      updateEntry,
      deleteEntry,
      recordReturn,
      markFullyPaid,
      recordContactReturn,
      markContactFullyPaid,
      getContactEntries,
      getContactById,
      clearAllData,
      loadAllData,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}
