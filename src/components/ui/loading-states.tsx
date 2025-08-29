'use client';

import { cn } from '@/lib/utils';

// Skeleton loading components
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-muted',
        className
      )}
      {...props}
    />
  );
}

// Card skeleton
export function CardSkeleton({ 
  className,
  showAvatar = false,
  lines = 2 
}: { 
  className?: string;
  showAvatar?: boolean;
  lines?: number;
}) {
  return (
    <div className={cn('rounded-lg border bg-card p-6 animate-fade-in', className)}>
      <div className="space-y-3">
        <div className="flex items-center space-x-3">
          {showAvatar && <Skeleton className="h-10 w-10 rounded-full" />}
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
        <Skeleton className="h-8 w-full" />
        <div className="space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <Skeleton 
              key={i} 
              className={cn(
                'h-3',
                i === lines - 1 ? 'w-4/5' : 'w-full'
              )} 
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Metric card skeleton
export function MetricCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-lg border bg-card p-6 animate-fade-in', className)}>
      <div className="flex items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-4 rounded" />
      </div>
      <div className="space-y-1">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

// Table skeleton
export function TableSkeleton({ 
  rows = 5, 
  columns = 4,
  className 
}: { 
  rows?: number; 
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-3', className)}>
      {/* Header */}
      <div className="flex space-x-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex space-x-4">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Spinner components
export function Spinner({ 
  size = 'md',
  className 
}: { 
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div
      className={cn(
        'animate-spin rounded-full border-2 border-current border-t-transparent',
        sizeClasses[size],
        className
      )}
    />
  );
}

// Dots loading indicator
export function DotsLoader({ className }: { className?: string }) {
  return (
    <div className={cn('flex space-x-1', className)}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-2 w-2 bg-current rounded-full animate-pulse"
          style={{
            animationDelay: `${i * 0.2}s`,
            animationDuration: '1s',
          }}
        />
      ))}
    </div>
  );
}

// Pulse loading indicator
export function PulseLoader({ className }: { className?: string }) {
  return (
    <div className={cn('flex space-x-2', className)}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-3 w-3 bg-current rounded-full animate-bounce"
          style={{
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
}

// Loading overlay
export function LoadingOverlay({ 
  isLoading,
  children,
  className,
  message = 'Loading...',
  blur = true 
}: {
  isLoading: boolean;
  children: React.ReactNode;
  className?: string;
  message?: string;
  blur?: boolean;
}) {
  return (
    <div className={cn('relative', className)}>
      {children}
      {isLoading && (
        <div className={cn(
          'absolute inset-0 flex items-center justify-center z-50 animate-fade-in',
          blur ? 'bg-background/80 backdrop-blur-sm' : 'bg-background/60'
        )}>
          <div className="flex flex-col items-center space-y-3 animate-scale-in">
            <Spinner size="lg" />
            <p className="text-sm text-muted-foreground font-medium">{message}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Full screen loading overlay
export function FullScreenLoader({ 
  isLoading,
  message = 'Loading...' 
}: {
  isLoading: boolean;
  message?: string;
}) {
  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center z-[9999] animate-fade-in">
      <div className="flex flex-col items-center space-y-4 animate-scale-in">
        <Spinner size="lg" />
        <p className="text-lg font-medium text-foreground">{message}</p>
      </div>
    </div>
  );
}

// Progress bar with animation
export function AnimatedProgressBar({
  progress,
  className,
  showPercentage = false,
}: {
  progress: number;
  className?: string;
  showPercentage?: boolean;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
          style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
        />
      </div>
      {showPercentage && (
        <div className="text-right text-sm text-muted-foreground">
          {Math.round(progress)}%
        </div>
      )}
    </div>
  );
}

// Shimmer effect
export function ShimmerEffect({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-shimmer bg-gradient-to-r from-muted via-muted/50 to-muted bg-[length:400%_100%]',
        className
      )}
    />
  );
}

// Add shimmer animation to tailwind config
// @keyframes shimmer {
//   0% { background-position: -400% 0; }
//   100% { background-position: 400% 0; }
// }
// .animate-shimmer {
//   animation: shimmer 2s ease-in-out infinite;
// }