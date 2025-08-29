/**
 * Web Vitals Performance Monitoring
 * Tracks Core Web Vitals and custom performance metrics
 */

import { onCLS, onINP, onFCP, onLCP, onTTFB, Metric } from 'web-vitals';

export interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userId?: string;
}

export interface PerformanceBudget {
  lcp: number; // Largest Contentful Paint (ms)
  fid: number; // First Input Delay (ms)
  cls: number; // Cumulative Layout Shift
  fcp: number; // First Contentful Paint (ms)
  ttfb: number; // Time to First Byte (ms)
}

// Performance budgets for different page types
export const PERFORMANCE_BUDGETS: Record<string, PerformanceBudget> = {
  dashboard: {
    lcp: 2500,
    fid: 100,
    cls: 0.1,
    fcp: 1800,
    ttfb: 800,
  },
  forms: {
    lcp: 2000,
    fid: 100,
    cls: 0.1,
    fcp: 1500,
    ttfb: 600,
  },
  lists: {
    lcp: 3000,
    fid: 100,
    cls: 0.1,
    fcp: 2000,
    ttfb: 800,
  },
};

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private listeners: ((metric: PerformanceMetric) => void)[] = [];
  private userId?: string;

  constructor() {
    this.initializeWebVitals();
  }

  setUserId(userId: string) {
    this.userId = userId;
  }

  private initializeWebVitals() {
    // Track Core Web Vitals
    onCLS(this.handleMetric.bind(this));
    onINP(this.handleMetric.bind(this));
    onFCP(this.handleMetric.bind(this));
    onLCP(this.handleMetric.bind(this));
    onTTFB(this.handleMetric.bind(this));
  }

  private handleMetric(metric: Metric) {
    const performanceMetric: PerformanceMetric = {
      name: metric.name,
      value: metric.value,
      rating: this.getRating(metric.name, metric.value),
      timestamp: Date.now(),
      url: window.location.pathname,
      userId: this.userId,
    };

    this.metrics.push(performanceMetric);
    this.notifyListeners(performanceMetric);
    this.sendToAnalytics(performanceMetric);
  }

  private getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const thresholds = {
      CLS: { good: 0.1, poor: 0.25 },
      FID: { good: 100, poor: 300 },
      FCP: { good: 1800, poor: 3000 },
      LCP: { good: 2500, poor: 4000 },
      TTFB: { good: 800, poor: 1800 },
    };

    const threshold = thresholds[name as keyof typeof thresholds];
    if (!threshold) return 'good';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  }

  private async sendToAnalytics(metric: PerformanceMetric) {
    try {
      // Send to your analytics service
      await fetch('/api/analytics/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metric),
      });

      // Check for performance alerts
      this.checkPerformanceAlerts(metric);
    } catch (error) {
      console.warn('Failed to send performance metric:', error);
    }
  }

  private checkPerformanceAlerts(metric: PerformanceMetric) {
    if (metric.rating === 'poor') {
      this.triggerPerformanceAlert(metric);
    }
  }

  private async triggerPerformanceAlert(metric: PerformanceMetric) {
    try {
      await fetch('/api/alerts/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'performance_degradation',
          metric: metric.name,
          value: metric.value,
          threshold: this.getThresholdForMetric(metric.name),
          url: metric.url,
          userId: metric.userId,
          timestamp: metric.timestamp,
          severity: 'high',
        }),
      });
    } catch (error) {
      console.warn('Failed to send performance alert:', error);
    }
  }

  private getThresholdForMetric(metricName: string): number {
    const thresholds = {
      CLS: 0.25,
      FID: 300,
      FCP: 3000,
      LCP: 4000,
      TTFB: 1800,
    };
    return thresholds[metricName as keyof typeof thresholds] || 0;
  }

  // Custom performance tracking
  trackCustomMetric(name: string, value: number, url?: string) {
    const metric: PerformanceMetric = {
      name,
      value,
      rating: 'good', // Custom metrics don't have standard ratings
      timestamp: Date.now(),
      url: url || window.location.pathname,
      userId: this.userId,
    };

    this.metrics.push(metric);
    this.notifyListeners(metric);
    this.sendToAnalytics(metric);
  }

  // Track page load performance
  trackPageLoad() {
    if (typeof window === 'undefined') return;

    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (!navigation) return;

    const metrics = {
      'page-load-time': navigation.loadEventEnd - navigation.fetchStart,
      'dom-content-loaded': navigation.domContentLoadedEventEnd - navigation.fetchStart,
      'first-byte': navigation.responseStart - navigation.fetchStart,
      'dom-interactive': navigation.domInteractive - navigation.fetchStart,
    };

    Object.entries(metrics).forEach(([name, value]) => {
      this.trackCustomMetric(name, value);
    });
  }

  // Track resource performance
  trackResourcePerformance() {
    if (typeof window === 'undefined') return;

    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

    const resourceMetrics = {
      'total-resources': resources.length,
      'slow-resources': resources.filter(r => r.duration > 1000).length,
      'failed-resources': resources.filter(r => r.transferSize === 0).length,
      'large-resources': resources.filter(r => r.transferSize > 100000).length,
    };

    Object.entries(resourceMetrics).forEach(([name, value]) => {
      this.trackCustomMetric(name, value);
    });
  }

  // Subscribe to metric updates
  subscribe(callback: (metric: PerformanceMetric) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  private notifyListeners(metric: PerformanceMetric) {
    this.listeners.forEach(listener => listener(metric));
  }

  // Get performance summary
  getPerformanceSummary(timeRange?: number) {
    const cutoff = timeRange ? Date.now() - timeRange : 0;
    const recentMetrics = this.metrics.filter(m => m.timestamp > cutoff);

    const summary = {
      totalMetrics: recentMetrics.length,
      goodMetrics: recentMetrics.filter(m => m.rating === 'good').length,
      needsImprovementMetrics: recentMetrics.filter(m => m.rating === 'needs-improvement').length,
      poorMetrics: recentMetrics.filter(m => m.rating === 'poor').length,
      averageValues: {} as Record<string, number>,
    };

    // Calculate averages for each metric type
    const metricTypes = [...new Set(recentMetrics.map(m => m.name))];
    metricTypes.forEach(type => {
      const typeMetrics = recentMetrics.filter(m => m.name === type);
      summary.averageValues[type] = typeMetrics.reduce((sum, m) => sum + m.value, 0) / typeMetrics.length;
    });

    return summary;
  }

  // Check if performance meets budget
  checkPerformanceBudget(pageType: string = 'dashboard') {
    const budget = PERFORMANCE_BUDGETS[pageType];
    if (!budget) return null;

    const recentMetrics = this.metrics.filter(m => m.timestamp > Date.now() - 60000); // Last minute
    const results = {
      passed: true,
      violations: [] as string[],
      metrics: {} as Record<string, { value: number; budget: number; passed: boolean }>,
    };

    Object.entries(budget).forEach(([metricName, budgetValue]) => {
      const metricKey = metricName.toUpperCase();
      const relevantMetrics = recentMetrics.filter(m => m.name === metricKey);

      if (relevantMetrics.length > 0) {
        const avgValue = relevantMetrics.reduce((sum, m) => sum + m.value, 0) / relevantMetrics.length;
        const passed = avgValue <= budgetValue;

        results.metrics[metricName] = {
          value: avgValue,
          budget: budgetValue,
          passed,
        };

        if (!passed) {
          results.passed = false;
          results.violations.push(`${metricName}: ${avgValue.toFixed(2)} > ${budgetValue}`);
        }
      }
    });

    return results;
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Utility functions
export function initializePerformanceMonitoring(userId?: string) {
  if (userId) {
    performanceMonitor.setUserId(userId);
  }

  // Track initial page load
  if (document.readyState === 'complete') {
    performanceMonitor.trackPageLoad();
    performanceMonitor.trackResourcePerformance();
  } else {
    window.addEventListener('load', () => {
      performanceMonitor.trackPageLoad();
      performanceMonitor.trackResourcePerformance();
    });
  }
}

export function trackUserInteraction(action: string, duration?: number) {
  performanceMonitor.trackCustomMetric(`user-interaction-${action}`, duration || 0);
}

export function trackAPICall(endpoint: string, duration: number, success: boolean) {
  performanceMonitor.trackCustomMetric(`api-call-${endpoint}`, duration);
  performanceMonitor.trackCustomMetric(`api-${success ? 'success' : 'error'}-${endpoint}`, 1);
}