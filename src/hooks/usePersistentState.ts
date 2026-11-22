import { useEffect, useState } from 'react';

/**
 * Persists user preferences and committed habits in localStorage with
 * runtime validation and safe fallback on corrupted storage or private mode.
 */
export function usePersistentState<T>(
  storageKey: string,
  initialValue: T,
  validator?: (value: unknown) => value is T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        return initialValue;
      }
      const parsed: unknown = JSON.parse(raw);
      if (validator && !validator(parsed)) {
        return initialValue;
      }
      return parsed as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore quota or private-browsing storage restrictions
    }
  }, [storageKey, state]);

  return [state, setState];
}
