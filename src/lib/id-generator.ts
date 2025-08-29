/**
 * Utility for generating consistent IDs that work in both server and client environments
 * to prevent hydration mismatches.
 */

let counter = 0;

/**
 * Generates a unique ID that's consistent between server and client rendering
 * Uses a counter-based approach to ensure deterministic IDs
 */
export function generateId(prefix = 'id'): string {
  return `${prefix}-${++counter}`;
}

/**
 * Generates a unique ID using crypto.randomUUID if available, 
 * otherwise falls back to a timestamp-based approach
 */
export function generateUniqueId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  
  // Fallback for environments without crypto.randomUUID
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

/**
 * Resets the counter (useful for testing)
 */
export function resetIdCounter(): void {
  counter = 0;
}