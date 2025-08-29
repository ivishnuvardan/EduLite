'use client';

import { useEffect, useState, useCallback } from 'react';
// Lazy load bundle analysis only when needed
const getPerformanceMonitor = () => 
  import('@/lib/bundle-analysis').then(m => m.PerformanceMonitor);

export interface PerformanceMetrics {
  renderTime: number;
  loadTime: number;
  interactionTime: number;
  memoryUsage?: number;
}

/**
 * Hook for monitoring component performance
 */
export function usePerformanceMonitor(componentName: string) {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    loadTime: 0,
    interactionTime: 0,
  });

  const [monitor, setMonitor] = useState<any>(null);

  // Lazy load performance monitor
  useEffect(() => {
    getPerformanceMonitor().then(PerformanceMonitorClass => {
      setMonitor(PerformanceMonitorClass.getInstance());
    });
  }, []);

  // Start timing when component mounts
  useEffect(() => {
    if (!monitor) return;
    
    monitor.startTiming(`${componentName}-render`);
    
    return () => {
      const renderTime = monitor.endTiming(`${componentName}-render`);
      setMetrics(prev => ({ ...prev, renderTime }));
    };
  }, [componentName, monitor]);

  // Measure interaction time
  const measureInteraction = useCallback((interactionName: string) => {
    if (!monitor) return () => {};
    
    const label = `${componentName}-${interactionName}`;
    monitor.startTiming(label);
    
    return () => {
      const interactionTime = monitor.endTiming(label);
      setMetrics(prev => ({ ...prev, interactionTime }));
    };
  }, [componentName, monitor]);

  // Get memory usage (if available)
  useEffect(() => {
    if ('memory' in performance) {
      const memoryInfo = (performance as any).memory;
      setMetrics(prev => ({
        ...prev,
        memoryUsage: memoryInfo.usedJSHeapSize,
      }));
    }
  }, []);

  return {
    metrics,
    measureInteraction,
    getAllMetrics: () => monitor?.getAllMetrics() || {},
    clearMetrics: () => monitor?.clearMetrics(),
  };
}

/**
 * Hook for monitoring page load performance
 */
export function usePagePerformance() {
  const [pageMetrics, setPageMetrics] = useState<{
    fcp: number; // First Contentful Paint
    lcp: number; // Largest Contentful Paint
    fid: number; // First Input Delay
    cls: number; // Cumulative Layout Shift
    ttfb: number; // Time to First Byte
  }>({
    fcp: 0,
    lcp: 0,
    fid: 0,
    cls: 0,
    ttfb: 0,
  });

  useEffect(() => {
    // Measure Core Web Vitals
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      // First Contentful Paint
      const fcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
        if (fcp) {
          setPageMetrics(prev => ({ ...prev, fcp: fcp.startTime }));
        }
      });
      fcpObserver.observe({ entryTypes: ['paint'] });

      // Largest Contentful Paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) {
          setPageMetrics(prev => ({ ...prev, lcp: lastEntry.startTime }));
        }
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // First Input Delay
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if (entry.processingStart && entry.startTime) {
            const fid = entry.processingStart - entry.startTime;
            setPageMetrics(prev => ({ ...prev, fid }));
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Cumulative Layout Shift
      const clsObserver = new PerformanceObserver((list) => {
        let clsValue = 0;
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        });
        setPageMetrics(prev => ({ ...prev, cls: clsValue }));
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // Time to First Byte
      const navigationEntries = performance.getEntriesByType('navigation');
      if (navigationEntries.length > 0) {
        const navEntry = navigationEntries[0] as PerformanceNavigationTiming;
        const ttfb = navEntry.responseStart - navEntry.requestStart;
        setPageMetrics(prev => ({ ...prev, ttfb }));
      }

      return () => {
        fcpObserver.disconnect();
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
      };
    }
  }, []);

  return pageMetrics;
}

/**
 * Hook for monitoring API performance
 */
export function useApiPerformance() {
  const [apiMetrics, setApiMetrics] = useState<Record<string, {
    averageTime: number;
    callCount: number;
    errorRate: number;
  }>>({});

  const trackApiCall = useCallback((endpoint: string, startTime: number, success: boolean) => {
    const duration = performance.now() - startTime;
    
    setApiMetrics(prev => {
      const current = prev[endpoint] || { averageTime: 0, callCount: 0, errorRate: 0 };
      const newCallCount = current.callCount + 1;
      const newAverageTime = (current.averageTime * current.callCount + duration) / newCallCount;
      const newErrorCount = current.errorRate * current.callCount + (success ? 0 : 1);
      const newErrorRate = newErrorCount / newCallCount;

      return {
        ...prev,
        [endpoint]: {
          averageTime: newAverageTime,
          callCount: newCallCount,
          errorRate: newErrorRate,
        },
      };
    });
  }, []);

  return {
    apiMetrics,
    trackApiCall,
  };
}

/**
 * Performance scoring utility
 */
export function calculatePerformanceScore(metrics: {
  fcp: number;
  lcp: number;
  fid: number;
  cls: number;
}): {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  recommendations: string[];
} {
  let score = 100;
  const recommendations: string[] = [];

  // FCP scoring (good: <1.8s, needs improvement: 1.8s-3s, poor: >3s)
  if (metrics.fcp > 3000) {
    score -= 25;
    recommendations.push('Improve First Contentful Paint (>3s is poor)');
  } else if (metrics.fcp > 1800) {
    score -= 10;
    recommendations.push('Optimize First Contentful Paint (aim for <1.8s)');
  }

  // LCP scoring (good: <2.5s, needs improvement: 2.5s-4s, poor: >4s)
  if (metrics.lcp > 4000) {
    score -= 25;
    recommendations.push('Improve Largest Contentful Paint (>4s is poor)');
  } else if (metrics.lcp > 2500) {
    score -= 10;
    recommendations.push('Optimize Largest Contentful Paint (aim for <2.5s)');
  }

  // FID scoring (good: <100ms, needs improvement: 100ms-300ms, poor: >300ms)
  if (metrics.fid > 300) {
    score -= 25;
    recommendations.push('Improve First Input Delay (>300ms is poor)');
  } else if (metrics.fid > 100) {
    score -= 10;
    recommendations.push('Optimize First Input Delay (aim for <100ms)');
  }

  // CLS scoring (good: <0.1, needs improvement: 0.1-0.25, poor: >0.25)
  if (metrics.cls > 0.25) {
    score -= 25;
    recommendations.push('Reduce Cumulative Layout Shift (>0.25 is poor)');
  } else if (metrics.cls > 0.1) {
    score -= 10;
    recommendations.push('Optimize Cumulative Layout Shift (aim for <0.1)');
  }

  // Determine grade
  let grade: 'A' | 'B' | 'C' | 'D' | 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';
  else grade = 'F';

  return { score: Math.max(0, score), grade, recommendations };
}