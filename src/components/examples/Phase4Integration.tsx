'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  Brain, 
  Mail, 
  Smartphone,
  Zap,
  CheckCircle,
  ArrowRight
} from 'lucide-react';

// Import Phase 4 components
import { ConnectionStatus } from '@/components/real-time/ConnectionStatus';
import { RealtimeNotifications } from '@/components/real-time/RealtimeNotifications';
import { AIInsights } from '@/components/analytics/AIInsights';
import { PredictiveCharts } from '@/components/analytics/PredictiveCharts';
import { BulkEmailDialog } from '@/components/bulk-operations/BulkEmailDialog';
import { OfflineManager } from '@/components/pwa/OfflineManager';
import { BulkOperations, useBulkSelection } from '@/components/ui/bulk-operations';

interface Phase4IntegrationProps {
  className?: string;
}

// Mock data for demonstration
const mockStudents = [
  { id: '1', name: 'John Doe', email: 'john@example.com', type: 'student' as const },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', type: 'student' as const },
  { id: '3', name: 'Bob Johnson', email: 'bob@example.com', type: 'student' as const },
];

const mockAnalyticsData = {
  students: mockStudents,
  applications: [],
  fees: [],
  courses: []
};

export function Phase4Integration({ className }: Phase4IntegrationProps) {
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [activeDemo, setActiveDemo] = useState<string>('overview');
  
  // Bulk selection for demonstration
  const bulkSelection = useBulkSelection(mockStudents);

  // Mock bulk email handler
  const handleBulkEmail = async (emailData: any) => {
    console.log('Sending bulk email:', emailData);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
  };

  const features = [
    {
      id: 'realtime',
      title: 'Real-time Updates',
      description: 'Live data synchronization with WebSocket connections',
      icon: Activity,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      status: 'Active'
    },
    {
      id: 'ai-analytics',
      title: 'AI Analytics',
      description: 'Predictive insights and intelligent recommendations',
      icon: Brain,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      status: 'Active'
    },
    {
      id: 'bulk-operations',
      title: 'Bulk Operations',
      description: 'Advanced multi-select actions and bulk email',
      icon: Mail,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      status: 'Active'
    },
    {
      id: 'pwa-features',
      title: 'PWA Features',
      description: 'Offline capabilities and background sync',
      icon: Smartphone,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      status: 'Active'
    }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Phase 4: Advanced Features</h1>
            <p className="text-muted-foreground">
              Comprehensive demonstration of all Phase 4 capabilities
            </p>
          </div>
        </div>
        
        <Badge variant="default" className="flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          All Features Active
        </Badge>
      </div>

      {/* Feature Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => {
          const Icon = feature.icon;
          
          return (
            <Card 
              key={feature.id} 
              className={`cursor-pointer transition-all hover:shadow-md ${
                activeDemo === feature.id ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => setActiveDemo(feature.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-full ${feature.bgColor}`}>
                    <Icon className={`h-5 w-5 ${feature.color}`} />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {feature.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold mb-1">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs value={activeDemo} onValueChange={setActiveDemo} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="realtime">Real-time</TabsTrigger>
          <TabsTrigger value="ai-analytics">AI Analytics</TabsTrigger>
          <TabsTrigger value="bulk-operations">Bulk Ops</TabsTrigger>
          <TabsTrigger value="pwa-features">PWA</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Phase 4 Implementation Summary</CardTitle>
              <CardDescription>
                All advanced features have been successfully implemented and integrated
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Activity className="h-4 w-4 text-blue-600" />
                    Real-time System
                  </h4>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• WebSocket connections with Supabase</li>
                    <li>• Auto-reconnection and error recovery</li>
                    <li>• Live notifications and updates</li>
                    <li>• Connection status monitoring</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Brain className="h-4 w-4 text-purple-600" />
                    AI Analytics
                  </h4>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Predictive insights generation</li>
                    <li>• Confidence scoring and metrics</li>
                    <li>• Interactive visualization charts</li>
                    <li>• Actionable recommendations</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Mail className="h-4 w-4 text-green-600" />
                    Bulk Operations
                  </h4>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Advanced bulk email system</li>
                    <li>• Template management</li>
                    <li>• Email scheduling and preview</li>
                    <li>• Multi-select actions</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-orange-600" />
                    PWA Features
                  </h4>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Advanced offline capabilities</li>
                    <li>• Background sync management</li>
                    <li>• Cache optimization</li>
                    <li>• Storage monitoring</li>
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold">Integration Status</h4>
                    <p className="text-sm text-muted-foreground">
                      All features are fully integrated and production-ready
                    </p>
                  </div>
                  <Badge variant="default" className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    100% Complete
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="realtime" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ConnectionStatus showDetails />
            </div>
            <div>
              <RealtimeNotifications maxNotifications={10} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ai-analytics" className="space-y-6">
          <Tabs defaultValue="insights" className="space-y-4">
            <TabsList>
              <TabsTrigger value="insights">AI Insights</TabsTrigger>
              <TabsTrigger value="predictions">Predictions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="insights">
              <AIInsights data={mockAnalyticsData} />
            </TabsContent>
            
            <TabsContent value="predictions">
              <PredictiveCharts />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="bulk-operations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Operations Demo</CardTitle>
              <CardDescription>
                Demonstration of advanced bulk operations and email functionality
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <BulkOperations
                items={mockStudents}
                selectedItems={bulkSelection.selectedItems}
                onSelectionChange={bulkSelection.setSelectedItems}
                actions={[
                  {
                    id: 'email',
                    label: 'Send Email',
                    icon: Mail,
                    action: () => setEmailDialogOpen(true)
                  }
                ]}
              />

              <div className="pt-4">
                <Button
                  onClick={() => setEmailDialogOpen(true)}
                  disabled={bulkSelection.selectedItems.length === 0}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Open Bulk Email Dialog
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <BulkEmailDialog
            open={emailDialogOpen}
            onOpenChange={setEmailDialogOpen}
            recipients={bulkSelection.selectedItems}
            onSend={handleBulkEmail}
          />
        </TabsContent>

        <TabsContent value="pwa-features" className="space-y-6">
          <OfflineManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}