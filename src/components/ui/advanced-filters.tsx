'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Filter, 
  X, 
  Calendar as CalendarIcon, 
  Search,
  SlidersHorizontal,
  RotateCcw
} from 'lucide-react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';

export interface FilterOption {
  key: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'dateRange' | 'number';
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export interface FilterValue {
  [key: string]: any;
}

interface AdvancedFiltersProps {
  filters: FilterOption[];
  values: FilterValue;
  onChange: (values: FilterValue) => void;
  onReset?: () => void;
  className?: string;
}

export function AdvancedFilters({
  filters,
  values,
  onChange,
  onReset,
  className
}: AdvancedFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleValueChange = (key: string, value: any) => {
    onChange({ ...values, [key]: value });
  };

  const handleReset = () => {
    const resetValues: FilterValue = {};
    filters.forEach(filter => {
      resetValues[filter.key] = filter.type === 'dateRange' ? undefined : '';
    });
    onChange(resetValues);
    onReset?.();
  };

  const getActiveFilterCount = () => {
    return Object.values(values).filter(value => {
      if (value === null || value === undefined || value === '') return false;
      if (typeof value === 'object' && 'from' in value) {
        return value.from || value.to;
      }
      return true;
    }).length;
  };

  const renderFilterInput = (filter: FilterOption) => {
    const value = values[filter.key];

    switch (filter.type) {
      case 'text':
        return (
          <Input
            placeholder={filter.placeholder}
            value={value || ''}
            onChange={(e) => handleValueChange(filter.key, e.target.value)}
          />
        );

      case 'number':
        return (
          <Input
            type="number"
            placeholder={filter.placeholder}
            value={value || ''}
            onChange={(e) => handleValueChange(filter.key, e.target.value)}
          />
        );

      case 'select':
        return (
          <Select
            value={value || ''}
            onValueChange={(newValue) => handleValueChange(filter.key, newValue)}
          >
            <SelectTrigger>
              <SelectValue placeholder={filter.placeholder || 'Select...'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              {filter.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'date':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "justify-start text-left font-normal",
                  !value && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value ? format(new Date(value), "PPP") : filter.placeholder || "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={value ? new Date(value) : undefined}
                onSelect={(date) => handleValueChange(filter.key, date?.toISOString().split('T')[0])}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        );

      case 'dateRange':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "justify-start text-left font-normal",
                  !value?.from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value?.from ? (
                  value.to ? (
                    `${format(new Date(value.from), "LLL dd, y")} - ${format(new Date(value.to), "LLL dd, y")}`
                  ) : (
                    format(new Date(value.from), "LLL dd, y")
                  )
                ) : (
                  filter.placeholder || "Pick a date range"
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={value}
                onSelect={(range) => handleValueChange(filter.key, range)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        );

      default:
        return null;
    }
  };

  const activeCount = getActiveFilterCount();

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Advanced Filters
              {activeCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96 p-4" align="start">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Filter Options</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 px-2"
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Reset
                </Button>
              </div>
              <Separator />
              
              <div className="space-y-4">
                {filters.map((filter) => (
                  <div key={filter.key} className="space-y-2">
                    <Label htmlFor={filter.key}>{filter.label}</Label>
                    {renderFilterInput(filter)}
                  </div>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Clear All
          </Button>
        )}
      </div>

      {/* Active Filters Display */}
      {activeCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(values).map(([key, value]) => {
            if (!value || (typeof value === 'string' && !value.trim())) return null;
            
            const filter = filters.find(f => f.key === key);
            if (!filter) return null;

            let displayValue = value;
            if (filter.type === 'dateRange' && value.from) {
              displayValue = value.to 
                ? `${format(new Date(value.from), "MMM dd")} - ${format(new Date(value.to), "MMM dd")}`
                : format(new Date(value.from), "MMM dd");
            } else if (filter.type === 'date') {
              displayValue = format(new Date(value), "MMM dd, yyyy");
            } else if (filter.type === 'select' && filter.options) {
              const option = filter.options.find(opt => opt.value === value);
              displayValue = option?.label || value;
            }

            return (
              <Badge key={key} variant="secondary" className="gap-1">
                <span className="text-xs font-medium">{filter.label}:</span>
                <span className="text-xs">{displayValue}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  onClick={() => handleValueChange(key, filter.type === 'dateRange' ? undefined : '')}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Predefined filter configurations for common use cases
export const commonFilters = {
  students: [
    {
      key: 'search',
      label: 'Search',
      type: 'text' as const,
      placeholder: 'Search by name or email...'
    },
    {
      key: 'course',
      label: 'Course',
      type: 'select' as const,
      placeholder: 'All courses'
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
        { value: 'graduated', label: 'Graduated' }
      ]
    },
    {
      key: 'enrollmentDate',
      label: 'Enrollment Date',
      type: 'dateRange' as const,
      placeholder: 'Select date range'
    }
  ],
  
  applications: [
    {
      key: 'search',
      label: 'Search',
      type: 'text' as const,
      placeholder: 'Search by name, email, or phone...'
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { value: 'Pending', label: 'Pending' },
        { value: 'Reviewed', label: 'Reviewed' },
        { value: 'Accepted', label: 'Accepted' },
        { value: 'Rejected', label: 'Rejected' }
      ]
    },
    {
      key: 'course',
      label: 'Desired Course',
      type: 'select' as const,
      placeholder: 'All courses'
    },
    {
      key: 'applicationDate',
      label: 'Application Date',
      type: 'dateRange' as const,
      placeholder: 'Select date range'
    }
  ],

  fees: [
    {
      key: 'search',
      label: 'Search',
      type: 'text' as const,
      placeholder: 'Search by student or course...'
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { value: 'Pending', label: 'Pending' },
        { value: 'Paid', label: 'Paid' },
        { value: 'Partially Paid', label: 'Partially Paid' },
        { value: 'Overdue', label: 'Overdue' }
      ]
    },
    {
      key: 'course',
      label: 'Course',
      type: 'select' as const,
      placeholder: 'All courses'
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      type: 'dateRange' as const,
      placeholder: 'Select date range'
    },
    {
      key: 'amountMin',
      label: 'Min Amount',
      type: 'number' as const,
      placeholder: '0'
    },
    {
      key: 'amountMax',
      label: 'Max Amount',
      type: 'number' as const,
      placeholder: '100000'
    }
  ]
};