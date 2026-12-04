import { useCallback, useEffect, useState } from 'react';
import {
  createDefaultData,
  createFirstRunData,
  parseData,
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  type AppData,
} from '../lib/state';

function initialState(): { data: AppData; error: string | null } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    // No save at all means a genuinely new browser, which is the only time we ask how to start.
    return { data: stored ? parseData(stored) : createFirstRunData(), error: null };
  } catch {
    return {
      data: createDefaultData(),
      error:
        'Saved progress could not be loaded. Export a backup before closing if your browser blocks storage.',
    };
  }
}

export default function useAppData() {
  const [initial] = useState(initialState);
  const [data, setData] = useState(initial.data);
  const [storageError, setStorageError] = useState(initial.error);

  useEffect(() => {
    if (initial.error && data === initial.data) {
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setStorageError(
        'Your browser is not saving progress. You can still practise, but export a backup before closing.',
      );
    }
  }, [data, initial]);

  const update = useCallback((change: (previous: AppData) => AppData) => {
    setData(change);
  }, []);

  return { data, update, storageError };
}
