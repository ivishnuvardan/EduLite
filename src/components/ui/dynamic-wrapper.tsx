/**
 * Dynamic import wrapper with enhanced loading states
 * Provides better UX during component loading
 */

import React, { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2 } from 'lucide-react';

interface DynamicWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  type?: 'card' | 'table' | 'dialog' | 'chart' | 'custom';
  className?: string;
}

const fallbackComponents = {
  card: (
    <div className="space-y-4 min-h-[200px]">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  ),
  table: (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  ),
  dialog: (
    <div className="flex items-center justify-center p-8">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  ),
  chart: (
    <div className="space-y-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  ),
  custom: (
    <div className="flex items-center justify-center p-4">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  ),
};

export function DynamicWrapper({ 
  children, 
  fallback, 
  type = 'custom',
  className 
}: DynamicWrapperProps) {
  const defaultFallback = fallback || fallbackComponents[type];

  return (
    <Suspense fallback={<div className={className}>{defaultFallback}</div>}>
      {children}
    </Suspense>
  );
}

/**
 * HOC for wrapping dynamic imports with loading states
 */
export function withDynamicLoading<T extends object>(
  Component: React.ComponentType<T>,
  loadingType: DynamicWrapperProps['type'] = 'custom'
) {
  return function DynamicComponent(props: T) {
    return (
      <DynamicWrapper type={loadingType}>
        <Component {...props} />
      </DynamicWrapper>
    );
  };
}