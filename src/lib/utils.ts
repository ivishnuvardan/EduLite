import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Generates a 10-digit numeric ID from a Supabase UUID
 * Converts alphanumeric UUID to a numeric representation
 * @param supabaseId - The Supabase UUID
 * @returns A 10-digit numeric string representation
 */
export function generateNumericId(supabaseId: string): string {
  // Remove hyphens and take only alphanumeric characters
  const cleanId = supabaseId.replace(/-/g, '');
  
  // Create a more robust hash from the UUID
  let hash = 0;
  for (let i = 0; i < cleanId.length; i++) {
    const char = cleanId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Convert to positive number and ensure it's exactly 10 digits
  const positiveHash = Math.abs(hash);
  const numericId = (positiveHash % 9000000000 + 1000000000).toString();

  return numericId;
}

/**
 * Generates a student ID from user ID
 * @param userId - The user ID
 * @returns A purely numerical student ID
 */
export function generateStudentId(userId: string): string {
  return generateNumericId(userId);
}
