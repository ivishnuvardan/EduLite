/**
 * Auth Error Handler
 * Handles authentication errors gracefully, especially refresh token issues
 */

import { supabase } from './supabase-client'

export class AuthErrorHandler {
  private static hasRedirected = false

  /**
   * Handle authentication errors, especially refresh token issues
   */
  static async handleAuthError(error: any): Promise<void> {
    console.error('Auth error:', error)

    // Check if it's a refresh token error
    if (this.isRefreshTokenError(error)) {
      await this.clearInvalidSession()
      return
    }

    // Check if it's a permission denied error
    if (this.isPermissionError(error)) {
      console.warn('Permission denied - user may need profile creation')
      return
    }
  }

  /**
   * Check if the error is related to invalid refresh token
   */
  private static isRefreshTokenError(error: any): boolean {
    if (!error) return false
    
    const errorMessage = error.message || error.error_description || ''
    const errorCode = error.code || error.error || ''
    
    return (
      errorMessage.includes('Invalid Refresh Token') ||
      errorMessage.includes('Refresh Token Not Found') ||
      errorMessage.includes('refresh_token_not_found') ||
      errorCode === 'invalid_grant' ||
      errorCode === 'refresh_token_not_found'
    )
  }

  /**
   * Check if the error is a permission/RLS error
   */
  private static isPermissionError(error: any): boolean {
    if (!error) return false
    
    const errorMessage = error.message || ''
    const errorCode = error.code || ''
    
    return (
      errorMessage.includes('permission denied') ||
      errorMessage.includes('policy') ||
      errorCode === '42501'
    )
  }

  /**
   * Clear invalid session and redirect to login
   */
  private static async clearInvalidSession(): Promise<void> {
    if (this.hasRedirected) return
    this.hasRedirected = true

    try {
      console.log('Clearing invalid session...')
      
      // Sign out from Supabase (this will clear the session)
      await supabase.auth.signOut()
      
      // Clear any remaining session data
      if (typeof window !== 'undefined') {
        localStorage.removeItem('supabase.auth.token')
        sessionStorage.removeItem('supabase.auth.token')
        
        // Clear all supabase-related items
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('sb-')) {
            localStorage.removeItem(key)
          }
        })
        
        Object.keys(sessionStorage).forEach(key => {
          if (key.startsWith('sb-')) {
            sessionStorage.removeItem(key)
          }
        })
      }
      
    } catch (clearError) {
      console.error('Error clearing session:', clearError)
    }

    // Redirect to login if not already there
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
      window.location.href = '/login'
    }
  }

  /**
   * Reset the redirect flag (for testing)
   */
  static resetRedirectFlag(): void {
    this.hasRedirected = false
  }
}