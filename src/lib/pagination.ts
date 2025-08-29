/**
 * Pagination Utilities for EduLite
 * 
 * This module provides consistent pagination support across the application.
 */

import { z } from 'zod'

// Pagination parameters schema
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(50),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
})

export type PaginationParams = z.infer<typeof paginationSchema>

// Pagination result type
export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
  meta?: {
    sortBy?: string
    sortOrder: 'asc' | 'desc'
    search?: string
  }
}

/**
 * Creates pagination metadata
 */
export function createPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginatedResult<any>['pagination'] {
  const totalPages = Math.ceil(total / limit)
  
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

/**
 * Validates and normalizes pagination parameters
 */
export function validatePaginationParams(params: Partial<PaginationParams>): PaginationParams {
  return paginationSchema.parse(params)
}

/**
 * Calculates offset for database queries
 */
export function calculateOffset(page: number, limit: number): number {
  return (page - 1) * limit
}

/**
 * Creates a paginated result object
 */
export function createPaginatedResult<T>(
  data: T[],
  params: PaginationParams,
  total: number
): PaginatedResult<T> {
  return {
    data,
    pagination: createPaginationMeta(params.page, params.limit, total),
    meta: {
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      search: params.search,
    },
  }
}

/**
 * Supabase query builder helper for pagination
 */
export function applyPagination<_T = any>(
  query: any, // Supabase query builder
  params: PaginationParams
) {
  const offset = calculateOffset(params.page, params.limit)
  
  // Apply pagination
  query = query.range(offset, offset + params.limit - 1)
  
  // Apply sorting if specified
  if (params.sortBy) {
    query = query.order(params.sortBy, { ascending: params.sortOrder === 'asc' })
  }
  
  return query
}

/**
 * Search helper for text fields
 */
export function applyTextSearch(
  query: any, // Supabase query builder
  searchTerm: string,
  searchFields: string[]
): any {
  if (!searchTerm || searchFields.length === 0) {
    return query
  }

  // Create OR conditions for multiple fields
  const searchConditions = searchFields.map(field => 
    `${field}.ilike.%${searchTerm}%`
  ).join(',')
  
  return query.or(searchConditions)
}

/**
 * Default pagination parameters
 */
export const DEFAULT_PAGINATION: PaginationParams = {
  page: 1,
  limit: 50,
  sortOrder: 'desc',
}

/**
 * Common sort options for different entities
 */
export const SORT_OPTIONS = {
  students: ['full_name', 'email', 'created_at'],
  leads: ['name', 'email', 'inquiry_date', 'status'],
  courses: ['name', 'code', 'created_at'],
  applications: ['full_name', 'email', 'application_date', 'status'],
  fees: ['student_name', 'amount_due', 'due_date', 'status'],
} as const

/**
 * Validates sort field against allowed options
 */
export function validateSortField(
  sortBy: string | undefined,
  entityType: keyof typeof SORT_OPTIONS
): string | undefined {
  if (!sortBy) return undefined
  
  const allowedFields = SORT_OPTIONS[entityType] as readonly string[]
  return allowedFields.includes(sortBy) ? sortBy : undefined
}

/**
 * URL parameter helpers for client-side pagination
 */
export function paginationToURLParams(params: Partial<PaginationParams>): URLSearchParams {
  const urlParams = new URLSearchParams()
  
  if (params.page && params.page > 1) {
    urlParams.set('page', params.page.toString())
  }
  
  if (params.limit && params.limit !== DEFAULT_PAGINATION.limit) {
    urlParams.set('limit', params.limit.toString())
  }
  
  if (params.sortBy) {
    urlParams.set('sortBy', params.sortBy)
  }
  
  if (params.sortOrder && params.sortOrder !== DEFAULT_PAGINATION.sortOrder) {
    urlParams.set('sortOrder', params.sortOrder)
  }
  
  if (params.search) {
    urlParams.set('search', params.search)
  }
  
  return urlParams
}

/**
 * Parse pagination parameters from URL search params
 */
export function paginationFromURLParams(searchParams: URLSearchParams): Partial<PaginationParams> {
  return {
    page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : undefined,
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined,
    sortBy: searchParams.get('sortBy') || undefined,
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || undefined,
    search: searchParams.get('search') || undefined,
  }
}