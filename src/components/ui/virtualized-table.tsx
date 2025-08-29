/**
 * Virtualized table component for large datasets
 * Uses react-window for performance optimization
 */

import React, { useMemo } from 'react';
import { FixedSizeList as List } from 'react-window';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface VirtualizedTableColumn<T> {
  key: keyof T;
  label: string;
  width?: number;
  className?: string;
  render?: (value: any, row: T, index: number) => React.ReactNode;
}

interface VirtualizedTableProps<T> {
  data: T[];
  columns: VirtualizedTableColumn<T>[];
  height?: number;
  itemHeight?: number;
  className?: string;
  onRowClick?: (row: T, index: number) => void;
  keyField?: keyof T;
  emptyState?: React.ReactNode;
  isLoading?: boolean;
}

interface RowProps<T> {
  index: number;
  style: React.CSSProperties;
  data: {
    items: T[];
    columns: VirtualizedTableColumn<T>[];
    onRowClick?: (row: T, index: number) => void;
    keyField: keyof T;
  };
}

function VirtualizedRow<T>({ index, style, data }: RowProps<T>) {
  const { items, columns, onRowClick, keyField } = data;
  const row = items[index];

  if (!row) return null;

  return (
    <div style={style}>
      <TableRow
        className={cn(
          "border-b transition-colors hover:bg-muted/50",
          onRowClick && "cursor-pointer"
        )}
        onClick={() => onRowClick?.(row, index)}
      >
        {columns.map((column) => {
          const value = row[column.key];
          const displayValue = column.render ? column.render(value, row, index) : String(value || '');
          
          return (
            <TableCell
              key={String(column.key)}
              className={cn(column.className)}
              style={{ width: column.width }}
            >
              {displayValue}
            </TableCell>
          );
        })}
      </TableRow>
    </div>
  );
}

export function VirtualizedTable<T>({
  data,
  columns,
  height = 400,
  itemHeight = 52,
  className,
  onRowClick,
  keyField = 'id' as keyof T,
  emptyState,
  isLoading = false,
}: VirtualizedTableProps<T>) {
  const itemData = useMemo(() => ({
    items: data,
    columns,
    onRowClick,
    keyField,
  } as any), [data, columns, onRowClick, keyField]);

  if (isLoading) {
    return (
      <div className={cn("border rounded-lg", className)}>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={String(column.key)} className={column.className}>
                  <div className="h-4 bg-muted animate-pulse rounded" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {columns.map((column) => (
                  <TableCell key={String(column.key)}>
                    <div className="h-4 bg-muted animate-pulse rounded" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (data.length === 0 && emptyState) {
    return <div className={className}>{emptyState}</div>;
  }

  return (
    <div className={cn("border rounded-lg overflow-hidden", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead 
                key={String(column.key)} 
                className={column.className}
                style={{ width: column.width }}
              >
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
      </Table>
      
      <div className="relative">
        <List
          height={height}
          width="100%"
          itemCount={data.length}
          itemSize={itemHeight}
          itemData={itemData}
          overscanCount={5}
        >
          {VirtualizedRow}
        </List>
      </div>
    </div>
  );
}

/**
 * Hook for calculating optimal virtualization settings
 */
export function useVirtualizationSettings(
  itemCount: number,
  containerHeight?: number
) {
  return useMemo(() => {
    const defaultItemHeight = 52;
    const defaultContainerHeight = 400;
    const maxHeight = 600;
    
    // Calculate optimal height based on item count
    const calculatedHeight = Math.min(
      itemCount * defaultItemHeight + 40, // +40 for header
      containerHeight || defaultContainerHeight
    );
    
    const shouldVirtualize = itemCount > 50; // Virtualize for 50+ items
    
    return {
      height: Math.min(calculatedHeight, maxHeight),
      itemHeight: defaultItemHeight,
      shouldVirtualize,
      estimatedTotalHeight: itemCount * defaultItemHeight,
    };
  }, [itemCount, containerHeight]);
}