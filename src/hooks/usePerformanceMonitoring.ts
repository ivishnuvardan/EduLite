/**
 * Performance Monitoring Hook
 * Provides real-time performance metrics and monitoring capabilities
 */

import { useEffect, useState, useCallback } from 'react';
import { performanceMonitor, PerformanceMetric, PERFORMANCE_BUDGETS } from '@/lib/performance/web-vitals';

export interface PerformanceState {
  metrics: PerformanceMetric[];
  summary: {
    totalMetrics: number;
    goodMetrics: number;
    needsImprovementMetrics: number;
    poorMetrics: number;
    averageValues: Record<string, number>;
  };
  budgetStatus: {
    passed: boolean;
    violations: string[];
    metrics: Record<string, { value: number; budget: number; passed: boolean }>;
  } | null;
  isMonitoring: boolean;
}

export function usePerformanceMonitoring(pageType: string = 'dashboard') {
  const [state, setState] = useState<PerformanceState>({
    metrics: [],
    summary: {
      totalMetrics: 0,
      goodMetrics: 0,
      needsImprovementMetrics: 0,
      poorMetrics: 0,
      averageValues: {},
    },
    budgetStatus: null,
    isMonitoring: false,
  });

  const updateMetrics = useCallback(() => {
    const summary = performanceMonitor.getPerformanceSummary(300000); // Last 5 minutes
    const budgetStatus = performanceMonitor.checkPerformanceBudget(pageType);

    setState(prev => ({
      ...prev,
      summary,
      budgetStatus,
    }));
  }, [pageType]);

  useEffect(() => {
    setState(prev => ({ ...prev, isMonitoring: true }));

    // Subscribe to new metrics
    const unsubscribe = performanceMonitor.subscribe((metric) => {
      setState(prev => ({
        ...prev,
        metrics: [...prev.metrics.slice(-99), metric], // Keep last 100 metrics
      }));
      
      // Update summary after new metric
      setTimeout(updateMetrics, 100);
    });

    // Initial update
    updateMetrics();

    // Periodic updates
    const interval = setInterval(updateMetrics, 30000); // Every 30 seconds

    return () => {
      unsubscribe();
      clearInterval(interval);
      setState(prev => ({ ...prev, isMonitoring: false }));
    };
  }, [updateMetrics]);

  const trackCustomMetric = useCallback((name: string, value: number) => {
    performanceMonitor.trackCustomMetric(name, value);
  }, []);

  const getMetricsByType = useCallback((metricType: string) => {
    return state.metrics.filter(m => m.name === metricType);
  }, [state.metrics]);

  const getLatestMetric = useCallback((metricType: string) => {
    const metrics = getMetricsByType(metricType);
    return metrics[metrics.length - 1] || null;
  }, [getMetricsByType]);

  const getPerformanceScore = useCallback(() => {
    const { goodMetrics, needsImprovementMetrics, poorMetrics } = state.summary;
    const total = goodMetrics + needsImprovementMetrics + poorMetrics;
    
    if (total === 0) return 100;
    
    const score = (goodMetrics * 100 + needsImprovementMetrics * 50) / total;
    return Math.round(score);
  }, [state.summary]);

  const getCoreWebVitals = useCallback(() => {
    const vitals = ['LCP', 'FID', 'CLS', 'FCP', 'TTFB'];
    return vitals.map(vital => ({
      name: vital,
      metric: getLatestMetric(vital),
      budget: PERFORMANCE_BUDGETS[pageType]?.[vital.toLowerCase() as keyof typeof PERFORMANCE_BUDGETS[typeof pageType]],
    }));
  }, [getLatestMetric, pageType]);

  return {
    ...state,
    trackCustomMetric,
    getMetricsByType,
    getLatestMetric,
    getPerformanceScore,
    getCoreWebVitals,
    refresh: updateMetrics,
  };
}