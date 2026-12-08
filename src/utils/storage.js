import { STORAGE_KEY } from './constants';
import { seedData } from '../data/seedData';

export const loadStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const storedData = JSON.parse(raw);
      if (storedData.settings?.currency === 'USD') {
        return {
          ...storedData,
          settings: { ...storedData.settings, currency: 'ZAR' },
        };
      }
      return storedData;
    }
  } catch {
    // fall through to seed
  }
  return seedData;
};

export const saveStore = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

export const resetStore = () => {
  localStorage.removeItem(STORAGE_KEY);
  return seedData;
};
