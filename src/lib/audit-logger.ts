// Audit logging system for security and compliance

import { supabaseAdmin } from './supabase-admin'

export enum AuditEventType {
  USER_LOGIN = 'USER_LOGIN',
  USER_LOGOUT = 'USER_LOGOUT',
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_DELETED = 'USER_DELETED',
  ROLE_CHANGED = 'ROLE_CHANGED',
  DATA_ACCESS = 'DATA_ACCESS',
  DATA_MODIFIED = 'DATA_MODIFIED',
  SECURITY_VIOLATION = 'SECURITY_VIOLATION',
  SYSTEM_ERROR = 'SYSTEM_ERROR',
  ADMIN_ACTION = 'ADMIN_ACTION',
  BRUTE_FORCE_ATTEMPT = 'BRUTE_FORCE_ATTEMPT',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
  ACCESS_DENIED = 'ACCESS_DENIED'
}

export enum AuditSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface AuditLogEntry {
  id?: string
  event_type: AuditEventType
  severity: AuditSeverity
  user_id?: string
  user_email?: string
  ip_address?: string
  user_agent?: string
  resource?: string
  action?: string
  details?: Record<string, any>
  timestamp?: string
  session_id?: string
}

class AuditLogger {
  private async logToDatabase(entry: AuditLogEntry): Promise<void> {
    try {
      const { error } = await supabaseAdmin
        .from('audit_logs')
        .insert({
          ...entry,
          timestamp: entry.timestamp || new Date().toISOString()
        })

      if (error) {
        console.error('Failed to log audit entry to database:', error)
        // Fallback to console logging
        console.log('AUDIT LOG:', JSON.stringify(entry, null, 2))
      }
    } catch (error) {
      console.error('Audit logging error:', error)
      // Fallback to console logging
      console.log('AUDIT LOG:', JSON.stringify(entry, null, 2))
    }
  }

  async log(
    eventType: AuditEventType,
    severity: AuditSeverity,
    details: Partial<AuditLogEntry> = {}
  ): Promise<void> {
    const entry: AuditLogEntry = {
      event_type: eventType,
      severity,
      timestamp: new Date().toISOString(),
      ...details
    }

    await this.logToDatabase(entry)
  }

  async logUserAction(
    userId: string,
    userEmail: string,
    action: string,
    resource?: string,
    details?: Record<string, any>,
    severity: AuditSeverity = AuditSeverity.LOW
  ): Promise<void> {
    await this.log(AuditEventType.DATA_ACCESS, severity, {
      user_id: userId,
      user_email: userEmail,
      action,
      resource,
      details
    })
  }

  async logSecurityViolation(
    userId: string | undefined,
    userEmail: string | undefined,
    violation: string,
    details?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.log(AuditEventType.SECURITY_VIOLATION, AuditSeverity.HIGH, {
      user_id: userId,
      user_email: userEmail,
      action: violation,
      details,
      ip_address: ipAddress,
      user_agent: userAgent
    })
  }

  async logAdminAction(
    adminId: string,
    adminEmail: string,
    action: string,
    targetResource?: string,
    details?: Record<string, any>
  ): Promise<void> {
    await this.log(AuditEventType.ADMIN_ACTION, AuditSeverity.MEDIUM, {
      user_id: adminId,
      user_email: adminEmail,
      action,
      resource: targetResource,
      details
    })
  }

  async logSystemError(
    error: Error,
    context?: string,
    userId?: string,
    userEmail?: string
  ): Promise<void> {
    await this.log(AuditEventType.SYSTEM_ERROR, AuditSeverity.HIGH, {
      user_id: userId,
      user_email: userEmail,
      action: 'SYSTEM_ERROR',
      resource: context,
      details: {
        error_message: error.message,
        error_stack: error.stack,
        error_name: error.name
      }
    })
  }

  async logSecurityEvent(
    eventType: AuditEventType,
    severity: AuditSeverity,
    details: {
      userId?: string,
      userEmail?: string,
      ipAddress?: string,
      userAgent?: string,
      action?: string,
      resource?: string,
      additionalDetails?: Record<string, any>
    }
  ): Promise<void> {
    await this.log(eventType, severity, {
      user_id: details.userId,
      user_email: details.userEmail,
      ip_address: details.ipAddress,
      user_agent: details.userAgent,
      action: details.action,
      resource: details.resource,
      details: details.additionalDetails
    })
  }
}

// Export singleton instance
export const auditLogger = new AuditLogger()

// Export types and enums are already exported above