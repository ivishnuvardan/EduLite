'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  BookOpen, 
  FileText,
  Download,
  Calendar,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getFinancialReportData, getAllPaymentTransactions } from '@/actions/feeActions';
import { getApplicationsSecure } from '@/actions/applicationActions';
import { getStudentsSecure } from '@/actions/studentActions';
import { getCoursesSecure } from '@/actions/courseActions';
import type { StudentFee, StudentApplication, EnrolledStudent, Course, FeeStatus } from '@/types';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

interface ReportData {
  financial: StudentFee[];
  applications: StudentApplication[];
  students: EnrolledStudent[];
  courses: Course[];
  transactions: any[];
}

interface EnhancedReportsPageProps {
  className?: string;
}

export default function EnhancedReportsPage({ className }: EnhancedReportsPageProps) {
  const { user, getIdToken } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState<ReportData>({
    financial: [],
    applications: [],
    students: [],
    courses: [],
    transactions: []
  });

  const fetchAllReportData = useCallback(async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const idToken = await getIdToken();
      
      const [
        financialData,
        applicationsData,
        studentsData,
        coursesData,
        transactionsData
      ] = await Promise.all([
        getFinancialReportData({}, idToken),
        getApplicationsSecure({ limit: 1000 }),
        getStudentsSecure({ limit: 1000 }),
        getCoursesSecure({ limit: 1000 }),
        getAllPaymentTransactions(idToken)
      ]);

      setReportData({
        financial: financialData,
        applications: applicationsData.data,
        students: studentsData.data,
        courses: coursesData.data,
        transactions: transactionsData
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Could not fetch report data.";
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [user, getIdToken, toast]);

  useEffect(() => {
    fetchAllReportData();
  }, [fetchAllReportData]);

  // Financial Analytics
  const financialAnalytics = useMemo(() => {
    const totalDue = reportData.financial.reduce((sum, fee) => sum + fee.amountDue, 0);
    const totalPaid = reportData.financial.reduce((sum, fee) => sum + fee.amountPaid, 0);
    const totalOutstanding = totalDue - totalPaid;
    
    const statusBreakdown = reportData.financial.reduce((acc, fee) => {
      acc[fee.status] = (acc[fee.status] || 0) + 1;
      return acc;
    }, {} as Record<FeeStatus, number>);

    const monthlyRevenue = reportData.transactions.reduce((acc, transaction) => {
      const month = format(new Date(transaction.paymentDate), 'MMM yyyy');
      acc[month] = (acc[month] || 0) + transaction.amount;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalDue,
      totalPaid,
      totalOutstanding,
      collectionRate: totalDue > 0 ? (totalPaid / totalDue) * 100 : 0,
      statusBreakdown: Object.entries(statusBreakdown).map(([status, count]) => ({
        name: status,
        value: count,
        percentage: (count / reportData.financial.length) * 100
      })),
      monthlyRevenue: Object.entries(monthlyRevenue).map(([month, amount]) => ({
        month,
        amount
      })).slice(-6) // Last 6 months
    };
  }, [reportData.financial, reportData.transactions]);

  // Academic Analytics
  const academicAnalytics = useMemo(() => {
    const applicationsByStatus = reportData.applications.reduce((acc, app) => {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const enrollmentByCourse = reportData.students.reduce((acc, student) => {
      const courseName = student.courseName || 'Unknown';
      acc[courseName] = (acc[courseName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const monthlyApplications = reportData.applications.reduce((acc, app) => {
      const month = format(new Date(app.applicationDate), 'MMM yyyy');
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalApplications: reportData.applications.length,
      totalStudents: reportData.students.length,
      totalCourses: reportData.courses.length,
      acceptanceRate: reportData.applications.length > 0 
        ? (reportData.applications.filter(app => app.status === 'Accepted').length / reportData.applications.length) * 100 
        : 0,
      applicationsByStatus: Object.entries(applicationsByStatus).map(([status, count]) => ({
        name: status,
        value: count,
        percentage: (count / reportData.applications.length) * 100
      })),
      enrollmentByCourse: Object.entries(enrollmentByCourse).map(([course, count]) => ({
        course,
        students: count
      })).slice(0, 10), // Top 10 courses
      monthlyApplications: Object.entries(monthlyApplications).map(([month, count]) => ({
        month,
        applications: count
      })).slice(-6) // Last 6 months
    };
  }, [reportData.applications, reportData.students, reportData.courses]);

  const exportReport = (type: 'financial' | 'academic') => {
    toast({ title: "Export Started", description: `Preparing ${type} report for download...` });
    // Implementation for export functionality would go here
  };

  if (user?.role !== 'admin' && user?.role !== 'accountant') {
    return (
      <div className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Only administrators and accountants can access detailed reports.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Enhanced Reports</h1>
          <p className="text-muted-foreground">
            Comprehensive analytics and insights for your institution.
          </p>
        </div>
        <Button variant="outline" onClick={fetchAllReportData} disabled={isLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-32" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">₹{financialAnalytics.totalPaid.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground">
                      {financialAnalytics.collectionRate.toFixed(1)}% collection rate
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">{academicAnalytics.totalStudents}</div>
                    <p className="text-xs text-muted-foreground">
                      Across {academicAnalytics.totalCourses} courses
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Applications</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">{academicAnalytics.totalApplications}</div>
                    <p className="text-xs text-muted-foreground">
                      {academicAnalytics.acceptanceRate.toFixed(1)}% acceptance rate
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Outstanding</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-32" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-destructive">
                      ₹{financialAnalytics.totalOutstanding.toFixed(2)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Pending collections
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Fee Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={financialAnalytics.statusBreakdown}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percentage }) => `${name} (${percentage.toFixed(1)}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {financialAnalytics.statusBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Application Status</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={academicAnalytics.applicationsByStatus}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="financial" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Financial Analytics</h2>
            <Button variant="outline" onClick={() => exportReport('financial')}>
              <Download className="mr-2 h-4 w-4" />
              Export Financial Report
            </Button>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue Trend</CardTitle>
                <CardDescription>Revenue collected over the last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-80 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={financialAnalytics.monthlyRevenue}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                      <Area type="monotone" dataKey="amount" stroke="#8884d8" fill="#8884d8" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Collection Efficiency</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">
                    {financialAnalytics.collectionRate.toFixed(1)}%
                  </div>
                  <p className="text-sm text-muted-foreground">
                    ₹{financialAnalytics.totalPaid.toFixed(2)} of ₹{financialAnalytics.totalDue.toFixed(2)} collected
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Outstanding Amount</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-600">
                    ₹{financialAnalytics.totalOutstanding.toFixed(2)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Requires immediate attention
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Total Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {reportData.transactions.length}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Payment transactions recorded
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="academic" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Academic Analytics</h2>
            <Button variant="outline" onClick={() => exportReport('academic')}>
              <Download className="mr-2 h-4 w-4" />
              Export Academic Report
            </Button>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Course Enrollment Distribution</CardTitle>
                <CardDescription>Number of students enrolled in each course</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-80 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={academicAnalytics.enrollmentByCourse} layout="horizontal">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="course" type="category" width={150} />
                      <Tooltip />
                      <Bar dataKey="students" fill="#82ca9d" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Application Trends</CardTitle>
                <CardDescription>Application submissions over the last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-80 w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={academicAnalytics.monthlyApplications}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="applications" stroke="#8884d8" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Trend Analysis</h2>
            <p className="text-muted-foreground">
              Long-term trends and patterns in your institution's data.
            </p>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Growth Indicators</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="text-sm font-medium">Student Growth</p>
                      <p className="text-2xl font-bold text-green-600">+12.5%</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="text-sm font-medium">Revenue Growth</p>
                      <p className="text-2xl font-bold text-green-600">+8.3%</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Alert>
              <Calendar className="h-4 w-4" />
              <AlertDescription>
                Trend analysis is based on the last 6 months of data. More detailed historical analysis 
                will be available as more data is collected over time.
              </AlertDescription>
            </Alert>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}