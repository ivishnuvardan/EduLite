/**
 * Standardized Error Handling for EduLite
 * 
 * This module provides consistent error types and handling across the application.
 */

export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTHENTICATION_ERROR', 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 'AUTHORIZATION_ERROR', 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 'NOT_FOUND_ERROR', 404);
    this.name = 'NotFoundError';
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'DATABASE_ERROR', 500, details);
    this.name = 'DatabaseError';
  }
}

/**
 * Handles and formats errors consistently across server actions
 */
export function handleServerActionError(error: unknown, context: string): never {
  console.error(`Error in ${context}:`, error);
  
  // If it's already an AppError, re-throw it
  if (error instanceof AppError) {
    throw error;
  }
  
  // Handle Zod validation errors
  if (error && typeof error === 'object' && 'issues' in error) {
    const validationDetails = (error as any).issues?.map((issue: any) => ({
      field: issue.path?.join('.') || 'unknown',
      message: issue.message
    }));
    
    throw new ValidationError(
      'Invalid input data',
      validationDetails
    );
  }
  
  // Handle Supabase errors
  if (error && typeof error === 'object' && 'code' in error) {
    const supabaseError = error as any;
    
    switch (supabaseError.code) {
      case 'PGRST116':
        throw new NotFoundError();
      case '23505':
        throw new ValidationError('Duplicate entry - this record already exists');
      case '23503':
        throw new ValidationError('Referenced record does not exist');
      case '42501':
        throw new AuthorizationError('Insufficient database permissions');
      default:
        throw new DatabaseError(
          supabaseError.message || 'Database operation failed',
          { code: supabaseError.code }
        );
    }
  }
  
  // Handle generic errors
  if (error instanceof Error) {
    throw new AppError(
      error.message || 'An unexpected error occurred',
      'UNKNOWN_ERROR',
      500
    );
  }
  
  // Fallback for unknown error types
  throw new AppError(
    'An unexpected error occurred',
    'UNKNOWN_ERROR',
    500,
    { originalError: error }
  );
}

/**
 * Formats error for client consumption
 */
export function formatErrorForClient(error: AppError) {
  return {
    message: error.message,
    code: error.code,
    statusCode: error.statusCode,
    ...(process.env.NODE_ENV === 'development' && { details: error.details })
  };
}