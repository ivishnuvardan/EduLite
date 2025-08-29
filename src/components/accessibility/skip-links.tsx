'use client';

import { useSkipLinks } from '@/hooks/use-accessibility';
import { Button } from '@/components/ui/button';

export function SkipLinks() {
  const { skipLinks, skipTo } = useSkipLinks();

  if (skipLinks.length === 0) return null;

  return (
    <div className="sr-only focus-within:not-sr-only">
      <div className="fixed top-0 left-0 z-[9999] bg-background border-b p-2 flex gap-2">
        {skipLinks.map((link) => (
          <Button
            key={link.id}
            variant="outline"
            size="sm"
            onClick={() => skipTo(link.id)}
            className="focus:not-sr-only"
          >
            Skip to {link.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

// Screen reader only text component
export function ScreenReaderOnly({ children }: { children: React.ReactNode }) {
  return <span className="sr-only">{children}</span>;
}

// Accessible heading component
interface AccessibleHeadingProps {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function AccessibleHeading({ 
  level, 
  children, 
  className = '',
  id 
}: AccessibleHeadingProps) {
  const { registerSkipLink, unregisterSkipLink } = useSkipLinks();
  
  const Tag = `h${level}` as keyof JSX.IntrinsicElements;
  const headingId = id || `heading-${Math.random().toString(36).substr(2, 9)}`;

  // Register skip link for main headings
  React.useEffect(() => {
    if (level <= 2 && id) {
      registerSkipLink(id, children?.toString() || 'Section');
      return () => unregisterSkipLink(id);
    }
  }, [level, id, children, registerSkipLink, unregisterSkipLink]);

  return (
    <Tag id={headingId} className={className} tabIndex={-1}>
      {children}
    </Tag>
  );
}

// Accessible form field component
interface AccessibleFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  description?: string;
  required?: boolean;
  className?: string;
}

export function AccessibleField({
  label,
  children,
  error,
  description,
  required = false,
  className = '',
}: AccessibleFieldProps) {
  const fieldId = `field-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = error ? `${fieldId}-error` : undefined;
  const descriptionId = description ? `${fieldId}-description` : undefined;

  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor={fieldId} className="text-sm font-medium">
        {label}
        {required && (
          <span className="text-destructive ml-1" aria-label="required">
            *
          </span>
        )}
      </label>
      
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      
      <div>
        {React.cloneElement(children as React.ReactElement, {
          id: fieldId,
          'aria-describedby': [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
          'aria-invalid': error ? 'true' : undefined,
          'aria-required': required,
        })}
      </div>
      
      {error && (
        <p id={errorId} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Import React for cloneElement
import React from 'react';