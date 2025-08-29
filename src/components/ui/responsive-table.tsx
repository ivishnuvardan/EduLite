/**
 * Mobile-responsive table component
 * Automatically switches between table and card layout based on screen size
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ResponsiveTableColumn {
  key: string;
  label: string;
  className?: string;
  render?: (value: any, row: any) => React.ReactNode;
  mobileLabel?: string;
  hideOnMobile?: boolean;
}

interface ResponsiveTableProps {
  data: any[];
  columns: ResponsiveTableColumn[];
  className?: string;
  emptyState?: React.ReactNode;
  isLoading?: boolean;
  onRowClick?: (row: any) => void;
  keyField?: string;
}

export function ResponsiveTable({
  data,
  columns,
  className,
  emptyState,
  isLoading = false,
  onRowClick,
  keyField = 'id'
}: ResponsiveTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {/* Desktop skeleton */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.className}>
                    <div className="h-4 bg-muted animate-pulse rounded" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        {/* Mobile skeleton */}
        <div className="md:hidden space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 space-y-2">
                <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
                <div className="h-3 bg-muted animate-pulse rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!data.length && emptyState) {
    return <div className={className}>{emptyState}</div>;
  }

  return (
    <div className={className}>
      {/* Desktop Table View */}
      <div className="hidden md:block">
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.className}>
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow 
                  key={row[keyField]} 
                  className={onRowClick ? "cursor-pointer hover:bg-muted/50" : ""}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {data.map((row) => (
          <Card 
            key={row[keyField]} 
            className={cn(
              "transition-colors",
              onRowClick && "cursor-pointer hover:bg-muted/50"
            )}
            onClick={() => onRowClick?.(row)}
          >
            <CardContent className="p-4 space-y-2">
              {columns
                .filter(column => !column.hideOnMobile)
                .map((column) => {
                  const value = row[column.key];
                  const displayValue = column.render ? column.render(value, row) : value;
                  const label = column.mobileLabel || column.label;
                  
                  return (
                    <div key={column.key} className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground font-medium">
                        {label}:
                      </span>
                      <span className="text-sm font-medium">
                        {displayValue}
                      </span>
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Common render functions for table cells
 */
export const tableCellRenderers = {
  badge: (variant: 'default' | 'secondary' | 'outline' | 'destructive' = 'default') => 
    (value: string) => <Badge variant={variant}>{value}</Badge>,
  
  date: (value: string) => {
    if (!value) return 'N/A';
    return new Date(value).toLocaleDateString();
  },
  
  truncate: (maxLength: number = 30) => (value: string) => {
    if (!value) return '';
    return value.length > maxLength ? `${value.substring(0, maxLength)}...` : value;
  },
  
  email: (value: string) => (
    <a href={`mailto:${value}`} className="text-primary hover:underline">
      {value}
    </a>
  ),
  
  phone: (value: string) => (
    <a href={`tel:${value}`} className="text-primary hover:underline">
      {value}
    </a>
  ),
};