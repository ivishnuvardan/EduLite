/**
 * Performance Monitoring Dashboard
 * Real-time performance metrics and alerts
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { performanceMonitor, PerformanceMetric } from '@/lib/performance/web-vitals';
import { Activity, AlertTriangle, CheckCircle, Clock, Zap } from 'lucide-react';

interface PerformanceMonitoringDashboardProps {
  className?: string;
}

export function PerformanceMonitoringDashboard({ className }: PerformanceMonitoringDashboardProps) {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [budgetCheck, setBudgetCheck] = useState<any>(null);

  useEffect(() => {
    // Subscribe to performance metrics
    const unsubscribe = performanceMonitor.subscribe((metric: PerformanceMetric) => {
      setMetrics(prev => [...prev.slice(-49), metric]); // Keep last 50 metrics
    });

    // Update summary every 5 seconds
    const summaryInterval = setInterval(() => {
      const newSummary = performanceMonitor.getPerformanceSummary(300000); // Last 5 minutes
      setSummary(newSummary);
      
      const budgetResult = performanceMonitor.checkPerformanceBudget();
      setBudgetCheck(budgetResult);
    }, 5000);

    // Initial load
    const initialSummary = performanceMonitor.getPerformanceSummary(300000);
    setSummary(initialSummary);
    
    const initialBudget = performanceMonitor.checkPerformanceBudget();
    setBudgetCheck(initialBudget);

    return () => {
      unsubscribe();
      clearInterval(summaryInterval);
    };
  }, []);

  const getMetricIcon = (name: string) => {
    switch (name) {
      case 'LCP':
        return <Clock className="h-4 w-4" />;
      case 'FID':
        return <Zap className="h-4 w-4" />;
      case 'CLS':
        return <Activity className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good':
        return 'bg-green-500';
      case 'needs-improvement':
        return 'bg-yellow-500';
      case 'poor':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getRatingBadge = (rating: string) => {
    switch (rating) {
      case 'good':
        return <Badge variant="default" className="bg-green-500">Good</Badge>;
      case 'needs-improvement':
        return <Badge variant="secondary">Needs Improvement</Badge>;
      case 'poor':
        return <Badge variant="destructive">Poor</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Performance Monitoring</h2>
        <p className="text-muted-foreground">Real-time performance metrics and Core Web Vitals</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="metrics">Live Metrics</TabsTrigger>
          <TabsTrigger value="budget">Performance Budget</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {summary && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Metrics</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary.totalMetrics}</div>
                  <p className="text-xs text-muted-foreground">Last 5 minutes</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Good Performance</CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{summary.goodMetrics}</div>
                  <p className="text-xs text-muted-foreground">
                    {summary.totalMetrics > 0 ? Math.round((summary.goodMetrics / summary.totalMetrics) * 100) : 0}% of total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Needs Improvement</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">{summary.needsImprovementMetrics}</div>
                  <p className="text-xs text-muted-foreground">
                    {summary.totalMetrics > 0 ? Math.round((summary.needsImprovementMetrics / summary.totalMetrics) * 100) : 0}% of total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Poor Performance</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{summary.poorMetrics}</div>
                  <p className="text-xs text-muted-foreground">
                    {summary.totalMetrics > 0 ? Math.round((summary.poorMetrics / summary.totalMetrics) * 100) : 0}% of total
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {summary?.averageValues && (
            <Card>
              <CardHeader>
                <CardTitle>Average Performance Metrics</CardTitle>
                <CardDescription>Average values for Core Web Vitals (last 5 minutes)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(summary.averageValues).map(([metric, value]) => (
                  <div key={metric} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getMetricIcon(metric)}
                      <span className="font-medium">{metric}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm">
                        {typeof value === 'number' ? value.toFixed(2) : String(value)}
                        {metric === 'CLS' ? '' : 'ms'}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Live Performance Metrics</CardTitle>
              <CardDescription>Real-time performance data as it's collected</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {metrics.slice(-20).reverse().map((metric, index) => (
                  <div key={index} className="flex items-center justify-between p-2 rounded border">
                    <div className="flex items-center space-x-3">
                      {getMetricIcon(metric.name)}
                      <div>
                        <div className="font-medium">{metric.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(metric.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="font-mono text-sm">
                        {metric.value.toFixed(2)}{metric.name === 'CLS' ? '' : 'ms'}
                      </div>
                      {getRatingBadge(metric.rating)}
                    </div>
                  </div>
                ))}
                {metrics.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No metrics collected yet. Navigate around the app to see performance data.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="budget" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Budget Status</CardTitle>
              <CardDescription>
                Current performance against defined budgets
                {budgetCheck && (
                  <Badge 
                    variant={budgetCheck.passed ? "default" : "destructive"} 
                    className="ml-2"
                  >
                    {budgetCheck.passed ? "Passing" : "Failing"}
                  </Badge>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {budgetCheck?.metrics ? (
                <div className="space-y-4">
                  {Object.entries(budgetCheck.metrics).map(([metric, data]: [string, any]) => (
                    <div key={metric} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          {getMetricIcon(metric.toUpperCase())}
                          <span className="font-medium">{metric.toUpperCase()}</span>
                        </div>
                        <Badge variant={data.passed ? "default" : "destructive"}>
                          {data.passed ? "Pass" : "Fail"}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <span>Current: {data.value.toFixed(2)}</span>
                        <span>Budget: {data.budget}</span>
                      </div>
                      <Progress 
                        value={Math.min((data.value / data.budget) * 100, 100)} 
                        className="h-2"
                      />
                    </div>
                  ))}
                  
                  {budgetCheck.violations.length > 0 && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
                      <h4 className="font-medium text-red-800 mb-2">Budget Violations:</h4>
                      <ul className="text-sm text-red-700 space-y-1">
                        {budgetCheck.violations.map((violation: string, index: number) => (
                          <li key={index}>• {violation}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No performance budget data available yet.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}