
/**
 * Security Middleware for EduLite
 *
 * Provides comprehensive security checks for all requests
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Security headers configuration
const SECURITY_HEADERS = {
  // Prevent XSS attacks
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  
  // HTTPS enforcement
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  
  // Content Security Policy (Development-friendly - allows unsafe-inline and unsafe-eval)
  'Content-Security-Policy': process.env.NODE_ENV === 'development' 
    ? [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: https: blob:",
        "connect-src 'self' https://api.edulite.co https://*.supabase.co https://*.googleapis.com https://www.google-analytics.com https://www.googletagmanager.com",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    : [
        "default-src 'self'",
        "script-src 'self' https://www.googletagmanager.com https://www.google-analytics.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // Keep unsafe-inline only for styles
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: https: blob:",
        "connect-src 'self' https://api.edulite.co https://*.supabase.co https://*.googleapis.com https://www.google-analytics.com https://www.googletagmanager.com",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
  
  // Referrer policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  
  // Permissions policy
  'Permissions-Policy': [
    'camera=()',
    'microphone=()',
    'geolocation=()',
    'payment=()',
    'usb=()',
  ].join(', '),
};

// Simple in-memory rate limiting for Edge Runtime with cleanup
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const MAX_ENTRIES = 10000;
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Periodic cleanup to prevent memory leaks
let lastCleanup = 0;

function getClientIP(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  return forwardedFor?.split(',')[0]?.trim() ||
         realIp ||
         cfConnectingIp ||
         'unknown';
}

function checkRateLimit(ip: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `${ip}:${Math.floor(now / windowMs)}`;
  
  // Periodic cleanup to prevent memory leaks
  if (now - lastCleanup > CLEANUP_INTERVAL) {
    cleanupRateLimit(now);
    lastCleanup = now;
  }
  
  const current = rateLimitStore.get(key) || { count: 0, resetTime: now + windowMs };
  
  if (now > current.resetTime) {
    current.count = 0;
    current.resetTime = now + windowMs;
  }
  
  current.count++;
  rateLimitStore.set(key, current);
  
  return current.count <= maxRequests;
}

function cleanupRateLimit(now: number): void {
  let cleaned = 0;
  
  // Remove expired entries
  for (const [key, value] of rateLimitStore.entries()) {
    if (now > value.resetTime) {
      rateLimitStore.delete(key);
      cleaned++;
    }
  }
  
  // If still too many entries, remove oldest ones
  if (rateLimitStore.size > MAX_ENTRIES) {
    const entries = Array.from(rateLimitStore.entries());
    entries.sort((a, b) => a[1].resetTime - b[1].resetTime);
    
    const toRemove = entries.length - MAX_ENTRIES;
    for (let i = 0; i < toRemove; i++) {
      rateLimitStore.delete(entries[i][0]);
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    console.log(`Rate limit cleanup: removed ${cleaned} expired entries`);
  }
}

function addSecurityHeaders(response: NextResponse): NextResponse {
  // Add security headers
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  // Add custom security headers
  response.headers.set('X-Powered-By', 'EduLite Security');
  response.headers.set('X-Request-ID', `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
  
  return response;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const clientIP = getClientIP(request);
  
  try {
    // Skip middleware for static files and Next.js internals
    if (
      pathname.startsWith('/_next/') ||
      pathname.startsWith('/favicon.ico') ||
      pathname.startsWith('/manifest.json') ||
      pathname.includes('.') && !pathname.startsWith('/api/')
    ) {
      return NextResponse.next();
    }

    // Create response object
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    // Skip automatic session refresh for logout and clear-session routes
    const shouldSkipAuthRefresh = pathname === '/clear-session' ||
                                  pathname === '/login' ||
                                  pathname.startsWith('/api/auth/') ||
                                  request.method === 'POST' && pathname === '/api/logout';

    // Handle Supabase authentication
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options: _options }) => request.cookies.set(name, value))
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    // Only refresh session if not on logout/clear-session routes
    // This prevents auto-login after logout
    if (!shouldSkipAuthRefresh) {
      // Refresh session if expired - required for Server Components
      await supabase.auth.getUser()
    }
    
    // Basic rate limiting for API routes
    if (pathname.startsWith('/api/')) {
      const allowed = checkRateLimit(clientIP, 100, 60 * 1000); // 100 requests per minute
      if (!allowed) {
        return addSecurityHeaders(
          new NextResponse('Rate limit exceeded', {
            status: 429,
            headers: { 'Retry-After': '60' }
          })
        );
      }
    }
    
    // Add security headers
    return addSecurityHeaders(response);
    
  } catch (error) {
    console.error('Middleware error:', error);
    
    // Return a generic error response
    return addSecurityHeaders(
      new NextResponse('Internal security error', { status: 500 })
    );
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};

