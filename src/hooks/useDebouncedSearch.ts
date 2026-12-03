import { useState, useEffect, useCallback } from 'react';

export interface UseDebouncedSearchReturn<T = string> {
  query: T;
  debouncedQuery: T;
  setQuery: React.Dispatch<React.SetStateAction<T>>;
  isDebouncing: boolean;
  clearSearch: () => void;
}

/**
 * Custom hook to delay search/filter execution by `delayMs` (default: 300ms)
 * to optimize real-time filtering performance on large lists and tables.
 */
export function useDebouncedSearch<T = string>(
  initialValue: T,
  delayMs: number = 300
): UseDebouncedSearchReturn<T> {
  const [query, setQuery] = useState<T>(initialValue);
  const [debouncedQuery, setDebouncedQuery] = useState<T>(initialValue);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, delayMs]);

  const clearSearch = useCallback(() => {
    setQuery(initialValue);
    setDebouncedQuery(initialValue);
  }, [initialValue]);

  const isDebouncing = query !== debouncedQuery;

  return {
    query,
    debouncedQuery,
    setQuery,
    isDebouncing,
    clearSearch,
  };
}

/**
 * Lightweight companion hook that debounces any externally controlled search/filter value.
 */
export function useDebouncedValue<T>(value: T, delayMs: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
