/**
 * Environment Variables Validation for EduLite
 * 
 * Simplified and secure environment variable validation
 */

import { z } from 'zod'

// Server-side environment variables schema
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Supabase Configuration
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Supabase URL is required'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase Anon Key is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'Supabase Service Role Key is required'),
  
  // Google AI/Genkit
  GOOGLE_API_KEY: z.string().min(1, 'Google API Key is required for AI features'),
  
  // Email Service
  RESEND_API_KEY: z.string().min(1, 'Resend API Key is required for email functionality'),
  RESEND_FROM_EMAIL: z.string().email('Resend From Email must be valid'),
  
  // Admin Configuration
  ADMIN_EMAIL: z.string().email('Admin Email must be valid'),
  
  // Application URLs
  NEXT_PUBLIC_BASE_URL: z.string().url().optional().default('http://localhost:3000'),
  
  // Genkit Environment
  GENKIT_ENV: z.string().optional().default('dev'),
})

// Client-side environment variables schema
const clientEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  NEXT_PUBLIC_BASE_URL: z.string().url().optional().default('http://localhost:3000'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Supabase URL is required'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase Anon Key is required'),
})

// Type definitions
export type ServerEnv = z.infer<typeof serverEnvSchema>
export type ClientEnv = z.infer<typeof clientEnvSchema>

// Check if we're running on the server side
const isServer = typeof window === 'undefined'

/**
 * Validates environment variables based on context (server/client)
 */
function validateEnv(): ServerEnv | ClientEnv {
  const schema = isServer ? serverEnvSchema : clientEnvSchema
  
  try {
    // For client-side, we need to access the environment variables differently
    const envVars = isServer ? process.env : {
      NODE_ENV: process.env.NODE_ENV,
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
    
    return schema.parse(envVars)
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.errors.map(err => `${err.path.join('.')}: ${err.message}`)
      
      console.error('❌ Environment validation failed:')
      console.error('Missing or invalid environment variables:')
      missingVars.forEach(msg => console.error(`  - ${msg}`))
      
      if (isServer) {
        console.error('\n📋 Required server environment variables:')
        console.error('  - NEXT_PUBLIC_SUPABASE_URL')
        console.error('  - NEXT_PUBLIC_SUPABASE_ANON_KEY')
        console.error('  - SUPABASE_SERVICE_ROLE_KEY')
        console.error('  - GOOGLE_API_KEY')
        console.error('  - RESEND_API_KEY')
        console.error('  - RESEND_FROM_EMAIL')
        console.error('  - ADMIN_EMAIL')
        console.error('\n📖 Check your .env.local file for missing variables')
      } else {
        console.error('\n📋 Required client environment variables:')
        console.error('  - NEXT_PUBLIC_SUPABASE_URL')
        console.error('  - NEXT_PUBLIC_SUPABASE_ANON_KEY')
        console.error('\n📖 Make sure these are set in your .env.local file and restart your dev server')
      }
      
      throw new Error(`Environment validation failed${isServer ? '' : ' (client-side)'}. Check console for details.`)
    }
    throw error
  }
}

// Validated environment variables with fallback for development
let env: ServerEnv | ClientEnv
try {
  env = validateEnv()
} catch (error) {
  // In development, provide fallback values to prevent app from crashing
  if (process.env.NODE_ENV === 'development') {
    console.warn('⚠️ Using fallback environment values for development')
    env = isServer ? {
      NODE_ENV: 'development',
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
      GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || '',
      RESEND_API_KEY: process.env.RESEND_API_KEY || '',
      RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL || 'noreply@edulite.co',
      ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@edulite.co',
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
      GENKIT_ENV: process.env.GENKIT_ENV || 'dev',
    } as ServerEnv : {
      NODE_ENV: 'development',
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    } as ClientEnv
  } else {
    throw error
  }
}

export { env }

/**
 * Helper function to check if all required variables are set
 */
export function checkEnvironmentHealth(): { isHealthy: boolean; issues: string[] } {
  const issues: string[] = []
  const schema = isServer ? serverEnvSchema : clientEnvSchema
  
  try {
    schema.parse(process.env)
    return { isHealthy: true, issues: [] }
  } catch (error) {
    if (error instanceof z.ZodError) {
      error.errors.forEach(err => {
        issues.push(`${err.path.join('.')}: ${err.message}`)
      })
    }
    return { isHealthy: false, issues }
  }
}

/**
 * Development helper to log environment status (server-side only)
 */
export function logEnvironmentStatus(): void {
  if (isServer && process.env.NODE_ENV === 'development') {
    const health = checkEnvironmentHealth()
    
    if (health.isHealthy) {
      console.log('✅ Environment variables validated successfully')
    } else {
      console.warn('⚠️ Environment validation issues:')
      health.issues.forEach(issue => console.warn(`  - ${issue}`))
    }
  }
}

/**
 * Type-safe environment variable access
 */
export function getEnvVar(key: keyof ServerEnv): string | undefined {
  if (!isServer) {
    throw new Error('Server environment variables cannot be accessed on client side')
  }
  
  return (env as ServerEnv)[key]
}

/**
 * Check if we're in production environment
 */
export const isProduction = env.NODE_ENV === 'production'

/**
 * Check if we're in development environment
 */
export const isDevelopment = env.NODE_ENV === 'development'

/**
 * Check if we're in test environment
 */
export const isTest = env.NODE_ENV === 'test'