
'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Users,
  UserCheck,
  DollarSign,
  TrendingUp,
  Calendar,
  FileText,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  BarChart3,
  PieChart,
  TrendingDown
} from 'lucide-react';
import { useFilteredLeads } from '@/hooks/useLeads';
import { useApplications } from '@/hooks/useApplications';
import { useStudents } from '@/hooks/useStudents';
import { useFinancialReports } from '@/hooks/useFees';
import { useCourses } from '@/hooks/useCourses';
import { useAcademicYears } from '@/hooks/useAcademicYears';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Activity Feed Component
function ActivityFeed() {
  const activities = [
    { id: 1, type: 'application', message: 'New application received from John Doe', time: '2 minutes ago', status: 'success' },
    { id: 2, type: 'payment', message: 'Payment received from Jane Smith - ₹25,000', time: '15 minutes ago', status: 'success' },
    { id: 3, type: 'lead', message: 'Lead status updated: Michael Johnson → Qualified', time: '1 hour ago', status: 'info' },
    { id: 4, type: 'enrollment', message: 'New student enrolled: Sarah Wilson', time: '2 hours ago', status: 'success' },
    { id: 5, type: 'fee', message: 'Fee reminder sent to 5 students', time: '3 hours ago', status: 'info' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'info':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Recent Activity
        </CardTitle>
        <CardDescription>Latest system activities and updates</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              {getStatusIcon(activity.status)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{activity.message}</p>
                <p className="text-xs text-muted-foreground">{activity.time}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Revenue Chart Component
function RevenueChart() {
  const monthlyData = [
    { month: 'Jan', revenue: 125000, target: 150000 },
    { month: 'Feb', revenue: 145000, target: 150000 },
    { month: 'Mar', revenue: 138000, target: 150000 },
    { month: 'Apr', revenue: 162000, target: 150000 },
    { month: 'May', revenue: 158000, target: 150000 },
    { month: 'Jun', revenue: 175000, target: 150000 },
  ];

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Monthly Revenue
        </CardTitle>
        <CardDescription>Revenue vs Target (Last 6 months)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {monthlyData.map((data, index) => (
            <div key={data.month} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium w-8">{data.month}</span>
                <div className="flex-1 bg-muted rounded-full h-2">
                  <div
                    className="bg-primary rounded-full h-2 transition-all duration-500"
                    style={{ width: `${(data.revenue / 200000) * 100}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">₹{data.revenue.toLocaleString()}</span>
                <span className="text-muted-foreground">/ ₹{data.target.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Course Enrollment Chart
function CourseEnrollmentChart() {
  const courseData = [
    { name: 'B.Tech CSE', enrolled: 45, capacity: 60 },
    { name: 'B.Tech ECE', enrolled: 38, capacity: 50 },
    { name: 'B.Tech ME', enrolled: 32, capacity: 45 },
    { name: 'MBA', enrolled: 28, capacity: 40 },
    { name: 'MCA', enrolled: 35, capacity: 50 },
  ];

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5" />
          Course Enrollment
        </CardTitle>
        <CardDescription>Current enrollment status by course</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {courseData.map((course, index) => {
            const percentage = (course.enrolled / course.capacity) * 100;
            return (
              <div key={course.name} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{course.name}</span>
                  <span className="text-muted-foreground">
                    {course.enrolled}/{course.capacity} ({percentage.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className={`rounded-full h-2 transition-all duration-500 ${
                      percentage > 90 ? 'bg-red-500' :
                      percentage > 75 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  // Fetch data using existing hooks
  const { leads: allLeads } = useFilteredLeads('all');
  const { data: applications = [] } = useApplications();
  const { data: students = [] } = useStudents();
  const { data: fees = [] } = useFinancialReports();
  const { data: courses = [] } = useCourses();
  const { data: academicYears = [] } = useAcademicYears();

  // Calculate metrics
  const totalRevenue = fees.reduce((sum: number, fee: any) => sum + (fee.amountPaid || 0), 0);
  const pendingFees = fees.filter((fee: any) => fee.status === 'Pending' || fee.status === 'Partially Paid');
  const totalPendingAmount = pendingFees.reduce((sum: number, fee: any) => sum + ((fee.amountDue || 0) - (fee.amountPaid || 0)), 0);
  const qualifiedLeads = allLeads.filter(lead => lead.status === 'Qualified').length;
  const newApplicationsThisMonth = applications.filter(app => {
    const appDate = new Date(app.applicationDate);
    const now = new Date();
    return appDate.getMonth() === now.getMonth() && appDate.getFullYear() === now.getFullYear();
  }).length;

  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  // Redirect non-admin users
  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/leads');
    }
  }, [user, router]);

  if (user && user.role !== 'admin') {
    return (
      <div className="space-y-6 text-center py-10">
        <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="text-2xl font-headline font-bold text-primary">Access Denied</h1>
        <p className="text-muted-foreground">This page is for administrators only.</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold tracking-tight text-primary">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground">
              Comprehensive overview of your institution's performance and metrics.
            </p>
          </div>
          <Badge variant="secondary" className="px-3 py-1">
            <Calendar className="h-4 w-4 mr-1" />
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Badge>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-16" />
                ) : (
                  <AnimatedCounter end={students.length} duration={1500} />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                +{newApplicationsThisMonth} this month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  `₹${totalRevenue.toLocaleString()}`
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                <TrendingUp className="h-3 w-3 inline mr-1" />
                +12% from last month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Fees</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  `₹${totalPendingAmount.toLocaleString()}`
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {pendingFees.length} outstanding payments
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Qualified Leads</CardTitle>
              <UserCheck className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <AnimatedCounter end={qualifiedLeads} duration={1500} />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Ready for enrollment
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Activity Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          <RevenueChart />
          <CourseEnrollmentChart />
        </div>

        {/* Activity Feed */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ActivityFeed />
          </div>

          {/* Quick Stats */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Quick Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Active Courses</span>
                <span className="font-medium">{courses.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Academic Years</span>
                <span className="font-medium">{academicYears.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Applications</span>
                <span className="font-medium">{applications.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Conversion Rate</span>
                <span className="font-medium text-green-600">
                  {applications.length > 0 ? ((students.length / applications.length) * 100).toFixed(1) : 0}%
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ErrorBoundary>
  );
}
