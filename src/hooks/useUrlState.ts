'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

/**
 * Hook for managing state in URL search parameters
 */
export function useUrlState<T>(
  key: string,
  defaultValue: T,
  options: {
    serialize?: (value: T) => string;
    deserialize?: (value: string) => T;
    replace?: boolean; // Use replace instead of push for navigation
  } = {}
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    serialize = (value: T) => JSON.stringify(value),
    deserialize = (value: string) => {
      try {
        return JSON.parse(value);
      } catch {
        return defaultValue;
      }
    },
    replace = true,
  } = options;

  // Get initial value from URL or use default
  const getInitialValue = useCallback(() => {
    const urlValue = searchParams.get(key);
    if (urlValue) {
      return deserialize(urlValue);
    }
    return defaultValue;
  }, [key, searchParams, deserialize, defaultValue]);

  const [state, setState] = useState<T>(getInitialValue);

  // Update URL when state changes
  const updateUrl = useCallback((newValue: T) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (newValue === defaultValue || newValue === null || newValue === undefined) {
      params.delete(key);
    } else {
      params.set(key, serialize(newValue));
    }

    const newUrl = `${pathname}?${params.toString()}`;
    
    if (replace) {
      router.replace(newUrl);
    } else {
      router.push(newUrl);
    }
  }, [key, pathname, router, searchParams, serialize, defaultValue, replace]);

  // Update state and URL
  const setValue = useCallback((newValue: T | ((prev: T) => T)) => {
    setState(prevState => {
      const nextValue = typeof newValue === 'function' 
        ? (newValue as (prev: T) => T)(prevState)
        : newValue;
      
      updateUrl(nextValue);
      return nextValue;
    });
  }, [updateUrl]);

  // Sync with URL changes (browser back/forward)
  useEffect(() => {
    const urlValue = getInitialValue();
    setState(urlValue);
  }, [getInitialValue]);

  return [state, setValue] as const;
}

/**
 * Hook for managing search filters in URL
 */
export function useUrlFilters<T extends Record<string, any>>(
  defaultFilters: T,
  options: {
    key?: string;
    replace?: boolean;
  } = {}
) {
  const { key = 'filters', replace = true } = options;

  const [filters, setFilters] = useUrlState(key, defaultFilters, {
    replace,
    serialize: (value: T) => {
      // Only serialize non-default values
      const nonDefaultFilters = Object.entries(value).reduce((acc, [k, v]) => {
        if (v !== defaultFilters[k as keyof T] && v !== '' && v !== null && v !== undefined) {
          acc[k] = v;
        }
        return acc;
      }, {} as Record<string, any>);
      
      return Object.keys(nonDefaultFilters).length > 0 
        ? btoa(JSON.stringify(nonDefaultFilters))
        : '';
    },
    deserialize: (value: string) => {
      try {
        const decoded = JSON.parse(atob(value));
        return { ...defaultFilters, ...decoded };
      } catch {
        return defaultFilters;
      }
    },
  });

  const updateFilter = useCallback((key: keyof T, value: T[keyof T]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, [setFilters]);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, [setFilters, defaultFilters]);

  const clearFilter = useCallback((key: keyof T) => {
    setFilters(prev => ({ ...prev, [key]: defaultFilters[key] }));
  }, [setFilters, defaultFilters]);

  return {
    filters,
    setFilters,
    updateFilter,
    resetFilters,
    clearFilter,
  };
}

/**
 * Hook for managing table state in URL (pagination, sorting, etc.)
 */
export function useUrlTableState(
  defaultState: {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
  } = {}
) {
  const defaults = {
    page: 1,
    pageSize: 10,
    sortBy: '',
    sortOrder: 'asc' as const,
    search: '',
    ...defaultState,
  };

  return useUrlFilters(defaults, { key: 'table' });
}

/**
 * Hook for managing view preferences in URL
 */
export function useUrlViewState(
  defaultView: {
    layout?: 'grid' | 'list' | 'table';
    density?: 'compact' | 'comfortable' | 'spacious';
    columns?: string[];
  } = {}
) {
  const defaults = {
    layout: 'table' as const,
    density: 'comfortable' as const,
    columns: [],
    ...defaultView,
  };

  return useUrlFilters(defaults, { key: 'view' });
}