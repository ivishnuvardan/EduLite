'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LeadTable } from '@/components/dashboard/LeadTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { PlusCircle, Download, Users, UserCheck, Filter, Shield } from 'lucide-react';
import { LeadDialog } from '@/components/leads/LeadDialog';
import { useFilteredLeads, useCreateLead } from '@/hooks/useLeads';
import { useCourses } from '@/hooks/useCourses';
import type { Lead } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
// Removed lazy component import
import { ErrorBoundary } from '@/components/ErrorBoundary';
// Removed lightweight components
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { EnhancedButton } from '@/components/ui/enhanced-button';
import { LoadingOverlay } from '@/components/ui/loading-states';

const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Qualified', 'Lost'];

export default function LeadsPage() {
  const [isLeadDialogOpen, setIsLeadDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<Lead['status'] | 'all'>('all');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const router = useRouter();

  // Use React Query hooks for data fetching
  const { leads, isLoading, totalCount } = useFilteredLeads(filterStatus);
  const { data: courses = [], isLoading: isLoadingCourses } = useCourses();
  const createLeadMutation = useCreateLead();

  // Real-time updates removed

  // Removed preloading

  // Role-based access control - redirect students away from admin dashboard
  React.useEffect(() => {
    if (user && user.role === 'student') {
      router.push('/my-courses');
      return;
    }
  }, [user, router]);

  const handleCreateLead = async (leadData: Omit<Lead, 'id' | 'inquiryDate' | 'status'>) => {
    try {
      await createLeadMutation.mutateAsync(leadData);
      setIsLeadDialogOpen(false);
    } catch (error) {
      // Error handling is done in the mutation hook
      console.error("Error creating lead:", error);
    }
  };

  const exportLeadsToCSV = async () => {
    if (leads.length === 0) {
        toast({ title: "No leads to export", variant: "default" });
        return;
    }

    setIsExporting(true);

    try {
      // Simulate processing time for better UX
      await new Promise(resolve => setTimeout(resolve, 1000));

      const headers = ['ID', 'Name', 'Email', 'Phone', 'Desired Course', 'Inquiry Date', 'Source', 'Status', 'Notes'];
      const csvRows = [headers.join(',')];
      const coursesMap = new Map(courses.map((c: any) => [c.id, c.name]));

      for (const lead of leads) {
          const values = [
              lead.id,
              `"${lead.name.replace(/"/g, '""')}"`,
              `"${lead.email}"`,
              `"${lead.phone}"`,
              `"${lead.desiredCourse ? coursesMap.get(lead.desiredCourse) || lead.desiredCourse : ''}"`,
              lead.inquiryDate,
              `"${lead.source}"`,
              lead.status,
              `"${(lead.notes || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
          ];
          csvRows.push(values.join(','));
      }

      const csvString = csvRows.join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `edulite_leads_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({ title: "Export completed successfully!", variant: "default" });
    } catch (_error) {
      toast({ title: "Export failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  // Get all leads for statistics (unfiltered) - using the same hook instance
  const allLeads = leads;

  // Don't render admin content for students
  if (user && user.role === 'student') {
    return (
      <div className="space-y-6 text-center py-10">
        <Shield className="mx-auto h-12 w-12 text-primary" />
        <h1 className="text-2xl font-headline font-bold text-primary">Access Denied</h1>
        <p className="text-muted-foreground">This page is for administrators and accountants only.</p>
        <p className="text-sm text-muted-foreground">Redirecting you to your dashboard...</p>
      </div>
    );
  }

  return (
    <>
      {/* Connection status removed */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold tracking-tight text-primary">Lead Management</h1>
            <p className="text-muted-foreground">View and manage student inquiries and leads.</p>
          </div>
          <div className="flex gap-2">
            <EnhancedButton
              variant="outline"
              onClick={exportLeadsToCSV}
              disabled={isLoading || leads.length === 0}
              loading={isExporting}
              loadingText="Exporting..."
            >
              <Download className="h-4 w-4" /> Export Leads
            </EnhancedButton>
            <EnhancedButton
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={() => setIsLeadDialogOpen(true)}
              disabled={createLeadMutation.isPending}
            >
              <PlusCircle className="h-4 w-4" /> Add New Lead
            </EnhancedButton>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Inquiries</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <AnimatedCounter end={totalCount} duration={1500} className="text-2xl font-bold" />
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Qualified Leads</CardTitle>
                <UserCheck className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">
                    {isLoading ? (
                      <Skeleton className="h-7 w-12" />
                    ) : (
                      <AnimatedCounter
                        end={allLeads.filter((l: any) => l.status === 'Qualified').length}
                        duration={1500}
                        className="text-2xl font-bold"
                      />
                    )}
                </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">New Leads Today</CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <AnimatedCounter
                    end={allLeads.filter((l: any) => l.inquiryDate === new Date().toISOString().split('T')[0] && l.status === 'New').length}
                    duration={1500}
                    className="text-2xl font-bold"
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="font-headline text-xl">Current Leads</CardTitle>
              <CardDescription>A list of all active leads and inquiries.</CardDescription>
            </div>
            <div className="w-full sm:w-48">
               <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as Lead['status'] | 'all')}>
                <SelectTrigger>
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4" />
                        <SelectValue placeholder="Filter by status..." />
                    </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {leadStatuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <LoadingOverlay
              isLoading={isLoading || isLoadingCourses}
              message="Loading leads..."
            >
              <LeadTable
                leads={leads}
                totalLeadsCount={totalCount}
                courses={courses}
                isLoading={isLoading || isLoadingCourses}
              />
            </LoadingOverlay>
          </CardContent>
        </Card>

      </div>

      <LeadDialog
        open={isLeadDialogOpen}
        onOpenChange={setIsLeadDialogOpen}
        onSave={handleCreateLead}
        formType="create"
        courses={courses}
      />
    </>
  );
}