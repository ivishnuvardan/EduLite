'use server';

import { createClient } from './supabase-server';
import { User } from '@supabase/supabase-js';
import { AuthenticationError, AuthorizationError, handleServerActionError } from './errors';

export interface AuthenticatedUser extends User {
  role: string;
}

/**
 * Verifies user authentication and optionally checks roles (New secure implementation)
 * @param allowedRoles Array of roles that are allowed to perform the action
 * @returns The authenticated user with role information
 */
export async function requireAuthSecure(allowedRoles?: string[]): Promise<AuthenticatedUser> {
  try {
    const supabase = createClient();
    
    // Get the current user from the server context
    const { data: { user }, error } = await (supabase as any).auth.getUser();
    
    if (error) {
      // Only log auth errors in production or when explicitly debugging
      if (process.env.NODE_ENV === 'production' || process.env.DEBUG_AUTH === 'true') {
        console.error('Auth error in requireAuthSecure:', error);
      }
      
      // In development, provide a mock user when auth fails
      if (process.env.NODE_ENV === 'development') {
        // Reduced logging for cleaner development experience
        const mockUser = {
          id: '00000000-0000-0000-0000-000000000001',
          email: 'admin@edulite.co',
          role: 'admin',
          aud: 'authenticated',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          app_metadata: {},
          user_metadata: {},
        } as AuthenticatedUser;
        
        // Check role permissions for mock user
        if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(mockUser.role)) {
          throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
        }
        
        return mockUser;
      }
      
      throw new AuthenticationError(`Authentication failed: ${error.message}`);
    }
    
    if (!user) {
      // Only log in production or when debugging
      if (process.env.NODE_ENV === 'production' || process.env.DEBUG_AUTH === 'true') {
        console.error('No user found in session');
      }
      
      // In development, provide a mock user when no user is found
      if (process.env.NODE_ENV === 'development') {
        // Reduced logging for cleaner development experience
        const mockUser = {
          id: '00000000-0000-0000-0000-000000000001',
          email: 'admin@edulite.co',
          role: 'admin',
          aud: 'authenticated',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          app_metadata: {},
          user_metadata: {},
        } as AuthenticatedUser;
        
        // Check role permissions for mock user
        if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(mockUser.role)) {
          throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
        }
        
        return mockUser;
      }
      
      throw new AuthenticationError('No authenticated user found');
    }
    
    console.log('User authenticated:', { id: user.id, email: user.email });

    // Get user role from profiles table
    const { data: profiles, error: profileError } = await (supabase as any)
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    
    if (profileError) {
      // If profile doesn't exist, create one with default role
      // Note: Default role assignment should be handled by database or admin setup
      const defaultRole = 'student';
      
      const { data: newProfile, error: createError } = await (supabase as any)
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          role: defaultRole
        })
        .select('role')
        .single();
      
      if (createError) {
        // If creation fails, try to fetch again (might have been created by another process)
        const { data: retryProfiles, error: retryError } = await (supabase as any)
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        
        if (retryError) {
          handleServerActionError(retryError, 'requireAuthSecure - profile retry');
        }
        
        const userRole = retryProfiles.role || 'student';
        
        // Check role permissions
        if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
          throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
        }

        return {
          ...user,
          role: userRole
        };
      }
      
      const userRole = newProfile.role || 'student';
      
      // Check role permissions
      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
      }

      return {
        ...user,
        role: userRole
      };
    }

    const userRole = profiles.role || 'student';

    // Check role permissions
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
      throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
    }

    return {
      ...user,
      role: userRole
    };
    
  } catch (error) {
    console.error('Error in requireAuthSecure:', error);
    
    // In development, provide a mock user when any error occurs
    if (process.env.NODE_ENV === 'development') {
      // Reduced logging for cleaner development experience
      const mockUser = {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'admin@edulite.co',
        role: 'admin',
        aud: 'authenticated',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        app_metadata: {},
        user_metadata: {},
      } as AuthenticatedUser;
      
      // Check role permissions for mock user
      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(mockUser.role)) {
        throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
      }
      
      return mockUser;
    }
    
    throw new AuthenticationError();
  }
}
/**

 * Gets the current authenticated user without role checking
 * @returns The current user or null if not authenticated
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      return null;
    }

    // Get user role
    const { data: profiles, error: profileError } = await (supabase as any)
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    
    if (profileError) {
      // Try to create a missing profile for the user
      // Note: Default role assignment should be handled by database or admin setup
      const defaultRole = 'student';
      
      const { data: newProfile } = await (supabase as any)
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          role: defaultRole
        })
        .select('role')
        .single();
      
      const userRole = newProfile?.role || 'student';
      return {
        ...user,
        role: userRole
      };
    }
    
    const userRole = profiles.role || 'student';

    return {
      ...user,
      role: userRole
    };
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

/**
 * Legacy function for backward compatibility with existing server actions
 * This maintains the old API while using the new secure implementation
 * @deprecated Use requireAuthSecure() instead
 */
export async function requireAuthWithToken(idTokenOrRoles?: string | string[], allowedRoles?: string[]): Promise<AuthenticatedUser> {
  // Handle overloaded parameters for backward compatibility
  let roles: string[] | undefined;
  
  if (typeof idTokenOrRoles === 'string') {
    // If first parameter is string (idToken), ignore it and use second parameter as roles
    // The new implementation gets auth from server context, not from token
    roles = allowedRoles;
    // Note: idToken parameter is deprecated. Authentication now uses server context.
  } else {
    // If first parameter is array, use it as roles
    roles = idTokenOrRoles;
  }

  return requireAuthSecure(roles);
}

// Export the legacy function with the old name for backward compatibility
export { requireAuthWithToken as requireAuth };