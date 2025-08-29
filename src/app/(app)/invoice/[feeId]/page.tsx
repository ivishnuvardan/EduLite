'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getStudentFeeById } from '@/actions/feeActions';
import { getSystemSettings } from '@/actions/settingsActions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { AlertTriangle, ArrowLeft, GraduationCap } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { InvoiceActions } from '@/components/invoice/InvoiceActions';
import type { StudentFee, SystemSettings } from '@/types';
// Firebase auth removed - using Supabase auth via useAuth hook
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { generateNumericId, generateStudentId } from '@/lib/utils';

// Custom status styling with proper colors
const getStatusBadgeClasses = (status: StudentFee['status']) => {
  switch (status) {
    case 'Paid':
      return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
    case 'Partially Paid':
      return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
    case 'Overdue':
      return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
    case 'Pending':
    default:
      return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
  }
};

export default function InvoicePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const feeId = params.feeId as string;

  const [fee, setFee] = useState<StudentFee | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchInvoiceData = useCallback(async () => {
    if (!feeId) return;
    setIsLoading(true);
    setError(null);
    try {
      if (!user) {
        throw new Error("Authentication required to view receipts.");
      }
      
      const [fetchedFee, fetchedSettings] = await Promise.all([
        getStudentFeeById(feeId),
        getSystemSettings()
      ]);

      if (!fetchedFee) {
        throw new Error("Receipt not found or you don't have permission to view it.");
      }
      setFee(fetchedFee);
      setSettings(fetchedSettings);
    } catch (e: unknown) {
      console.error("Failed to fetch receipt:", e);
      const errorMessage = e instanceof Error ? e.message : "An error occurred while fetching the receipt.";
      setError(errorMessage);
      const toastErrorMessage = e instanceof Error ? e.message : "Could not load the receipt.";
      toast({
        title: "Error",
        description: toastErrorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [feeId, toast, user]);

  useEffect(() => {
    fetchInvoiceData();
  }, [fetchInvoiceData]);

  useEffect(() => {
    if (fee) {
      document.title = `Receipt ${fee.id} - ${fee.studentName} | EduLite`;
    } else {
      document.title = "Receipt | EduLite";
    }
  }, [fee]);


  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8 space-y-8 animate-pulse">
        <div className="flex justify-between items-start mb-8">
            <div className="space-y-2">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-12 w-40" />
        </div>
        <Separator />
         <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-40" />
            </div>
             <div className="space-y-2 text-right">
                <Skeleton className="h-4 w-48 ml-auto" />
                <Skeleton className="h-4 w-48 ml-auto" />
                <Skeleton className="h-4 w-48 ml-auto" />
            </div>
        </div>
        <Card>
            <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
            <CardContent className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
            </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !fee || !settings) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-center p-4">
        <AlertTriangle className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold text-destructive mb-2">Receipt Not Found</h1>
        <p className="text-muted-foreground mb-6">{error || "The fee record you are looking for does not exist or may have been removed."}</p>
        <Button
          variant="outline"
          onClick={() => {
            if (user?.role === 'admin' || user?.role === 'accountant') {
              router.push('/fee-management');
            } else {
              router.push('/my-fees');
            }
          }}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </Button>
      </div>
    );
  }

  const invoiceDate = fee.paymentDate ? format(new Date(fee.paymentDate), 'PPP') : format(new Date(), 'PPP');
  const amountRemaining = fee.amountDue - fee.amountPaid;
  const hasBifurcation = (fee.tuitionFee ?? 0) > 0 || (fee.examFee ?? 0) > 0 || (fee.otherFee ?? 0) > 0;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
      {/* Back Navigation - Hidden when printing */}
      <div className="no-print mb-6">
        <Button
          variant="outline"
          className="mb-4"
          onClick={() => {
            // Smart back navigation based on user role
            if (user?.role === 'admin' || user?.role === 'accountant') {
              router.push('/fee-management');
            } else {
              router.push('/my-fees');
            }
          }}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {user?.role === 'admin' || user?.role === 'accountant' ? 'Back to Fee Management' : 'Back to My Fees'}
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-xl invoice-print-area p-4 md:p-6 lg:p-8">
      {/* Receipt Header with Institution on left, RECEIPT in center, EduLite branding on right */}
      <div className="grid grid-cols-3 items-start mb-8">
        {/* Left: Institution Details */}
        <div>
           {settings.logoUrl ? (
            <>
              <div className="relative h-12 w-40 mb-2">
                <Image
                  src={settings.logoUrl}
                  alt={settings.institutionName}
                  fill
                  className="object-contain object-left"
                  sizes="(max-width: 768px) 100vw, 160px"
                />
              </div>
              <h2 className="text-lg font-headline font-semibold text-primary mb-1 whitespace-nowrap capitalize">{settings.institutionName.toLowerCase()}</h2>
            </>
          ) : (
            <div className="flex items-center gap-2 mb-2">
              <GraduationCap className="h-8 w-8 text-accent" />
              <span className="text-2xl font-headline font-semibold text-primary capitalize">{settings.institutionName.toLowerCase()}</span>
            </div>
          )}
          <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
            {settings.institutionAddress}
          </p>
        </div>

        {/* Center: RECEIPT Title */}
        <div className="flex justify-center">
          <h1 className="text-3xl font-headline font-bold text-primary tracking-tight">RECEIPT</h1>
        </div>

        {/* Right: EduLite Branding */}
        <div className="flex justify-end">
          <div className="text-right">
            <div className="flex items-center justify-end gap-3">
              <GraduationCap className="h-8 w-8 text-accent" />
              <span className="text-3xl font-headline font-bold text-primary">EduLite</span>
            </div>
          </div>
        </div>
      </div>

      <Separator className="my-6" />

      <div className="receipt-header-section grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="bill-to-section">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Bill To</h2>
          <p className="text-lg font-medium text-foreground">{fee.studentName}</p>
          <p className="text-sm text-muted-foreground">Student ID: {generateStudentId(fee.studentId)}</p>
        </div>
        <div className="receipt-details-section text-right">
          <p><span className="font-semibold text-muted-foreground">Receipt #:</span> {generateNumericId(fee.id)}</p>
          <p><span className="font-semibold text-muted-foreground">Receipt Date:</span> {invoiceDate}</p>
          <p><span className="font-semibold text-muted-foreground">Due Date:</span> {format(new Date(fee.dueDate), 'PPP')}</p>
        </div>
      </div>

      <Card className="mb-8 border-border">
        <CardHeader>
          <CardTitle className="font-headline text-lg">Fee Details for {fee.courseName} - {fee.feeDescription}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 px-3 text-left font-semibold text-muted-foreground">Description</th>
                  <th className="py-2 px-3 text-right font-semibold text-muted-foreground">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {hasBifurcation ? (
                  <>
                    {(fee.tuitionFee ?? 0) > 0 && (
                      <tr className="border-b border-border/50">
                        <td className="py-3 px-3">Tuition Fee</td>
                        <td className="py-3 px-3 text-right">₹{(fee.tuitionFee ?? 0).toFixed(2)}</td>
                      </tr>
                    )}
                    {(fee.examFee ?? 0) > 0 && (
                      <tr className="border-b border-border/50">
                        <td className="py-3 px-3">Exam Fee</td>
                        <td className="py-3 px-3 text-right">₹{(fee.examFee ?? 0).toFixed(2)}</td>
                      </tr>
                    )}
                    {(fee.otherFee ?? 0) > 0 && (
                      <tr className="border-b border-border/50">
                        <td className="py-3 px-3">Other Fee</td>
                        <td className="py-3 px-3 text-right">₹{(fee.otherFee ?? 0).toFixed(2)}</td>
                      </tr>
                    )}
                  </>
                ) : (
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-3">{fee.feeDescription}</td>
                    <td className="py-3 px-3 text-right">₹{(fee.amountDue ?? 0).toFixed(2)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        <div>
          <h3 className="text-md font-semibold text-muted-foreground mb-2">Payment Status</h3>
          <div className="mb-2">
            <div className={`inline-flex items-center rounded-full border px-4 py-2 text-base font-semibold transition-colors ${getStatusBadgeClasses(fee.status)}`}>
              {fee.status}
            </div>
          </div>
          {fee.lastPaymentDate && (
            <p className="text-xs text-muted-foreground mt-1">
              Last Payment: {format(new Date(fee.lastPaymentDate), 'PPP')}
            </p>
          )}
        </div>
        <div className="space-y-2 text-right">
          <div className="flex justify-between items-center">
            <p className="text-md text-muted-foreground">Subtotal:</p>
            <p className="text-md font-semibold text-foreground">₹{(fee.amountDue ?? 0).toFixed(2)}</p>
          </div>
          <div className="flex justify-between items-center">
            <p className="text-md text-muted-foreground">Amount Paid:</p>
            <p className="text-md font-semibold text-foreground">₹{(fee.amountPaid ?? 0).toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Amount Remaining Section - Prominently displayed between lines */}
      <Separator className="my-6" />
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 my-6">
        <div className="flex justify-between items-center text-xl">
          <p className="font-bold text-primary">Amount Remaining:</p>
          <p className="font-bold text-primary">₹{(amountRemaining ?? 0).toFixed(2)}</p>
        </div>
      </div>
      <Separator className="my-6" />

      <div className="text-center text-sm text-muted-foreground mt-6">
        <p>Thank you for your prompt payment. For any inquiries, please contact {settings.institutionEmail}.</p>
      </div>

      <InvoiceActions />
      </div>
    </div>
  );
}
