'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, RefreshCw, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase-client'
import Link from 'next/link'

export default function ClearSessionPage() {
  const [isClearing, setIsClearing] = useState(false)
  const [isCleared, setIsCleared] = useState(false)
  const [error, setError] = useState('')

  const clearSession = async () => {
    setIsClearing(true)
    setError('')

    try {
      // Sign out from Supabase
      await supabase.auth.signOut()

      // Clear all local storage items related to Supabase and auth
      if (typeof window !== 'undefined') {
        // Clear specific Supabase items
        localStorage.removeItem('supabase.auth.token')
        sessionStorage.removeItem('supabase.auth.token')

        // Clear all items that start with 'sb-' (Supabase convention)
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase') || key.includes('auth')) {
            localStorage.removeItem(key)
          }
        })

        Object.keys(sessionStorage).forEach(key => {
          if (key.startsWith('sb-') || key.includes('supabase') || key.includes('auth')) {
            sessionStorage.removeItem(key)
          }
        })

        // Clear any NextAuth or other auth-related items
        localStorage.removeItem('next-auth.session-token')
        localStorage.removeItem('next-auth.callback-url')
        sessionStorage.removeItem('next-auth.session-token')
        sessionStorage.removeItem('next-auth.callback-url')
      }

      setIsCleared(true)
    } catch (err) {
      console.error('Error clearing session:', err)
      setError('Failed to clear session. Please try refreshing the page.')
    } finally {
      setIsClearing(false)
    }
  }

  // Auto-clear on page load if there's a refresh token error
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get('auto') === 'true') {
      clearSession()
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="font-headline text-2xl">Clear Session</CardTitle>
          <CardDescription>
            Clear your authentication session to fix login issues
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isCleared ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <CheckCircle className="h-12 w-12 text-green-500" />
              </div>
              <div>
                <h3 className="font-semibold text-green-700">Session Cleared Successfully</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Your authentication session has been cleared. You can now try logging in again.
                </p>
              </div>
              <Link href="/login">
                <Button className="w-full">
                  Go to Login
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <p>If you're experiencing login issues or seeing "Invalid Refresh Token" errors, clearing your session can help.</p>
                <p className="mt-2">This will:</p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>Sign you out of the current session</li>
                  <li>Clear all stored authentication data</li>
                  <li>Allow you to start fresh with a new login</li>
                </ul>
              </div>

              <Button 
                onClick={clearSession} 
                disabled={isClearing}
                className="w-full"
              >
                {isClearing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Clearing Session...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Clear Session
                  </>
                )}
              </Button>

              <div className="text-center">
                <Link href="/login" className="text-sm text-muted-foreground hover:underline">
                  Back to Login
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}