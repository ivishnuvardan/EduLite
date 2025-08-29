'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  AlertTriangle,
  Lightbulb,
  BarChart3,
  Users,
  DollarSign,
  BookOpen,
  RefreshCw,
  Sparkles,
  ArrowRight,
  CheckCircle,
  XCircle
} from 'lucide-react';
// import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AIInsight {
  id: string;
  type: 'trend' | 'prediction' | 'recommendation' | 'alert' | 'opportunity';
  category: 'enrollment' | 'financial' | 'academic' | 'operational';
  title: string;
  description: string;
  confidence: number; // 0-100
  impact: 'low' | 'medium' | 'high';
  actionable: boolean;
  data?: any;
  timestamp: Date;
}

interface PredictiveMetric {
  metric: string;
  current: number;
  predicted: number;
  change: number;
  changePercent: number;
  confidence: number;
  timeframe: string;
}

interface AIInsightsProps {
  className?: string;
  data?: {
    students: any[];
    applications: any[];
    fees: any[];
    courses: any[];
  };
}

export function AIInsights({ className, data }: AIInsightsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [predictions, setPredictions] = useState<PredictiveMetric[]>([]);

  // Generate AI insights using mock AI analysis
  // In production, this would call your Genkit AI flows
  const generateInsights = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate AI processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock AI insights generation
      const mockInsights: AIInsight[] = [
        {
          id: '1',
          type: 'trend',
          category: 'enrollment',
          title: 'Enrollment Surge Detected',
          description: 'Applications have increased by 35% compared to last month. Consider expanding course capacity.',
          confidence: 87,
          impact: 'high',
          actionable: true,
          timestamp: new Date()
        },
        {
          id: '2',
          type: 'prediction',
          category: 'financial',
          title: 'Revenue Forecast',
          description: 'Based on current trends, expect 12% revenue growth in the next quarter.',
          confidence: 92,
          impact: 'medium',
          actionable: false,
          timestamp: new Date()
        },
        {
          id: '3',
          type: 'recommendation',
          category: 'operational',
          title: 'Optimize Fee Collection',
          description: 'Implement automated reminders to reduce overdue payments by an estimated 25%.',
          confidence: 78,
          impact: 'medium',
          actionable: true,
          timestamp: new Date()
        },
        {
          id: '4',
          type: 'alert',
          category: 'academic',
          title: 'Course Capacity Warning',
          description: 'Computer Science course is at 95% capacity. Consider adding additional sections.',
          confidence: 95,
          impact: 'high',
          actionable: true,
          timestamp: new Date()
        },
        {
          id: '5',
          type: 'opportunity',
          category: 'enrollment',
          title: 'Marketing Opportunity',
          description: 'High conversion rate from social media leads suggests increasing digital marketing budget.',
          confidence: 83,
          impact: 'medium',
          actionable: true,
          timestamp: new Date()
        }
      ];

      const mockPredictions: PredictiveMetric[] = [
        {
          metric: 'New Enrollments',
          current: 145,
          predicted: 167,
          change: 22,
          changePercent: 15.2,
          confidence: 89,
          timeframe: 'Next Month'
        },
        {
          metric: 'Revenue',
          current: 125000,
          predicted: 140000,
          change: 15000,
          changePercent: 12.0,
          confidence: 92,
          timeframe: 'Next Quarter'
        },
        {
          metric: 'Course Completion Rate',
          current: 87,
          predicted: 91,
          change: 4,
          changePercent: 4.6,
          confidence: 76,
          timeframe: 'Next Semester'
        },
        {
          metric: 'Student Satisfaction',
          current: 4.2,
          predicted: 4.5,
          change: 0.3,
          changePercent: 7.1,
          confidence: 81,
          timeframe: 'Next Quarter'
        }
      ];

      setInsights(mockInsights);
      setPredictions(mockPredictions);
      
      toast({
        title: 'AI Insights Generated',
        description: `Generated ${mockInsights.length} insights and ${mockPredictions.length} predictions.`,
      });
    } catch (error) {
      toast({
        title: 'AI Analysis Failed',
        description: 'Failed to generate insights. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Auto-generate insights on component mount
  useEffect(() => {
    if (data && insights.length === 0) {
      generateInsights();
    }
  }, [data]);

  // Get insight icon
  const getInsightIcon = (type: AIInsight['type']) => {
    const icons = {
      trend: TrendingUp,
      prediction: Target,
      recommendation: Lightbulb,
      alert: AlertTriangle,
      opportunity: Sparkles
    };
    return icons[type] || Brain;
  };

  // Get insight color
  const getInsightColor = (type: AIInsight['type'], impact: AIInsight['impact']) => {
    if (type === 'alert') return 'text-red-600 bg-red-50 border-red-200';
    if (impact === 'high') return 'text-blue-600 bg-blue-50 border-blue-200';
    if (impact === 'medium') return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600 bg-green-100';
    if (confidence >= 70) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (user?.role !== 'admin' && user?.role !== 'accountant') {
    return (
      <Alert>
        <Brain className="h-4 w-4" />
        <AlertDescription>
          AI insights are only available to administrators and accountants.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="h-8 w-8 text-primary" />
          <div>
            <h2 className="text-2xl font-bold">AI Insights</h2>
            <p className="text-muted-foreground">
              Intelligent analysis and predictions for your institution
            </p>
          </div>
        </div>
        
        <Button
          onClick={generateInsights}
          disabled={isGenerating}
          className="flex items-center gap-2"
        >
          <RefreshCw className={cn("h-4 w-4", isGenerating && "animate-spin")} />
          {isGenerating ? 'Analyzing...' : 'Refresh Insights'}
        </Button>
      </div>

      <Tabs defaultValue="insights" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="insights">Insights</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
          <TabsTrigger value="recommendations">Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="insights" className="space-y-4">
          {isGenerating ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {insights.map((insight) => {
                const Icon = getInsightIcon(insight.type);
                
                return (
                  <Card key={insight.id} className={cn("border-l-4", getInsightColor(insight.type, insight.impact))}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className={cn("p-2 rounded-full", getInsightColor(insight.type, insight.impact))}>
                          <Icon className="h-5 w-5" />
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold">{insight.title}</h3>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {insight.category}
                              </Badge>
                              <Badge 
                                variant="secondary" 
                                className={cn("text-xs", getConfidenceColor(insight.confidence))}
                              >
                                {insight.confidence}% confidence
                              </Badge>
                            </div>
                          </div>
                          
                          <p className="text-muted-foreground mb-3">
                            {insight.description}
                          </p>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant={insight.impact === 'high' ? 'destructive' : insight.impact === 'medium' ? 'default' : 'secondary'}>
                                {insight.impact} impact
                              </Badge>
                              <Badge variant="outline">
                                {insight.type}
                              </Badge>
                            </div>
                            
                            {insight.actionable && (
                              <Button variant="outline" size="sm">
                                Take Action
                                <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="predictions" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {predictions.map((prediction, index) => (
              <Card key={index}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center justify-between">
                    {prediction.metric}
                    <Badge 
                      variant="secondary" 
                      className={cn("text-xs", getConfidenceColor(prediction.confidence))}
                    >
                      {prediction.confidence}%
                    </Badge>
                  </CardTitle>
                  <CardDescription>{prediction.timeframe}</CardDescription>
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Current</span>
                      <span className="font-semibold">
                        {typeof prediction.current === 'number' && prediction.current > 1000 
                          ? `₹${prediction.current.toLocaleString()}` 
                          : prediction.current}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Predicted</span>
                      <span className="font-semibold text-primary">
                        {typeof prediction.predicted === 'number' && prediction.predicted > 1000 
                          ? `₹${prediction.predicted.toLocaleString()}` 
                          : prediction.predicted}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-sm font-medium">Change</span>
                      <div className="flex items-center gap-2">
                        {prediction.changePercent > 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-600" />
                        )}
                        <span className={cn(
                          "font-semibold",
                          prediction.changePercent > 0 ? "text-green-600" : "text-red-600"
                        )}>
                          {prediction.changePercent > 0 ? '+' : ''}{prediction.changePercent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <div className="space-y-4">
            {insights.filter(insight => insight.actionable).map((insight) => {
              const Icon = getInsightIcon(insight.type);
              
              return (
                <Card key={insight.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="p-2 rounded-full bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold">{insight.title}</h3>
                          <Badge variant={insight.impact === 'high' ? 'destructive' : 'default'}>
                            {insight.impact} priority
                          </Badge>
                        </div>
                        
                        <p className="text-muted-foreground mb-4">
                          {insight.description}
                        </p>
                        
                        <div className="flex items-center gap-2">
                          <Button size="sm">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Implement
                          </Button>
                          <Button variant="outline" size="sm">
                            <XCircle className="h-3 w-3 mr-1" />
                            Dismiss
                          </Button>
                          <Button variant="ghost" size="sm">
                            Learn More
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}