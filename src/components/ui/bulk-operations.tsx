/**
 * Bulk operations component for tables
 * Provides multi-select and batch actions functionality
 */

import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { 
  ChevronDown, 
  Trash2, 
  Edit, 
  Download, 
  Mail, 
  Archive,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BulkAction<T> {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  variant?: 'default' | 'destructive' | 'secondary';
  action: (selectedItems: T[]) => Promise<void> | void;
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
}

interface BulkOperationsProps<T> {
  items: T[];
  selectedItems: T[];
  onSelectionChange: (selectedItems: T[]) => void;
  actions: BulkAction<T>[];
  keyField?: keyof T;
  className?: string;
  isLoading?: boolean;
}

export function BulkOperations<T>({
  items,
  selectedItems,
  onSelectionChange,
  actions,
  keyField = 'id' as keyof T,
  className,
  isLoading = false,
}: BulkOperationsProps<T>) {
  const [isExecuting, setIsExecuting] = useState<string | null>(null);

  const isAllSelected = items.length > 0 && selectedItems.length === items.length;
  const isPartiallySelected = selectedItems.length > 0 && selectedItems.length < items.length;

  const handleSelectAll = useCallback(() => {
    if (isAllSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(items);
    }
  }, [isAllSelected, items, onSelectionChange]);

  const handleActionClick = useCallback(async (action: BulkAction<T>) => {
    if (selectedItems.length === 0) return;

    if (action.requiresConfirmation) {
      const confirmed = window.confirm(
        action.confirmationMessage || 
        `Are you sure you want to ${action.label.toLowerCase()} ${selectedItems.length} item(s)?`
      );
      if (!confirmed) return;
    }

    setIsExecuting(action.id);
    try {
      await action.action(selectedItems);
      onSelectionChange([]); // Clear selection after successful action
    } catch (error) {
      console.error(`Bulk action ${action.id} failed:`, error);
    } finally {
      setIsExecuting(null);
    }
  }, [selectedItems, onSelectionChange]);

  if (items.length === 0) return null;

  return (
    <div className={cn("flex items-center gap-4 p-4 bg-muted/50 rounded-lg", className)}>
      <div className="flex items-center gap-2">
        <Checkbox
          checked={isAllSelected}
          ref={(el) => {
            if (el) (el as any).indeterminate = isPartiallySelected;
          }}
          onCheckedChange={handleSelectAll}
          disabled={isLoading}
        />
        <span className="text-sm text-muted-foreground">
          {selectedItems.length === 0 
            ? `Select items (${items.length} total)`
            : `${selectedItems.length} of ${items.length} selected`
          }
        </span>
        {selectedItems.length > 0 && (
          <Badge variant="secondary" className="ml-2">
            {selectedItems.length}
          </Badge>
        )}
      </div>

      {selectedItems.length > 0 && (
        <div className="flex items-center gap-2 ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                disabled={isLoading || isExecuting !== null}
              >
                {isExecuting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Bulk Actions
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {actions.map((action, index) => {
                const Icon = action.icon;
                const isCurrentlyExecuting = isExecuting === action.id;
                
                return (
                  <React.Fragment key={action.id}>
                    <DropdownMenuItem
                      onClick={() => handleActionClick(action)}
                      disabled={isCurrentlyExecuting || (isExecuting !== null)}
                      className={cn(
                        action.variant === 'destructive' && 
                        "text-destructive focus:text-destructive"
                      )}
                    >
                      {isCurrentlyExecuting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        Icon && <Icon className="mr-2 h-4 w-4" />
                      )}
                      {action.label}
                    </DropdownMenuItem>
                    {index < actions.length - 1 && 
                     actions[index + 1]?.variant === 'destructive' && 
                     action.variant !== 'destructive' && (
                      <DropdownMenuSeparator />
                    )}
                  </React.Fragment>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}

/**
 * Hook for managing bulk selection state
 */
export function useBulkSelection<T>(
  items: T[],
  keyField: keyof T = 'id' as keyof T
) {
  const [selectedItems, setSelectedItems] = useState<T[]>([]);

  const isSelected = useCallback((item: T) => {
    return selectedItems.some(selected => selected[keyField] === item[keyField]);
  }, [selectedItems, keyField]);

  const toggleSelection = useCallback((item: T) => {
    setSelectedItems(prev => {
      const isCurrentlySelected = prev.some(selected => selected[keyField] === item[keyField]);
      
      if (isCurrentlySelected) {
        return prev.filter(selected => selected[keyField] !== item[keyField]);
      } else {
        return [...prev, item];
      }
    });
  }, [keyField]);

  const clearSelection = useCallback(() => {
    setSelectedItems([]);
  }, []);

  const selectAll = useCallback(() => {
    setSelectedItems(items);
  }, [items]);

  return {
    selectedItems,
    setSelectedItems,
    isSelected,
    toggleSelection,
    clearSelection,
    selectAll,
    selectedCount: selectedItems.length,
    isAllSelected: items.length > 0 && selectedItems.length === items.length,
    isPartiallySelected: selectedItems.length > 0 && selectedItems.length < items.length,
  };
}

/**
 * Common bulk actions for different data types
 */
export const commonBulkActions = {
  // Lead actions
  leads: {
    markAsContacted: {
      id: 'mark-contacted',
      label: 'Mark as Contacted',
      icon: CheckCircle,
      variant: 'default' as const,
    },
    markAsQualified: {
      id: 'mark-qualified',
      label: 'Mark as Qualified',
      icon: CheckCircle,
      variant: 'default' as const,
    },
    markAsLost: {
      id: 'mark-lost',
      label: 'Mark as Lost',
      icon: XCircle,
      variant: 'secondary' as const,
    },
    delete: {
      id: 'delete',
      label: 'Delete Selected',
      icon: Trash2,
      variant: 'destructive' as const,
      requiresConfirmation: true,
    },
    export: {
      id: 'export',
      label: 'Export to CSV',
      icon: Download,
      variant: 'default' as const,
    },
  },

  // Application actions
  applications: {
    approve: {
      id: 'approve',
      label: 'Approve Applications',
      icon: CheckCircle,
      variant: 'default' as const,
      requiresConfirmation: true,
    },
    reject: {
      id: 'reject',
      label: 'Reject Applications',
      icon: XCircle,
      variant: 'destructive' as const,
      requiresConfirmation: true,
    },
    sendEmail: {
      id: 'send-email',
      label: 'Send Email',
      icon: Mail,
      variant: 'default' as const,
    },
    archive: {
      id: 'archive',
      label: 'Archive',
      icon: Archive,
      variant: 'secondary' as const,
    },
    delete: {
      id: 'delete',
      label: 'Delete Selected',
      icon: Trash2,
      variant: 'destructive' as const,
      requiresConfirmation: true,
    },
  },
};