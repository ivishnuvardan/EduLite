/**
 * Feature Flag System
 * Provides dynamic feature toggling and A/B testing capabilities
 */

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  variants?: FeatureFlagVariant[];
  conditions?: FeatureFlagCondition[];
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlagVariant {
  key: string;
  name: string;
  description: string;
  weight: number; // Percentage of users who see this variant
  config?: Record<string, any>;
}

export interface FeatureFlagCondition {
  type: 'user_id' | 'user_role' | 'user_segment' | 'date_range' | 'custom';
  operator: 'equals' | 'not_equals' | 'in' | 'not_in' | 'greater_than' | 'less_than';
  value: any;
}

export interface UserContext {
  userId?: string;
  userRole?: string;
  userSegment?: string;
  customAttributes?: Record<string, any>;
}

export interface FeatureFlagResult {
  enabled: boolean;
  variant?: string;
  config?: Record<string, any>;
}

class FeatureFlagManager {
  private flags: Map<string, FeatureFlag> = new Map();
  private userContext: UserContext = {};
  private listeners: Map<string, ((result: FeatureFlagResult) => void)[]> = new Map();

  constructor() {
    this.initializeDefaultFlags();
  }

  private initializeDefaultFlags() {
    // Default feature flags for EduLite
    const defaultFlags: FeatureFlag[] = [
      {
        key: 'ai_assistant_v2',
        name: 'AI Assistant V2',
        description: 'Enhanced AI assistant with improved responses',
        enabled: true,
        rolloutPercentage: 50,
        variants: [
          {
            key: 'control',
            name: 'Control (V1)',
            description: 'Current AI assistant',
            weight: 50,
          },
          {
            key: 'enhanced',
            name: 'Enhanced (V2)',
            description: 'New AI assistant with better context',
            weight: 50,
            config: {
              maxTokens: 2000,
              temperature: 0.7,
              useEnhancedPrompts: true,
            },
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        key: 'bulk_operations_v2',
        name: 'Enhanced Bulk Operations',
        description: 'Improved bulk operations with better UX',
        enabled: true,
        rolloutPercentage: 75,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        key: 'real_time_notifications',
        name: 'Real-time Notifications',
        description: 'Live notifications for system events',
        enabled: true,
        rolloutPercentage: 100,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        key: 'advanced_analytics',
        name: 'Advanced Analytics Dashboard',
        description: 'Enhanced analytics with predictive insights',
        enabled: true,
        rolloutPercentage: 30,
        conditions: [
          {
            type: 'user_role',
            operator: 'in',
            value: ['admin', 'accountant'],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        key: 'mobile_app_banner',
        name: 'Mobile App Promotion Banner',
        description: 'Show banner promoting mobile app download',
        enabled: true,
        rolloutPercentage: 25,
        variants: [
          {
            key: 'simple',
            name: 'Simple Banner',
            description: 'Basic download prompt',
            weight: 50,
            config: {
              style: 'simple',
              showDismiss: true,
            },
          },
          {
            key: 'detailed',
            name: 'Detailed Banner',
            description: 'Banner with app features',
            weight: 50,
            config: {
              style: 'detailed',
              showFeatures: true,
              showDismiss: true,
            },
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    defaultFlags.forEach(flag => {
      this.flags.set(flag.key, flag);
    });
  }

  setUserContext(context: UserContext) {
    this.userContext = { ...this.userContext, ...context };
    
    // Notify all listeners of potential changes
    this.flags.forEach((_, key) => {
      this.notifyListeners(key);
    });
  }

  getUserContext(): UserContext {
    return { ...this.userContext };
  }

  private evaluateConditions(conditions: FeatureFlagCondition[]): boolean {
    return conditions.every(condition => {
      const contextValue = this.getContextValue(condition.type);
      
      switch (condition.operator) {
        case 'equals':
          return contextValue === condition.value;
        case 'not_equals':
          return contextValue !== condition.value;
        case 'in':
          return Array.isArray(condition.value) && condition.value.includes(contextValue);
        case 'not_in':
          return Array.isArray(condition.value) && !condition.value.includes(contextValue);
        case 'greater_than':
          return Number(contextValue) > Number(condition.value);
        case 'less_than':
          return Number(contextValue) < Number(condition.value);
        default:
          return false;
      }
    });
  }

  private getContextValue(type: string): any {
    switch (type) {
      case 'user_id':
        return this.userContext.userId;
      case 'user_role':
        return this.userContext.userRole;
      case 'user_segment':
        return this.userContext.userSegment;
      default:
        return this.userContext.customAttributes?.[type];
    }
  }

  private getUserHash(flagKey: string): number {
    const userId = this.userContext.userId || 'anonymous';
    const input = `${userId}-${flagKey}`;
    
    // Simple hash function for consistent user assignment
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash) % 100;
  }

  private selectVariant(variants: FeatureFlagVariant[], flagKey: string): FeatureFlagVariant {
    const userHash = this.getUserHash(flagKey);
    let cumulativeWeight = 0;
    
    for (const variant of variants) {
      cumulativeWeight += variant.weight;
      if (userHash < cumulativeWeight) {
        return variant;
      }
    }
    
    // Fallback to first variant
    return variants[0];
  }

  isEnabled(flagKey: string): boolean {
    const result = this.evaluate(flagKey);
    return result.enabled;
  }

  evaluate(flagKey: string): FeatureFlagResult {
    const flag = this.flags.get(flagKey);
    
    if (!flag) {
      return { enabled: false };
    }

    // Check if flag is globally disabled
    if (!flag.enabled) {
      return { enabled: false };
    }

    // Check conditions
    if (flag.conditions && !this.evaluateConditions(flag.conditions)) {
      return { enabled: false };
    }

    // Check rollout percentage
    const userHash = this.getUserHash(flagKey);
    if (userHash >= flag.rolloutPercentage) {
      return { enabled: false };
    }

    // Select variant if available
    if (flag.variants && flag.variants.length > 0) {
      const selectedVariant = this.selectVariant(flag.variants, flagKey);
      return {
        enabled: true,
        variant: selectedVariant.key,
        config: selectedVariant.config,
      };
    }

    return { enabled: true };
  }

  getVariant(flagKey: string): string | null {
    const result = this.evaluate(flagKey);
    return result.variant || null;
  }

  getConfig(flagKey: string): Record<string, any> | null {
    const result = this.evaluate(flagKey);
    return result.config || null;
  }

  // Subscribe to flag changes
  subscribe(flagKey: string, callback: (result: FeatureFlagResult) => void): () => void {
    if (!this.listeners.has(flagKey)) {
      this.listeners.set(flagKey, []);
    }
    
    this.listeners.get(flagKey)!.push(callback);
    
    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(flagKey);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index > -1) {
          callbacks.splice(index, 1);
        }
      }
    };
  }

  private notifyListeners(flagKey: string) {
    const callbacks = this.listeners.get(flagKey);
    if (callbacks) {
      const result = this.evaluate(flagKey);
      callbacks.forEach(callback => callback(result));
    }
  }

  // Admin functions for managing flags
  updateFlag(flagKey: string, updates: Partial<FeatureFlag>) {
    const flag = this.flags.get(flagKey);
    if (flag) {
      const updatedFlag = {
        ...flag,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      this.flags.set(flagKey, updatedFlag);
      this.notifyListeners(flagKey);
    }
  }

  createFlag(flag: Omit<FeatureFlag, 'createdAt' | 'updatedAt'>) {
    const newFlag: FeatureFlag = {
      ...flag,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.flags.set(flag.key, newFlag);
  }

  deleteFlag(flagKey: string) {
    this.flags.delete(flagKey);
    this.listeners.delete(flagKey);
  }

  getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  getFlag(flagKey: string): FeatureFlag | null {
    return this.flags.get(flagKey) || null;
  }

  // Analytics
  trackFlagExposure(flagKey: string, variant?: string) {
    // Track flag exposure for analytics
    if (typeof window !== 'undefined') {
      // Send to analytics service
      fetch('/api/analytics/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flagKey,
          variant,
          userId: this.userContext.userId,
          timestamp: new Date().toISOString(),
        }),
      }).catch(error => {
        console.warn('Failed to track flag exposure:', error);
      });
    }
  }
}

// Singleton instance
export const featureFlagManager = new FeatureFlagManager();

// Utility functions
export function initializeFeatureFlags(userContext: UserContext) {
  featureFlagManager.setUserContext(userContext);
}

export function isFeatureEnabled(flagKey: string): boolean {
  const result = featureFlagManager.evaluate(flagKey);
  
  // Track exposure
  if (result.enabled) {
    featureFlagManager.trackFlagExposure(flagKey, result.variant);
  }
  
  return result.enabled;
}

export function getFeatureVariant(flagKey: string): string | null {
  const result = featureFlagManager.evaluate(flagKey);
  
  // Track exposure
  if (result.enabled) {
    featureFlagManager.trackFlagExposure(flagKey, result.variant);
  }
  
  return result.variant || null;
}

export function getFeatureConfig(flagKey: string): Record<string, any> | null {
  const result = featureFlagManager.evaluate(flagKey);
  
  // Track exposure
  if (result.enabled) {
    featureFlagManager.trackFlagExposure(flagKey, result.variant);
  }
  
  return result.config || null;
}