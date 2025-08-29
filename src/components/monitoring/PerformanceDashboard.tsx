/**
 * Performance Monitoring Dashboard
 * Real-time performance metrics visualization
 */

'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePerformanceMonitoring } from '@/hooks/usePerformanceMonitoring';
import { Activity, Zap, Clock, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

interface PerformanceDashboardProps {
  pageType?: string;
  className?: string;
}

export function PerformanceDashboard({ pageType = 'dashboard', className }: PerformanceDashboardProps) {
  const {
    summary,
    budgetStatus,
    isMonitoring,
    getPerformanceScore,
    getCoreWebVitals,
  } = usePerformanceMonitoring(pageType);

  const performanceScore = getPerformanceScore();
  const coreWebVitals = getCoreWebVitals();

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 90) return 'default';
    if (score >= 75) return 'secondary';
    return 'destructive';
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good': return 'text-green-600';
      case 'needs-improvement': return 'text-yellow-600';
      case 'poor': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'good': return <CheckCircle className="h-4 w-4" />;
      case 'needs-improvement': return <AlertTriangle className="h-4 w-4" />;
      case 'poor': return <AlertTriangle className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  return (
    <div className={className}>
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="vitals">Core Web Vitals</TabsTrigger>
          <TabsTrigger value="budget">Performance Budget</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Performance Score */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Performance Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <div className={`text-2xl font-bold ${getScoreColor(performanceScore)}`}>
                  {performanceScore}
                </div>
                <Progress value={performanceScore} className="flex-1" />
                <Badge variant={getScoreBadgeVariant(performanceScore)}>
                  {performanceScore >= 90 ? 'Excellent' : 
                   performanceScore >= 75 ? 'Good' : 'Needs Work'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Based on {summary.totalMetrics} metrics collected
              </p>
            </CardContent>
          </Card>

          {/* Metrics Summary */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Good Metrics</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{summary.goodMetrics}</div>
                <p className="text-xs text-muted-foreground">
                  {summary.totalMetrics > 0 ? 
                    Math.round((summary.goodMetrics / summary.totalMetrics) * 100) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Needs Improvement</CardTitle>
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">{summary.needsImprovementMetrics}</div>
                <p className="text-xs text-muted-foreground">
                  {summary.totalMetrics > 0 ? 
                    Math.round((summary.needsImprovementMetrics / summary.totalMetrics) * 100) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Poor Metrics</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{summary.poorMetrics}</div>
                <p className="text-xs text-muted-foreground">
                  {summary.totalMetrics > 0 ? 
                    Math.round((summary.poorMetrics / summary.totalMetrics) * 100) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monitoring Status</CardTitle>
                <Activity className={`h-4 w-4 ${isMonitoring ? 'text-green-600' : 'text-gray-400'}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {isMonitoring ? 'Active' : 'Inactive'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Real-time monitoring
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="vitals" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {coreWebVitals.map(({ name, metric, budget }) => (
              <Card key={name}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{name}</CardTitle>
                  {metric && getRatingIcon(metric.rating)}
                </CardHeader>
                <CardContent>
                  {metric ? (
                    <>
                      <div className={`text-2xl font-bold ${getRatingColor(metric.rating)}`}>
                        {name === 'CLS' ? metric.value.toFixed(3) : Math.round(metric.value)}
                        {name !== 'CLS' && 'ms'}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <Badge variant={metric.rating === 'good' ? 'default' : 
                                      metric.rating === 'needs-improvement' ? 'secondary' : 'destructive'}>
                          {metric.rating.replace('-', ' ')}
                        </Badge>
                        {budget && (
                          <span className="text-xs text-muted-foreground">
                            Budget: {name === 'CLS' ? budget.toFixed(3) : budget}
                            {name !== 'CLS' && 'ms'}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground">No data available</div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Core Web Vitals Explanation</CardTitle>
              <CardDescription>Understanding the key performance metrics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 text-sm">
                <div>
                  <strong>LCP (Largest Contentful Paint):</strong> Time to render the largest content element
                </div>
                <div>
                  <strong>FID (First Input Delay):</strong> Time from first user interaction to browser response
                </div>
                <div>
                  <strong>CLS (Cumulative Layout Shift):</strong> Visual stability of the page during loading
                </div>
                <div>
                  <strong>FCP (First Contentful Paint):</strong> Time to render the first content element
                </div>
                <div>
                  <strong>TTFB (Time to First Byte):</strong> Time from request to first byte of response
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="budget" className="space-y-4">
          {budgetStatus ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {budgetStatus.passed ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                    )}
                    Performance Budget Status
                  </CardTitle>
                  <CardDescription>
                    {budgetStatus.passed ? 
                      'All metrics are within budget limits' : 
                      `${budgetStatus.violations.length} metric(s) exceed budget`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant={budgetStatus.passed ? 'default' : 'destructive'}>
                    {budgetStatus.passed ? 'PASSED' : 'FAILED'}
                  </Badge>
                </CardContent>
              </Card>

              <div className="grid gap-4">
                {Object.entries(budgetStatus.metrics).map(([name, data]) => (
                  <Card key={name}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium uppercase">{name}</CardTitle>
                      {data.passed ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className={`text-lg font-bold ${data.passed ? 'text-green-600' : 'text-red-600'}`}>
                            {name === 'cls' ? data.value.toFixed(3) : Math.round(data.value)}
                            {name !== 'cls' && 'ms'}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Budget: {name === 'cls' ? data.budget.toFixed(3) : data.budget}
                            {name !== 'cls' && 'ms'}
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={data.passed ? 'default' : 'destructive'}>
                            {data.passed ? 'Within Budget' : 'Over Budget'}
                          </Badge>
                          <div className="text-xs text-muted-foreground mt-1">
                            {data.passed ? 
                              `${Math.round(((data.budget - data.value) / data.budget) * 100)}% under` :
                              `${Math.round(((data.value - data.budget) / data.budget) * 100)}% over`}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {budgetStatus.violations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-red-600">Budget Violations</CardTitle>
                    <CardDescription>Metrics that exceed performance budgets</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1 text-sm">
                      {budgetStatus.violations.map((violation, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <AlertTriangle className="h-3 w-3 text-red-600" />
                          {violation}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2" />
                  <p>Collecting performance data...</p>
                  <p className="text-xs">Budget analysis will be available shortly</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}