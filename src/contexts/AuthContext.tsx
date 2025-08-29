
'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { User as SupabaseUser, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase-client'
import { AuthErrorHandler } from '@/lib/auth-error-handler'
import type { User } from '@/types'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  logout: () => Promise<void>
  getIdToken: () => Promise<string>
  updateUserDisplayName: (displayName: string) => Promise<void>
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)


  const createDefaultProfile = useCallback((supabaseUser: SupabaseUser): User => {
    // Creating default profile for user
    // Note: This should only be used as a fallback when database profile is not available
    // The actual role should come from the profiles table in the database

    return {
      uid: supabaseUser.id,
      email: supabaseUser.email || null,
      name: supabaseUser.user_metadata?.full_name || supabaseUser.email?.split('@')[0] || 'User',
      phone: null,
      role: 'student' // Default role for new users - will be updated from database profile
    }
  }, [])

  const fetchUserProfile = useCallback(async (supabaseUser: SupabaseUser): Promise<User | null> => {
    try {
      // Fetching profile for user
      
      // Use array query instead of .single() to avoid "multiple rows" errors
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', supabaseUser.id)

      if (error) {
        console.error('Error fetching user profile:', {
          code: error.code || 'unknown',
          message: error.message || 'unknown error',
          details: error.details || null,
          hint: error.hint || null,
          userId: supabaseUser.id,
          userEmail: supabaseUser.email
        })
        
        // If it's an RLS error or permission error, create a default profile
        if (error.code === '42501' || error.message?.includes('permission') || error.message?.includes('policy')) {
          // RLS policy preventing access, creating default profile
          return createDefaultProfile(supabaseUser)
        }
        
        return createDefaultProfile(supabaseUser)
      }

      if (!profiles || profiles.length === 0) {
        // No profile found for user, creating default profile
        return createDefaultProfile(supabaseUser)
      }

      const profile = profiles[0]; // Take the first profile
      // Profile fetched successfully

      return {
        uid: supabaseUser.id,
        email: supabaseUser.email || null,
        name: profile.full_name || null,
        phone: null, // Not in current schema
        role: profile.role
      }
    } catch (error) {
      console.error('Unexpected error fetching user profile:', {
        userId: supabaseUser.id,
        userEmail: supabaseUser.email,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        errorType: typeof error,
        errorName: error instanceof Error ? error.name : 'Unknown'
      })
      
      // Fallback to default profile
      return createDefaultProfile(supabaseUser)
    }
  }, [createDefaultProfile])



  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (error) {
        console.error('Error getting session:', error)
        await AuthErrorHandler.handleAuthError(error)
        setSession(null)
        setUser(null)
        setLoading(false)
        return
      }
      
      setSession(session)
      if (session?.user) {
        try {
          const userProfile = await fetchUserProfile(session.user)
          setUser(userProfile)
        } catch (profileError) {
          console.error('Error fetching profile during session init:', profileError)
          await AuthErrorHandler.handleAuthError(profileError)
          // Use default profile as fallback
          setUser(createDefaultProfile(session.user))
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    }).catch(async (error) => {
      console.error('Unexpected error getting session:', error)
      await AuthErrorHandler.handleAuthError(error)
      setSession(null)
      setUser(null)
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Auth state change
      
      // Handle token refresh errors
      if (event === 'TOKEN_REFRESHED' && !session) {
        // Token refresh failed, clearing session
        setSession(null)
        setUser(null)
        setLoading(false)
        return
      }
      
      // Handle sign out or session errors
      if (event === 'SIGNED_OUT' || !session) {
        // User signed out or session invalid
        setSession(null)
        setUser(null)
        setLoading(false)
        return
      }
      
      setSession(session)
      if (session?.user) {
        try {
          const userProfile = await fetchUserProfile(session.user)
          setUser(userProfile)
        } catch (error) {
          console.error('Error fetching user profile after auth change:', error)
          // Don't clear the session, just use a default profile
          setUser(createDefaultProfile(session.user))
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [fetchUserProfile])

  const signIn = async (email: string, password: string) => {
    // Starting signIn process
    setLoading(true)
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (error) {
        console.error('SignIn error:', error)
        setLoading(false)
        throw error
      }
      
      // SignIn successful
      
      // Don't set loading to false here - let the auth state change handler do it
      // The auth state change will be triggered automatically
      
    } catch (error) {
      setLoading(false)
      throw error
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const logout = async () => {
    try {
      // Starting logout process

      // Clear local state immediately
      setUser(null)
      setSession(null)
      setLoading(false)

      // Clear all Supabase-related localStorage items
      if (typeof window !== 'undefined') {
        // Clear specific Supabase items
        localStorage.removeItem('supabase.auth.token')
        sessionStorage.removeItem('supabase.auth.token')

        // Clear all items that start with 'sb-' (Supabase convention)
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

        // Clear any other auth-related items
        localStorage.removeItem('supabase-auth-token')
        sessionStorage.removeItem('supabase-auth-token')
      }

      // Sign out from Supabase
      await signOut()
      // Supabase signOut successful

      // Force redirect to login page with cache-busting
      window.location.href = '/login?logout=true&t=' + Date.now()
    } catch (error) {
      console.error('Error during logout:', error)

      // Even if signOut fails, clear local state and redirect
      setUser(null)
      setSession(null)
      setLoading(false)

      // Clear storage even on error
      if (typeof window !== 'undefined') {
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase')) {
            localStorage.removeItem(key)
          }
        })
        Object.keys(sessionStorage).forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase')) {
            sessionStorage.removeItem(key)
          }
        })
      }

      // Force redirect to login page with cache-busting
      window.location.href = '/login?logout=true&t=' + Date.now()
    }
  }

  const updateUserDisplayName = async (displayName: string) => {
    if (!session?.user) throw new Error('No authenticated user')
    
    const { error } = await supabase.auth.updateUser({
      data: { display_name: displayName }
    })
    
    if (error) throw error
    
    // Also update the profiles table
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: displayName })
      .eq('id', session.user.id)
    
    if (profileError) throw profileError
  }

  const getIdToken = async (): Promise<string> => {
    if (!session) {
      throw new Error('No authenticated session')
    }
    
    // In Supabase, we use the access_token as the ID token
    return session.access_token
  }

  const changeUserPassword = async (currentPassword: string, newPassword: string) => {
    if (!session?.user) throw new Error('No authenticated user')
    
    // For Supabase, we don't need to verify the current password
    // The user must be authenticated to change their password
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    })
    
    if (error) throw error
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, isLoading: loading, signIn, signOut, logout, getIdToken, updateUserDisplayName, changeUserPassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
