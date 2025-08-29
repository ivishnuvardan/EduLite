/**
 * Secure Actions Hook for EduLite
 * 
 * This hook provides a consistent interface for calling secure server actions
 * with proper error handling, loading states, and user feedback.
 */

import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { AppError } from '@/lib/errors';

interface UseSecureActionOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: AppError) => void;
  successMessage?: string;
  errorMessage?: string;
  invalidateQueries?: string[];
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
}

interface SecureActionState<T> {
  data: T | null;
  isLoading: boolean;
  error: AppError | null;
  execute: (...args: any[]) => Promise<T | null>;
  reset: () => void;
}

/**
 * Hook for executing secure server actions with consistent error handling
 */
export function useSecureAction<T = any>(
  action: (...args: any[]) => Promise<T>,
  options: UseSecureActionOptions = {}
): SecureActionState<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    onSuccess,
    onError,
    successMessage,
    errorMessage,
    invalidateQueries = [],
    showSuccessToast = true,
    showErrorToast = true,
  } = options;

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await action(...args);
      setData(result);

      // Invalidate specified queries
      if (invalidateQueries.length > 0) {
        await Promise.all(
          invalidateQueries.map(queryKey => 
            queryClient.invalidateQueries({ queryKey: [queryKey] })
          )
        );
      }

      // Show success toast
      if (showSuccessToast && successMessage) {
        toast({
          title: 'Success',
          description: successMessage,
        });
      }

      // Call success callback
      if (onSuccess) {
        onSuccess(result);
      }

      return result;
    } catch (err) {
      const appError = err as AppError;
      setError(appError);

      // Show error toast
      if (showErrorToast) {
        toast({
          title: 'Error',
          description: errorMessage || appError.message || 'An unexpected error occurred',
          variant: 'destructive',
        });
      }

      // Call error callback
      if (onError) {
        onError(appError);
      }

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [action, onSuccess, onError, successMessage, errorMessage, invalidateQueries, showSuccessToast, showErrorToast, toast, queryClient]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    data,
    isLoading,
    error,
    execute,
    reset,
  };
}

/**
 * Hook for batch operations with progress tracking
 */
export function useSecureBatchAction<T = any>(
  action: (item: any) => Promise<T>,
  options: UseSecureActionOptions & {
    onProgress?: (completed: number, total: number) => void;
  } = {}
) {
  const [results, setResults] = useState<(T | Error)[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [error, setError] = useState<AppError | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    onSuccess,
    onError,
    onProgress,
    successMessage,
    errorMessage,
    invalidateQueries = [],
    showSuccessToast = true,
    showErrorToast = true,
  } = options;

  const execute = useCallback(async (items: any[]): Promise<(T | Error)[]> => {
    setIsLoading(true);
    setError(null);
    setResults([]);
    setProgress({ completed: 0, total: items.length });

    const batchResults: (T | Error)[] = [];

    try {
      for (let i = 0; i < items.length; i++) {
        try {
          const result = await action(items[i]);
          batchResults.push(result);
        } catch (err) {
          batchResults.push(err as Error);
        }

        const completed = i + 1;
        setProgress({ completed, total: items.length });
        setResults([...batchResults]);

        if (onProgress) {
          onProgress(completed, items.length);
        }
      }

      // Invalidate specified queries
      if (invalidateQueries.length > 0) {
        await Promise.all(
          invalidateQueries.map(queryKey => 
            queryClient.invalidateQueries({ queryKey: [queryKey] })
          )
        );
      }

      const successCount = batchResults.filter(r => !(r instanceof Error)).length;
      const errorCount = batchResults.filter(r => r instanceof Error).length;

      // Show success toast
      if (showSuccessToast) {
        toast({
          title: 'Batch Operation Complete',
          description: successMessage || `${successCount} successful, ${errorCount} failed`,
        });
      }

      // Call success callback
      if (onSuccess) {
        onSuccess(batchResults);
      }

      return batchResults;
    } catch (err) {
      const appError = err as AppError;
      setError(appError);

      // Show error toast
      if (showErrorToast) {
        toast({
          title: 'Batch Operation Failed',
          description: errorMessage || appError.message || 'Batch operation failed',
          variant: 'destructive',
        });
      }

      // Call error callback
      if (onError) {
        onError(appError);
      }

      return batchResults;
    } finally {
      setIsLoading(false);
    }
  }, [action, onSuccess, onError, onProgress, successMessage, errorMessage, invalidateQueries, showSuccessToast, showErrorToast, toast, queryClient]);

  const reset = useCallback(() => {
    setResults([]);
    setError(null);
    setProgress({ completed: 0, total: 0 });
    setIsLoading(false);
  }, []);

  return {
    results,
    isLoading,
    progress,
    error,
    execute,
    reset,
  };
}

/**
 * Hook for optimistic updates with rollback capability
 */
export function useOptimisticAction<T = any>(
  action: (...args: any[]) => Promise<T>,
  options: UseSecureActionOptions & {
    optimisticUpdate?: (args: any[]) => void;
    rollback?: () => void;
  } = {}
) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    onSuccess,
    onError,
    optimisticUpdate,
    rollback,
    successMessage,
    errorMessage,
    invalidateQueries = [],
    showSuccessToast = true,
    showErrorToast = true,
  } = options;

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    setIsLoading(true);
    setError(null);

    // Apply optimistic update
    if (optimisticUpdate) {
      optimisticUpdate(args);
    }

    try {
      const result = await action(...args);

      // Invalidate specified queries
      if (invalidateQueries.length > 0) {
        await Promise.all(
          invalidateQueries.map(queryKey => 
            queryClient.invalidateQueries({ queryKey: [queryKey] })
          )
        );
      }

      // Show success toast
      if (showSuccessToast && successMessage) {
        toast({
          title: 'Success',
          description: successMessage,
        });
      }

      // Call success callback
      if (onSuccess) {
        onSuccess(result);
      }

      return result;
    } catch (err) {
      const appError = err as AppError;
      setError(appError);

      // Rollback optimistic update
      if (rollback) {
        rollback();
      }

      // Show error toast
      if (showErrorToast) {
        toast({
          title: 'Error',
          description: errorMessage || appError.message || 'An unexpected error occurred',
          variant: 'destructive',
        });
      }

      // Call error callback
      if (onError) {
        onError(appError);
      }

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [action, optimisticUpdate, rollback, onSuccess, onError, successMessage, errorMessage, invalidateQueries, showSuccessToast, showErrorToast, toast, queryClient]);

  return {
    isLoading,
    error,
    execute,
  };
}

/**
 * Hook for form submissions with validation
 */
export function useSecureForm<T = any>(
  action: (data: any) => Promise<T>,
  options: UseSecureActionOptions & {
    validate?: (data: any) => string[] | null;
    transform?: (data: any) => any;
  } = {}
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [error, setError] = useState<AppError | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    validate,
    transform,
    onSuccess,
    onError,
    successMessage,
    errorMessage,
    invalidateQueries = [],
    showSuccessToast = true,
    showErrorToast = true,
  } = options;

  const submit = useCallback(async (data: any): Promise<T | null> => {
    setIsSubmitting(true);
    setValidationErrors([]);
    setError(null);

    // Client-side validation
    if (validate) {
      const errors = validate(data);
      if (errors && errors.length > 0) {
        setValidationErrors(errors);
        setIsSubmitting(false);
        return null;
      }
    }

    // Transform data if needed
    const transformedData = transform ? transform(data) : data;

    try {
      const result = await action(transformedData);

      // Invalidate specified queries
      if (invalidateQueries.length > 0) {
        await Promise.all(
          invalidateQueries.map(queryKey => 
            queryClient.invalidateQueries({ queryKey: [queryKey] })
          )
        );
      }

      // Show success toast
      if (showSuccessToast && successMessage) {
        toast({
          title: 'Success',
          description: successMessage,
        });
      }

      // Call success callback
      if (onSuccess) {
        onSuccess(result);
      }

      return result;
    } catch (err) {
      const appError = err as AppError;
      setError(appError);

      // Handle validation errors from server
      if (appError.code === 'VALIDATION_ERROR' && appError.details) {
        const serverErrors = Array.isArray(appError.details) 
          ? appError.details.map((detail: any) => detail.message || detail)
          : [appError.message];
        setValidationErrors(serverErrors);
      }

      // Show error toast
      if (showErrorToast) {
        toast({
          title: 'Form Submission Failed',
          description: errorMessage || appError.message || 'Please check the form and try again',
          variant: 'destructive',
        });
      }

      // Call error callback
      if (onError) {
        onError(appError);
      }

      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, [action, validate, transform, onSuccess, onError, successMessage, errorMessage, invalidateQueries, showSuccessToast, showErrorToast, toast, queryClient]);

  const reset = useCallback(() => {
    setValidationErrors([]);
    setError(null);
    setIsSubmitting(false);
  }, []);

  return {
    isSubmitting,
    validationErrors,
    error,
    submit,
    reset,
  };
}