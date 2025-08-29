/**
 * Advanced Rate Limiting System for EduLite
 * 
 * Provides multiple rate limiting strategies with Redis-like functionality
 */

import { headers } from 'next/headers';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (identifier: string) => string;
}

interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

class RateLimiter {
  private store = new Map<string, { count: number; resetTime: number; requests: number[] }>();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  private cleanup() {
    const now = Date.now();
    this.store.forEach((data, key) => {
      if (now > data.resetTime) {
        this.store.delete(key);
      }
    });
  }

  private async getClientIdentifier(): Promise<string> {
    const headersList = await headers();
    
    // Try to get real IP from various headers
    const forwardedFor = headersList.get('x-forwarded-for');
    const realIp = headersList.get('x-real-ip');
    const cfConnectingIp = headersList.get('cf-connecting-ip');
    
    const ip = forwardedFor?.split(',')[0] || realIp || cfConnectingIp || 'unknown';
    const userAgent = headersList.get('user-agent') || 'unknown';
    
    // Create a more unique identifier
    return `${ip}:${userAgent.slice(0, 50)}`;
  }

  async checkLimit(
    identifier: string | null,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const key = identifier || await this.getClientIdentifier();
    const now = Date.now();
    const windowStart = now - config.windowMs;
    
    let data = this.store.get(key);
    
    if (!data || now > data.resetTime) {
      // Initialize or reset the window
      data = {
        count: 0,
        resetTime: now + config.windowMs,
        requests: []
      };
      this.store.set(key, data);
    }
    
    // Clean old requests from the sliding window
    data.requests = data.requests.filter(timestamp => timestamp > windowStart);
    data.count = data.requests.length;
    
    const remaining = Math.max(0, config.maxRequests - data.count);
    const success = data.count < config.maxRequests;
    
    if (success) {
      data.requests.push(now);
      data.count++;
    }
    
    return {
      success,
      limit: config.maxRequests,
      remaining: remaining - (success ? 1 : 0),
      resetTime: data.resetTime,
      retryAfter: success ? undefined : Math.ceil((data.resetTime - now) / 1000)
    };
  }

  // Sliding window rate limiter
  async slidingWindow(
    identifier: string | null,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    return this.checkLimit(identifier, config);
  }

  // Token bucket rate limiter
  async tokenBucket(
    identifier: string,
    capacity: number,
    refillRate: number, // tokens per second
    tokensRequested = 1
  ): Promise<RateLimitResult> {
    const key = `bucket:${identifier}`;
    const now = Date.now();
    
    let bucket = this.store.get(key);
    
    if (!bucket) {
      bucket = {
        count: capacity,
        resetTime: now,
        requests: []
      };
      this.store.set(key, bucket);
    }
    
    // Refill tokens based on time elapsed
    const timeElapsed = (now - bucket.resetTime) / 1000;
    const tokensToAdd = Math.floor(timeElapsed * refillRate);
    bucket.count = Math.min(capacity, bucket.count + tokensToAdd);
    bucket.resetTime = now;
    
    const success = bucket.count >= tokensRequested;
    
    if (success) {
      bucket.count -= tokensRequested;
    }
    
    return {
      success,
      limit: capacity,
      remaining: bucket.count,
      resetTime: now + ((capacity - bucket.count) / refillRate) * 1000,
      retryAfter: success ? undefined : Math.ceil((tokensRequested - bucket.count) / refillRate)
    };
  }

  destroy() {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

// Singleton instance
export const rateLimiter = new RateLimiter();

// Predefined rate limit configurations
export const RATE_LIMITS = {
  // Authentication endpoints
  LOGIN: { windowMs: 15 * 60 * 1000, maxRequests: 5 }, // 5 attempts per 15 minutes
  SIGNUP: { windowMs: 60 * 60 * 1000, maxRequests: 3 }, // 3 signups per hour
  PASSWORD_RESET: { windowMs: 60 * 60 * 1000, maxRequests: 3 }, // 3 resets per hour
  
  // API endpoints
  API_GENERAL: { windowMs: 60 * 1000, maxRequests: 100 }, // 100 requests per minute
  API_STRICT: { windowMs: 60 * 1000, maxRequests: 20 }, // 20 requests per minute
  
  // Form submissions
  CONTACT_FORM: { windowMs: 60 * 60 * 1000, maxRequests: 5 }, // 5 submissions per hour
  APPLICATION_FORM: { windowMs: 24 * 60 * 60 * 1000, maxRequests: 3 }, // 3 applications per day
  
  // File uploads
  FILE_UPLOAD: { windowMs: 60 * 1000, maxRequests: 10 }, // 10 uploads per minute
  
  // Search and queries
  SEARCH: { windowMs: 60 * 1000, maxRequests: 50 }, // 50 searches per minute
} as const;

// Middleware function for Next.js
export async function withRateLimit<T>(
  identifier: string | null,
  config: RateLimitConfig,
  handler: () => Promise<T>
): Promise<T> {
  const result = await rateLimiter.checkLimit(identifier, config);
  
  if (!result.success) {
    throw new Error(`Rate limit exceeded. Try again in ${result.retryAfter} seconds.`);
  }
  
  return handler();
}

// Decorator for server actions
export function rateLimit(config: RateLimitConfig) {
  return function <T extends (...args: unknown[]) => Promise<unknown>>(
    target: unknown,
    propertyName: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const method = descriptor.value!;
    
    descriptor.value = (async function (this: any, ...args: any[]) {
      const result = await rateLimiter.checkLimit(null, config);
      
      if (!result.success) {
        throw new Error(`Rate limit exceeded. Try again in ${result.retryAfter} seconds.`);
      }
      
      return method.apply(this, args);
    }) as T;
  };
}

// Helper function to get rate limit headers
export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': new Date(result.resetTime).toISOString(),
    ...(result.retryAfter && { 'Retry-After': result.retryAfter.toString() })
  };
}
