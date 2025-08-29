/**
 * Optimized Image Component for EduLite
 * 
 * Provides lazy loading, progressive enhancement, and performance optimization
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface OptimizedImageProps extends Omit<ImageProps, 'onLoad' | 'onError'> {
  fallbackSrc?: string;
  showSkeleton?: boolean;
  skeletonClassName?: string;
  containerClassName?: string;
  lazy?: boolean;
  progressive?: boolean;
  onLoadComplete?: () => void;
  onError?: (error: Error) => void;
}

export function OptimizedImage({
  src,
  alt,
  fallbackSrc = '/images/placeholder.png',
  showSkeleton = true,
  skeletonClassName,
  containerClassName,
  lazy = true,
  progressive = true,
  className,
  onLoadComplete,
  onError,
  ...props
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  const [isVisible, setIsVisible] = useState(!lazy);
  const elementRef = useRef<HTMLDivElement>(null);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy || isVisible) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => observer.disconnect();
  }, [lazy, isVisible]);

  // Progressive image loading
  useEffect(() => {
    if (!progressive || !src) return;

    // Create a low-quality placeholder if available
    const img = new window.Image();
    img.onload = () => {
      setCurrentSrc(src);
    };
    img.onerror = () => {
      setHasError(true);
      setCurrentSrc(fallbackSrc);
    };
    
    // Start loading the full-quality image
    img.src = typeof src === 'string' ? src : (src as { src: string }).src || src.toString();
  }, [src, fallbackSrc, progressive]);

  const handleLoad = () => {
    setIsLoading(false);
    onLoadComplete?.();
  };

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
    setCurrentSrc(fallbackSrc);
    onError?.(new Error(`Failed to load image: ${src}`));
  };

  // Don't render image until it's visible (if lazy loading is enabled)
  if (lazy && !isVisible) {
    return (
      <div
        ref={elementRef as React.RefObject<HTMLDivElement>}
        className={cn('relative overflow-hidden', containerClassName)}
        style={{ aspectRatio: props.width && props.height ? `${props.width}/${props.height}` : undefined }}
      >
        {showSkeleton && (
          <Skeleton className={cn('w-full h-full', skeletonClassName)} />
        )}
      </div>
    );
  }

  return (
    <div
      ref={elementRef as React.RefObject<HTMLDivElement>}
      className={cn('relative overflow-hidden', containerClassName)}
    >
      {/* Loading skeleton */}
      {isLoading && showSkeleton && (
        <Skeleton 
          className={cn(
            'absolute inset-0 w-full h-full z-10',
            skeletonClassName
          )} 
        />
      )}
      
      {/* Optimized image */}
      <Image
        src={currentSrc}
        alt={alt}
        className={cn(
          'transition-opacity duration-300',
          isLoading ? 'opacity-0' : 'opacity-100',
          hasError && 'grayscale',
          className
        )}
        onLoad={handleLoad}
        onError={handleError}
        priority={!lazy}
        quality={hasError ? 50 : 85}
        placeholder={progressive ? 'blur' : 'empty'}
        blurDataURL={progressive ? 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R+Rq' : undefined}
        {...props}
      />
      
      {/* Error state indicator */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-500 text-sm">
          <span>Image unavailable</span>
        </div>
      )}
    </div>
  );
}

// Avatar component with optimized image
export function OptimizedAvatar({
  src,
  alt,
  size = 40,
  className,
  fallback,
  ...props
}: {
  src?: string;
  alt: string;
  size?: number;
  className?: string;
  fallback?: string;
} & Omit<OptimizedImageProps, 'width' | 'height'>) {
  const initials = fallback || alt.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (!src) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-gray-200 text-gray-600 font-medium',
          className
        )}
        style={{ width: size, height: size, fontSize: size * 0.4 }}
      >
        {initials}
      </div>
    );
  }

  return (
    <OptimizedImage
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={cn('rounded-full object-cover', className)}
      containerClassName="rounded-full"
      {...props}
    />
  );
}

// Logo component with optimized loading
export function OptimizedLogo({
  src,
  alt = 'Logo',
  width = 120,
  height = 40,
  className,
  ...props
}: {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
} & Omit<OptimizedImageProps, 'width' | 'height' | 'alt'>) {
  return (
    <OptimizedImage
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={cn('object-contain', className)}
      lazy={false} // Logos should load immediately
      priority={true}
      {...props}
    />
  );
}

// Gallery component with lazy loading
export function ImageGallery({
  images,
  className,
  itemClassName,
}: {
  images: Array<{ src: string; alt: string; caption?: string }>;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <div className={cn('grid gap-4', className)}>
      {images.map((image, index) => (
        <div key={index} className={cn('space-y-2', itemClassName)}>
          <OptimizedImage
            src={image.src}
            alt={image.alt}
            width={400}
            height={300}
            className="w-full h-auto rounded-lg"
            lazy={index > 2} // Load first 3 images immediately
          />
          {image.caption && (
            <p className="text-sm text-gray-600 text-center">{image.caption}</p>
          )}
        </div>
      ))}
    </div>
  );
}
