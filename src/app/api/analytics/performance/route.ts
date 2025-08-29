/**
 * Performance Analytics API
 * Collects and stores performance metrics
 */

import { NextRequest, NextResponse } from 'next/server';

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const metric: PerformanceMetric = await request.json();
    
    // Validate metric data
    if (!metric.name || typeof metric.value !== 'number' || !metric.timestamp) {
      return NextResponse.json(
        { error: 'Invalid metric data' },
        { status: 400 }
      );
    }

    // Log the metric (in production, you'd store in analytics database)
    console.log('Performance Metric:', {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      url: metric.url,
      userId: metric.userId,
      timestamp: new Date(metric.timestamp).toISOString(),
    });

    // In production, you would:
    // 1. Store metric in time-series database
    // 2. Update real-time dashboards
    // 3. Calculate aggregations
    // 4. Trigger alerts if thresholds exceeded

    // Example: Send to analytics service
    if (process.env.NODE_ENV === 'production') {
      await sendToAnalyticsService(metric);
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Performance metric recorded' 
    });

  } catch (error) {
    console.error('Failed to record performance metric:', error);
    return NextResponse.json(
      { error: 'Failed to record metric' },
      { status: 500 }
    );
  }
}

async function sendToAnalyticsService(metric: PerformanceMetric) {
  try {
    // Example: Send to Google Analytics 4
    if (process.env.GA_MEASUREMENT_ID) {
      await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${process.env.GA_MEASUREMENT_ID}&api_secret=${process.env.GA_API_SECRET}`, {
        method: 'POST',
        body: JSON.stringify({
          client_id: metric.userId || 'anonymous',
          events: [{
            name: 'web_vitals',
            params: {
              metric_name: metric.name,
              metric_value: metric.value,
              metric_rating: metric.rating,
              page_location: metric.url,
            }
          }]
        })
      });
    }

    // Example: Send to custom analytics endpoint
    const analyticsEndpoint = process.env.ANALYTICS_ENDPOINT;
    if (analyticsEndpoint) {
      await fetch(analyticsEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.ANALYTICS_API_KEY}`,
        },
        body: JSON.stringify({
          event: 'performance_metric',
          properties: {
            metric_name: metric.name,
            metric_value: metric.value,
            metric_rating: metric.rating,
            page_url: metric.url,
            user_id: metric.userId,
            timestamp: metric.timestamp,
          },
        }),
      });
    }
  } catch (error) {
    console.error('Failed to send metric to analytics service:', error);
  }
}