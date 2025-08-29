/**
 * Advanced search component with filters and suggestions
 * Provides enhanced search functionality with multiple criteria
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown,
  Calendar,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDebouncedSearch } from '@/hooks/useDebounce';

interface SearchFilter {
  id: string;
  label: string;
  type: 'select' | 'multiselect' | 'date' | 'daterange' | 'text' | 'boolean';
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  value?: any;
}

interface AdvancedSearchProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  filters?: SearchFilter[];
  onFiltersChange?: (filters: Record<string, any>) => void;
  suggestions?: string[];
  onSuggestionClick?: (suggestion: string) => void;
  placeholder?: string;
  className?: string;
  isLoading?: boolean;
  showFilterCount?: boolean;
}

export function AdvancedSearch({
  searchTerm,
  onSearchChange,
  filters = [],
  onFiltersChange,
  suggestions = [],
  onSuggestionClick,
  placeholder = "Search...",
  className,
  isLoading = false,
  showFilterCount = true,
}: AdvancedSearchProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterValues, setFilterValues] = useState<Record<string, any>>({});
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const { debouncedSearchTerm, isSearching } = useDebouncedSearch(searchTerm, 300);

  // Filter suggestions based on search term
  const filteredSuggestions = useMemo(() => {
    if (!searchTerm.trim() || suggestions.length === 0) return [];
    
    const searchLower = searchTerm.toLowerCase();
    return suggestions
      .filter(suggestion => 
        suggestion.toLowerCase().includes(searchLower) &&
        suggestion.toLowerCase() !== searchLower
      )
      .slice(0, 5);
  }, [searchTerm, suggestions]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    return Object.values(filterValues).filter(value => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== undefined && value !== null && value !== '';
    }).length;
  }, [filterValues]);

  const handleFilterChange = useCallback((filterId: string, value: any) => {
    const newFilterValues = { ...filterValues, [filterId]: value };
    setFilterValues(newFilterValues);
    onFiltersChange?.(newFilterValues);
  }, [filterValues, onFiltersChange]);

  const clearFilter = useCallback((filterId: string) => {
    const newFilterValues = { ...filterValues };
    delete newFilterValues[filterId];
    setFilterValues(newFilterValues);
    onFiltersChange?.(newFilterValues);
  }, [filterValues, onFiltersChange]);

  const clearAllFilters = useCallback(() => {
    setFilterValues({});
    onFiltersChange?.({});
  }, [onFiltersChange]);

  const handleSuggestionSelect = useCallback((suggestion: string) => {
    onSearchChange(suggestion);
    onSuggestionClick?.(suggestion);
    setShowSuggestions(false);
  }, [onSearchChange, onSuggestionClick]);

  const renderFilterInput = useCallback((filter: SearchFilter) => {
    const value = filterValues[filter.id];

    switch (filter.type) {
      case 'select':
        return (
          <Select
            value={value || ''}
            onValueChange={(newValue) => handleFilterChange(filter.id, newValue)}
          >
            <SelectTrigger>
              <SelectValue placeholder={filter.placeholder || `Select ${filter.label}`} />
            </SelectTrigger>
            <SelectContent>
              {filter.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'multiselect':
        return (
          <div className="space-y-2">
            {filter.options?.map((option) => (
              <div key={option.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`${filter.id}-${option.value}`}
                  checked={value?.includes(option.value) || false}
                  onCheckedChange={(checked) => {
                    const currentValues = value || [];
                    const newValues = checked
                      ? [...currentValues, option.value]
                      : currentValues.filter((v: string) => v !== option.value);
                    handleFilterChange(filter.id, newValues);
                  }}
                />
                <Label htmlFor={`${filter.id}-${option.value}`} className="text-sm">
                  {option.label}
                </Label>
              </div>
            ))}
          </div>
        );

      case 'text':
        return (
          <Input
            value={value || ''}
            onChange={(e) => handleFilterChange(filter.id, e.target.value)}
            placeholder={filter.placeholder}
          />
        );

      case 'boolean':
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              id={filter.id}
              checked={value || false}
              onCheckedChange={(checked) => handleFilterChange(filter.id, checked)}
            />
            <Label htmlFor={filter.id} className="text-sm">
              {filter.label}
            </Label>
          </div>
        );

      default:
        return null;
    }
  }, [filterValues, handleFilterChange]);

  return (
    <div className={cn("space-y-2", className)}>
      {/* Search Input */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            placeholder={placeholder}
            className="pl-9 pr-20"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {(isSearching || isLoading) && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            {filters.length > 0 && (
              <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 px-2">
                    <Filter className="h-4 w-4" />
                    {showFilterCount && activeFilterCount > 0 && (
                      <Badge variant="secondary" className="ml-1 h-5 px-1 text-xs">
                        {activeFilterCount}
                      </Badge>
                    )}
                    <ChevronDown className="ml-1 h-3 w-3" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80" align="end">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Filters</h4>
                      {activeFilterCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearAllFilters}
                          className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                        >
                          Clear all
                        </Button>
                      )}
                    </div>
                    
                    {filters.map((filter) => (
                      <div key={filter.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">{filter.label}</Label>
                          {filterValues[filter.id] && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => clearFilter(filter.id)}
                              className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        {renderFilterInput(filter)}
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>

        {/* Search Suggestions */}
        {showSuggestions && filteredSuggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border rounded-md shadow-md">
            <div className="p-2">
              <div className="text-xs text-muted-foreground mb-2">Suggestions</div>
              {filteredSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionSelect(suggestion)}
                  className="w-full text-left px-2 py-1 text-sm hover:bg-accent hover:text-accent-foreground rounded"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(filterValues).map(([filterId, value]) => {
            if (!value || (Array.isArray(value) && value.length === 0)) return null;
            
            const filter = filters.find(f => f.id === filterId);
            if (!filter) return null;

            const displayValue = Array.isArray(value) 
              ? `${value.length} selected`
              : String(value);

            return (
              <Badge key={filterId} variant="secondary" className="gap-1">
                <span className="text-xs">{filter.label}: {displayValue}</span>
                <button
                  onClick={() => clearFilter(filterId)}
                  className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Hook for managing advanced search state
 */
export function useAdvancedSearch(initialFilters: Record<string, any> = {}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  
  const { debouncedSearchTerm } = useDebouncedSearch(searchTerm, 300);

  const clearSearch = useCallback(() => {
    setSearchTerm('');
    setFilters({});
  }, []);

  const hasActiveFilters = useMemo(() => {
    return Object.values(filters).some(value => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== undefined && value !== null && value !== '';
    });
  }, [filters]);

  return {
    searchTerm,
    setSearchTerm,
    debouncedSearchTerm,
    filters,
    setFilters,
    clearSearch,
    hasActiveFilters,
  };
}