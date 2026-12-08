import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { loadStore, saveStore, resetStore } from '../utils/storage';
import { generateId } from '../utils/formatters';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const [store, setStore] = useState(loadStore);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const update = useCallback((updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      return next;
    });
  }, []);

  const logActivity = useCallback((userId, action, module, details) => {
    update((prev) => ({
      ...prev,
      activityLogs: [
        { id: generateId('log'), userId, action, module, details, timestamp: new Date().toISOString() },
        ...prev.activityLogs,
      ].slice(0, 500),
    }));
  }, [update]);

  const addNotification = useCallback((notification) => {
    update((prev) => ({
      ...prev,
      notifications: [
        { id: generateId('not'), read: false, createdAt: new Date().toISOString(), ...notification },
        ...prev.notifications,
      ],
    }));
  }, [update]);

  const resetData = useCallback(() => {
    const fresh = resetStore();
    setStore(fresh);
    return fresh;
  }, []);

  const backupData = useCallback(() => store, [store]);

  const restoreData = useCallback((data) => {
    setStore(data);
  }, []);

  return (
    <StoreContext.Provider value={{ store, update, logActivity, addNotification, resetData, backupData, restoreData }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};
