'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Brain,
  Calendar,
  Users,
  DollarSign,
  BookOpen,
  GraduationCap,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, addMonths, startOfMonth } from 'date-fns';

interface PredictiveChartsProps {
  className?: string;
  data?: {
    historical: any[];
    predictions: any[];
  };
}

// Mock data generation for predictive analytics
const generateMockData = () => {
  const months = [];
  const currentDate = new Date();
  
  // Generate 12 months of historical data
  for (let i = -12; i < 0; i++) {
    const date = addMonths(currentDate, i);
    months.push({
      month: format(date, 'MMM yyyy'),
      date: date,
      enrollments: Math.floor(Math.random() * 50) + 100 + (i * 2), // Slight upward trend
      revenue: Math.floor(Math.random() * 20000) + 80000 + (i * 1000),
      applications: Math.floor(Math.random() * 30) + 80 + (i * 1.5),
      completionRate: Math.floor(Math.random() * 10) + 85,
      satisfaction: (Math.random() * 0.5) + 4.0,
      type: 'historical'
    });
  }
  
  // Generate 6 months of predicted data
  for (let i = 0; i < 6; i++) {
    const date = addMonths(currentDate, i);
    const lastHistorical: any = months[months.length - 1] || {
      enrollments: 50,
      revenue: 25000,
      applications: 75,
      completionRate: 85,
      satisfaction: 4.2
    };
    
    months.push({
      month: format(date, 'MMM yyyy'),
      date: date,
      enrollments: lastHistorical.enrollments + Math.floor(Math.random() * 20) + 5,
      revenue: lastHistorical.revenue + Math.floor(Math.random() * 10000) + 2000,
      applications: lastHistorical.applications + Math.floor(Math.random() * 15) + 3,
      completionRate: Math.min(95, lastHistorical.completionRate + Math.floor(Math.random() * 5)),
      satisfaction: Math.min(5.0, lastHistorical.satisfaction + (Math.random() * 0.2)),
      type: 'predicted',
      confidence: Math.floor(Math.random() * 20) + 75 // 75-95% confidence
    });
  }
  
  return months;
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export function PredictiveCharts({ className, data }: PredictiveChartsProps) {
  const [selectedMetric, setSelectedMetric] = useState('enrollments');
  const [timeRange, setTimeRange] = useState('12months');
  
  const chartData = useMemo(() => generateMockData(), []);
  
  const filteredData = useMemo(() => {
    const months = timeRange === '6months' ? 6 : 12;
    return chartData.slice(-months - 6); // Include predictions
  }, [chartData, timeRange]);

  const historicalData = filteredData.filter(d => d.type === 'historical');
  const predictedData = filteredData.filter(d => d.type === 'predicted');
  
  // Calculate trend metrics
  const trendMetrics = useMemo(() => {
    const metrics = ['enrollments', 'revenue', 'applications', 'completionRate'];
    
    return metrics.map(metric => {
      const historical = historicalData.map(d => (d as any)[metric]);
      const predicted = predictedData.map(d => (d as any)[metric]);
      
      const historicalAvg = historical.reduce((a, b) => a + b, 0) / historical.length;
      const predictedAvg = predicted.reduce((a, b) => a + b, 0) / predicted.length;
      const change = ((predictedAvg - historicalAvg) / historicalAvg) * 100;
      
      return {
        metric,
        historical: historicalAvg,
        predicted: predictedAvg,
        change,
        trend: change > 0 ? 'up' : 'down'
      };
    });
  }, [historicalData, predictedData]);

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isPredicted = data.type === 'predicted';
      
      return (
        <div className="bg-background border rounded-lg shadow-lg p-3">
          <p className="font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}: {entry.value}</span>
              {isPredicted && (
                <Badge variant="secondary" className="text-xs">
                  {data.confidence}% confidence
                </Badge>
              )}
            </div>
          ))}
          {isPredicted && (
            <Badge variant="outline" className="text-xs mt-1">
              Predicted
            </Badge>
          )}
        </div>
      );
    }
    return null;
  };

  // Enrollment prediction chart
  const EnrollmentChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={filteredData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        
        {/* Historical data */}
        <Area
          type="monotone"
          dataKey="enrollments"
          stroke="#8884d8"
          fill="#8884d8"
          fillOpacity={0.6}
          name="Historical Enrollments"
          connectNulls={false}
        />
        
        {/* Predicted data */}
        <Area
          type="monotone"
          dataKey="enrollments"
          stroke="#82ca9d"
          fill="#82ca9d"
          fillOpacity={0.3}
          strokeDasharray="5 5"
          name="Predicted Enrollments"
          connectNulls={false}
        />
        
        {/* Reference line to separate historical from predicted */}
        <ReferenceLine 
          x={historicalData[historicalData.length - 1]?.month} 
          stroke="#666" 
          strokeDasharray="2 2" 
        />
      </AreaChart>
    </ResponsiveContainer>
  );

  // Revenue prediction chart
  const RevenueChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={filteredData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="#8884d8"
          strokeWidth={2}
          name="Historical Revenue"
          connectNulls={false}
        />
        
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="#82ca9d"
          strokeWidth={2}
          strokeDasharray="5 5"
          name="Predicted Revenue"
          connectNulls={false}
        />
        
        <ReferenceLine 
          x={historicalData[historicalData.length - 1]?.month} 
          stroke="#666" 
          strokeDasharray="2 2" 
        />
      </LineChart>
    </ResponsiveContainer>
  );

  // Applications trend chart
  const ApplicationsChart = () => (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={filteredData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        
        <Bar
          dataKey="applications"
          fill="#8884d8"
          name="Historical Applications"
        />
        
        <Bar
          dataKey="applications"
          fill="#82ca9d"
          name="Predicted Applications"
          opacity={0.7}
        />
      </BarChart>
    </ResponsiveContainer>
  );

  // Confidence distribution chart
  const ConfidenceChart = () => {
    const confidenceData = predictedData.map(d => ({
      month: d.month,
      confidence: d.confidence,
      metric: (d as any)[selectedMetric]
    }));

    return (
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart data={confidenceData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis dataKey="confidence" domain={[70, 100]} />
          <Tooltip 
            formatter={(value, name) => [
              `${value}${name === 'confidence' ? '%' : ''}`, 
              name === 'confidence' ? 'Confidence' : 'Value'
            ]}
          />
          <Scatter dataKey="confidence" fill="#8884d8" />
        </ScatterChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Target className="h-8 w-8 text-primary" />
          <div>
            <h2 className="text-2xl font-bold">Predictive Analytics</h2>
            <p className="text-muted-foreground">
              AI-powered forecasts and trend analysis
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="6months">6 Months</SelectItem>
              <SelectItem value="12months">12 Months</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Trend Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {trendMetrics.map((metric) => {
          const Icon = {
            enrollments: Users,
            revenue: DollarSign,
            applications: BookOpen,
            completionRate: GraduationCap
          }[metric.metric] || TrendingUp;

          return (
            <Card key={metric.metric}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium capitalize">
                  {metric.metric.replace(/([A-Z])/g, ' $1').trim()}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">
                    {metric.metric === 'revenue' 
                      ? `₹${Math.round(metric.predicted).toLocaleString()}`
                      : Math.round(metric.predicted)
                    }
                  </div>
                  <div className="flex items-center gap-1">
                    {metric.trend === 'up' ? (
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    )}
                    <span className={cn(
                      "text-sm font-medium",
                      metric.trend === 'up' ? "text-green-600" : "text-red-600"
                    )}>
                      {Math.abs(metric.change).toFixed(1)}%
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Predicted vs historical average
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="enrollments" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="confidence">Confidence</TabsTrigger>
        </TabsList>

        <TabsContent value="enrollments">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Enrollment Predictions
                <Badge variant="outline" className="ml-auto">
                  <Brain className="h-3 w-3 mr-1" />
                  AI Powered
                </Badge>
              </CardTitle>
              <CardDescription>
                Predicted student enrollment trends based on historical data and market analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EnrollmentChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Revenue Forecasting
                <Badge variant="outline" className="ml-auto">
                  <Brain className="h-3 w-3 mr-1" />
                  AI Powered
                </Badge>
              </CardTitle>
              <CardDescription>
                Revenue predictions based on enrollment trends and fee collection patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="applications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Application Trends
                <Badge variant="outline" className="ml-auto">
                  <Brain className="h-3 w-3 mr-1" />
                  AI Powered
                </Badge>
              </CardTitle>
              <CardDescription>
                Application volume predictions to help with capacity planning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicationsChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="confidence">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Prediction Confidence
                <Badge variant="outline" className="ml-auto">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Accuracy Metrics
                </Badge>
              </CardTitle>
              <CardDescription>
                Confidence levels for AI predictions across different time periods
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ConfidenceChart />
              
              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-2">Confidence Interpretation</h4>
                <div className="grid gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full" />
                    <span>90-100%: High confidence - Reliable predictions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                    <span>80-89%: Medium confidence - Generally reliable</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full" />
                    <span>70-79%: Lower confidence - Use with caution</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}