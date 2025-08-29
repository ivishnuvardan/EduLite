import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Server-side Supabase client (deprecated - use createClient from supabase-server.ts)
export const createServerSupabaseClient = () => {
  throw new Error('createServerSupabaseClient is deprecated. Use createClient from @/lib/supabase-server instead')
}

// Service role client (bypasses RLS) - for server-side operations
export const createServiceSupabaseClient = () => {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Client-side Supabase client for basic operations
export const createClientSupabaseClient = () => {
  return createClient(supabaseUrl, supabaseAnonKey)
}
