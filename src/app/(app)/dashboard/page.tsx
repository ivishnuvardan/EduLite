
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
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'info':
        return <Clock className="h-5 w-5 text-blue-500" />;
      default:
        return <Activity className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'border-l-green-500 bg-green-50/50 dark:bg-green-950/20';
      case 'warning':
        return 'border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20';
      case 'info':
        return 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20';
      default:
        return 'border-l-gray-500 bg-gray-50/50 dark:bg-gray-950/20';
    }
  };

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-violet-50 to-violet-100 dark:from-violet-950/50 dark:to-violet-900/50">
      <CardHeader className="pb-6">
        <CardTitle className="flex items-center gap-3 text-violet-700 dark:text-violet-300">
          <div className="p-2 bg-violet-500/10 rounded-full">
            <Activity className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          </div>
          Recent Activity
        </CardTitle>
        <CardDescription className="text-violet-600/70 dark:text-violet-400/70">Latest system activities and updates</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className={`flex items-start gap-4 p-4 rounded-xl border-l-4 transition-all duration-200 hover:shadow-sm ${getStatusColor(activity.status)}`}>
              <div className="flex-shrink-0 mt-0.5">
                {getStatusIcon(activity.status)}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm font-semibold text-violet-900 dark:text-violet-100 leading-relaxed">
                  {activity.message}
                </p>
                <p className="text-xs text-violet-600/60 dark:text-violet-400/60 font-medium">
                  {activity.time}
                </p>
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
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-950/50 dark:to-indigo-900/50">
      <CardHeader className="pb-6">
        <CardTitle className="flex items-center gap-3 text-indigo-700 dark:text-indigo-300">
          <div className="p-2 bg-indigo-500/10 rounded-full">
            <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          Monthly Revenue
        </CardTitle>
        <CardDescription className="text-indigo-600/70 dark:text-indigo-400/70">Revenue vs Target (Last 6 months)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-5">
          {monthlyData.map((data, index) => {
            const percentage = (data.revenue / data.target) * 100;
            const isAboveTarget = data.revenue >= data.target;
            return (
              <div key={data.month} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-100 w-10">{data.month}</span>
                  <div className="flex items-center gap-3 flex-1 ml-4">
                    <div className="flex-1 bg-indigo-200/50 dark:bg-indigo-800/50 rounded-full h-3">
                      <div
                        className={`rounded-full h-3 transition-all duration-700 ${
                          isAboveTarget ? 'bg-green-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                    <div className="text-right min-w-[120px]">
                      <div className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                        ₹{data.revenue.toLocaleString()}
                      </div>
                      <div className="text-xs text-indigo-600/70 dark:text-indigo-400/70">
                        of ₹{data.target.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
                {percentage > 100 && (
                  <div className="text-xs text-green-600 dark:text-green-400 font-medium ml-10">
                    +{((data.revenue - data.target) / data.target * 100).toFixed(1)}% above target
                  </div>
                )}
              </div>
            );
          })}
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
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/50 dark:to-emerald-900/50">
      <CardHeader className="pb-6">
        <CardTitle className="flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
          <div className="p-2 bg-emerald-500/10 rounded-full">
            <PieChart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          Course Enrollment
        </CardTitle>
        <CardDescription className="text-emerald-600/70 dark:text-emerald-400/70">Current enrollment status by course</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {courseData.map((course, index) => {
            const percentage = (course.enrolled / course.capacity) * 100;
            const available = course.capacity - course.enrolled;
            return (
              <div key={course.name} className="space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-emerald-900 dark:text-emerald-100 text-sm">
                      {course.name}
                    </div>
                    <div className="text-xs text-emerald-600/70 dark:text-emerald-400/70">
                      {available} spots available
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                      {course.enrolled}/{course.capacity}
                    </div>
                    <div className="text-xs text-emerald-600/70 dark:text-emerald-400/70">
                      {percentage.toFixed(1)}% filled
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <div className="w-full bg-emerald-200/50 dark:bg-emerald-800/50 rounded-full h-3">
                    <div
                      className={`rounded-full h-3 transition-all duration-700 ${
                        percentage > 90 ? 'bg-red-500' :
                        percentage > 75 ? 'bg-yellow-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  {percentage > 90 && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                  )}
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
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-foreground">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground text-base lg:text-lg">
              Comprehensive overview of your institution's performance and metrics.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="px-4 py-2 text-sm">
              <Calendar className="h-4 w-4 mr-2" />
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </Badge>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/50 dark:to-blue-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-blue-700 dark:text-blue-300">Total Students</CardTitle>
              <div className="p-2 bg-blue-500/10 rounded-full">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl lg:text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <AnimatedCounter end={students.length} duration={1500} />
                )}
              </div>
              <p className="text-xs text-blue-600/70 dark:text-blue-400/70 font-medium">
                +{newApplicationsThisMonth} this month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/50 dark:to-green-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-green-700 dark:text-green-300">Total Revenue</CardTitle>
              <div className="p-2 bg-green-500/10 rounded-full">
                <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl lg:text-3xl font-bold text-green-900 dark:text-green-100 mb-1">
                {isLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `₹${totalRevenue.toLocaleString()}`
                )}
              </div>
              <p className="text-xs text-green-600/70 dark:text-green-400/70 font-medium flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                +12% from last month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950/50 dark:to-orange-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-orange-700 dark:text-orange-300">Pending Fees</CardTitle>
              <div className="p-2 bg-orange-500/10 rounded-full">
                <AlertCircle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl lg:text-3xl font-bold text-orange-900 dark:text-orange-100 mb-1">
                {isLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  `₹${totalPendingAmount.toLocaleString()}`
                )}
              </div>
              <p className="text-xs text-orange-600/70 dark:text-orange-400/70 font-medium">
                {pendingFees.length} outstanding payments
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/50 dark:to-purple-900/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-purple-700 dark:text-purple-300">Qualified Leads</CardTitle>
              <div className="p-2 bg-purple-500/10 rounded-full">
                <UserCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl lg:text-3xl font-bold text-purple-900 dark:text-purple-100 mb-1">
                {isLoading ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <AnimatedCounter end={qualifiedLeads} duration={1500} />
                )}
              </div>
              <p className="text-xs text-purple-600/70 dark:text-purple-400/70 font-medium">
                Ready for enrollment
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Activity Section */}
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-2">
          <RevenueChart />
          <CourseEnrollmentChart />
        </div>

        {/* Activity Feed and Quick Stats */}
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ActivityFeed />
          </div>

          {/* Quick Stats */}
          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-0 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950/50 dark:to-slate-900/50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <div className="p-2 bg-slate-500/10 rounded-full">
                  <FileText className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </div>
                Quick Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex justify-between items-center py-2 px-3 rounded-lg bg-white/50 dark:bg-slate-800/50">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Active Courses</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{courses.length}</span>
              </div>
              <div className="flex justify-between items-center py-2 px-3 rounded-lg bg-white/50 dark:bg-slate-800/50">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Academic Years</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{academicYears.length}</span>
              </div>
              <div className="flex justify-between items-center py-2 px-3 rounded-lg bg-white/50 dark:bg-slate-800/50">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Applications</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{applications.length}</span>
              </div>
              <div className="flex justify-between items-center py-2 px-3 rounded-lg bg-white/50 dark:bg-slate-800/50">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Conversion Rate</span>
                <span className="font-bold text-green-600 dark:text-green-400">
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
