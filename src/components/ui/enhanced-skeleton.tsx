'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ShimmerSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmer?: boolean;
  pulse?: boolean;
}

/**
 * Enhanced skeleton component with shimmer effect
 */
export function ShimmerSkeleton({
  className,
  shimmer = true,
  pulse = false,
  ...props
}: ShimmerSkeletonProps) {
  return (
    <div
      className={cn(
        "rounded-md bg-muted",
        shimmer && "relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent",
        pulse && "animate-pulse",
        className
      )}
      {...props}
    />
  );
}

/**
 * Skeleton text component for text placeholders
 */
export function SkeletonText({
  className,
  lines = 1,
  lastLineWidth = '100%',
  ...props
}: ShimmerSkeletonProps & {
  lines?: number;
  lastLineWidth?: string | number;
}) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines - 1 }).map((_, i) => (
        <ShimmerSkeleton
          key={i}
          className={cn("h-4 w-full", className)}
          {...props}
        />
      ))}
      {lines > 0 && (
        <ShimmerSkeleton
          className={cn("h-4", className)}
          style={{ width: lastLineWidth }}
          {...props}
        />
      )}
    </div>
  );
}

/**
 * Skeleton card component for card placeholders
 */
export function SkeletonCard({ className, ...props }: ShimmerSkeletonProps) {
  return (
    <div className={cn("space-y-3", className)} {...props}>
      <ShimmerSkeleton className="h-40 w-full rounded-xl" />
      <div className="space-y-2">
        <ShimmerSkeleton className="h-4 w-3/4" />
        <ShimmerSkeleton className="h-4 w-full" />
        <ShimmerSkeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

/**
 * Skeleton avatar component for user avatar placeholders
 */
export function SkeletonAvatar({ className, ...props }: ShimmerSkeletonProps) {
  return (
    <ShimmerSkeleton
      className={cn("h-12 w-12 rounded-full", className)}
      {...props}
    />
  );
}

/**
 * Skeleton table component for table placeholders
 */
export function SkeletonTable({
  className,
  rows = 5,
  columns = 4,
  ...props
}: ShimmerSkeletonProps & {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className={cn("w-full space-y-4", className)} {...props}>
      <div className="flex space-x-3">
        {Array.from({ length: columns }).map((_, i) => (
          <ShimmerSkeleton key={i} className="h-8 flex-1" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="flex space-x-3">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <ShimmerSkeleton
                key={colIndex}
                className="h-6 flex-1"
                style={{
                  width: colIndex === 0 ? '30%' : colIndex === columns - 1 ? '15%' : undefined,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}