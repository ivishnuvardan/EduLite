/**
 * Database Transaction Utilities for EduLite
 * 
 * This module provides utilities for handling database transactions
 * and ensuring data consistency across multiple operations.
 */

import { createClient } from './supabase-server'
import { handleServerActionError, DatabaseError } from './errors'

/**
 * Executes multiple database operations in a transactional manner
 * Note: Supabase doesn't support traditional transactions, so we implement
 * a rollback pattern for critical operations
 */
export class DatabaseTransaction {
  private supabase: any
  private rollbackOperations: Array<() => Promise<void>> = []
  private completed = false

  constructor(supabase: any) {
    this.supabase = supabase
  }

  /**
   * Adds a rollback operation to be executed if the transaction fails
   */
  addRollback(operation: () => Promise<void>): void {
    this.rollbackOperations.push(operation)
  }

  /**
   * Executes all rollback operations in reverse order
   */
  async rollback(): Promise<void> {
    if (this.completed) return

    console.warn('Rolling back database transaction...')
    
    // Execute rollback operations in reverse order
    for (let i = this.rollbackOperations.length - 1; i >= 0; i--) {
      try {
        await this.rollbackOperations[i]()
      } catch (error) {
        console.error('Error during rollback operation:', error)
        // Continue with other rollback operations even if one fails
      }
    }
    
    this.completed = true
  }

  /**
   * Marks the transaction as completed (no rollback needed)
   */
  complete(): void {
    this.completed = true
  }

  /**
   * Creates a user account with automatic rollback on failure
   */
  async createUserAccount(userData: {
    email: string
    password: string
    metadata?: Record<string, any>
  }): Promise<{ id: string; email: string }> {
    const { data: authUser, error: authError } = await this.supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: userData.metadata || {}
    })

    if (authError || !authUser.user) {
      throw new DatabaseError(`Failed to create user account: ${authError?.message}`)
    }

    // Add rollback operation to delete the user if subsequent operations fail
    this.addRollback(async () => {
      try {
        await this.supabase.auth.admin.deleteUser(authUser.user.id)
        console.log(`Rolled back user creation for: ${userData.email}`)
      } catch (error) {
        console.error(`Failed to rollback user creation for ${userData.email}:`, error)
      }
    })

    return {
      id: authUser.user.id,
      email: authUser.user.email || userData.email
    }
  }

  /**
   * Creates a user profile with automatic rollback on failure
   */
  async createUserProfile(profileData: {
    id: string
    email: string
    full_name: string
    role: string
  }): Promise<any> {
    const { data: profile, error: profileError } = await this.supabase
      .from('profiles')
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      throw new DatabaseError(`Failed to create profile: ${profileError.message}`)
    }

    // Add rollback operation to delete the profile if subsequent operations fail
    this.addRollback(async () => {
      try {
        await this.supabase
          .from('profiles')
          .delete()
          .eq('id', profileData.id)
        console.log(`Rolled back profile creation for: ${profileData.email}`)
      } catch (error) {
        console.error(`Failed to rollback profile creation for ${profileData.email}:`, error)
      }
    })

    return profile
  }

  /**
   * Creates a student fee record with automatic rollback on failure
   */
  async createStudentFee(feeData: {
    student_id: string
    course_id: string
    fee_description: string
    amount_due: number
    due_date: string
  }): Promise<any> {
    const { data: fee, error: feeError } = await this.supabase
      .from('student_fees')
      .insert(feeData)
      .select()
      .single()

    if (feeError) {
      throw new DatabaseError(`Failed to create student fee: ${feeError.message}`)
    }

    // Add rollback operation to delete the fee if subsequent operations fail
    this.addRollback(async () => {
      try {
        await this.supabase
          .from('student_fees')
          .delete()
          .eq('id', fee.id)
        console.log(`Rolled back fee creation for student: ${feeData.student_id}`)
      } catch (error) {
        console.error(`Failed to rollback fee creation:`, error)
      }
    })

    return fee
  }
}

/**
 * Executes a function within a database transaction context
 */
export async function withTransaction<T>(
  operation: (transaction: DatabaseTransaction) => Promise<T>
): Promise<T> {
  const supabase = createClient()
  const transaction = new DatabaseTransaction(supabase)

  try {
    const result = await operation(transaction)
    transaction.complete()
    return result
  } catch (error) {
    await transaction.rollback()
    handleServerActionError(error, 'withTransaction')
  }
}

/**
 * Utility for batch operations with error handling
 */
export async function executeBatch<T>(
  operations: Array<() => Promise<T>>,
  options: {
    continueOnError?: boolean
    maxConcurrency?: number
  } = {}
): Promise<Array<T | Error>> {
  const { continueOnError = false, maxConcurrency = 5 } = options
  const results: Array<T | Error> = []

  // Execute operations in batches to avoid overwhelming the database
  for (let i = 0; i < operations.length; i += maxConcurrency) {
    const batch = operations.slice(i, i + maxConcurrency)
    
    const batchPromises = batch.map(async (operation, index) => {
      try {
        return await operation()
      } catch (error) {
        if (continueOnError) {
          console.error(`Batch operation ${i + index} failed:`, error)
          return error instanceof Error ? error : new Error(String(error))
        } else {
          throw error
        }
      }
    })

    const batchResults = await Promise.all(batchPromises)
    results.push(...batchResults)

    // If any operation failed and we're not continuing on error, stop here
    if (!continueOnError && batchResults.some(result => result instanceof Error)) {
      break
    }
  }

  return results
}

/**
 * Retry mechanism for database operations
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: {
    maxRetries?: number
    delayMs?: number
    backoffMultiplier?: number
  } = {}
): Promise<T> {
  const { maxRetries = 3, delayMs = 1000, backoffMultiplier = 2 } = options
  let lastError: Error = new Error('Unknown error')

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      if (attempt === maxRetries) {
        break
      }

      // Wait before retrying with exponential backoff
      const delay = delayMs * Math.pow(backoffMultiplier, attempt - 1)
      console.warn(`Operation failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw new DatabaseError(
    `Operation failed after ${maxRetries} attempts: ${lastError.message}`,
    { originalError: lastError }
  )
}