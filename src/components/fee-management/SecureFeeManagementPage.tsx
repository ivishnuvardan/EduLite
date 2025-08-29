'use client';

import React, { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, 
  MoreHorizontal, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  FileText, 
  Filter, 
  MailWarning, 
  Mail, 
  Download, 
  Trash2, 
  IndianRupee, 
  Calendar,
  RefreshCw,
  Plus
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { SearchInput } from '@/components/ui/search-input';
import { ExportDialog } from '@/components/ui/export-dialog';
import type { StudentFee, FeeStatus, PaymentTransaction, PaginatedResult } from '@/types';
import { 
  getStudentFeesSecure, 
  updateFeeStatusSecure, 
  deleteStudentFeeSecure, 
  recordManualPaymentSecure,
  updateFeeDueDateSecure,
  sendOverdueFeeRemindersSecure,
  sendFeeRemindersSecure 
} from '@/actions/feeActions';

type Checked = boolean;

const statusVariantMap: Record<FeeStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  Pending: 'default',
  'Partially Paid': 'secondary',
  Paid: 'outline',
  Overdue: 'destructive',
};

const statusIconMap: Record<FeeStatus, React.ElementType> = {
  Pending: Clock,
  'Partially Paid': AlertCircle,
  Paid: CheckCircle,
  Overdue: XCircle,
};

interface SecureFeeManagementPageProps {
  initialPage?: number;
  initialSearch?: string;
}

export default function SecureFeeManagementPage({ 
  initialPage = 1, 
  initialSearch = '' 
}: SecureFeeManagementPageProps) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<string>('due_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Dialog states
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isDueDateDialogOpen, setIsDueDateDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  
  // Selected items
  const [feeToDelete, setFeeToDelete] = useState<StudentFee | null>(null);
  const [feeToPay, setFeeToPay] = useState<StudentFee | null>(null);
  const [feeToEditDueDate, setFeeToEditDueDate] = useState<StudentFee | null>(null);
  
  // Form states
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentTransaction['paymentMethod']>('Cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  
  // Filter states
  const [filterStatus, setFilterStatus] = useState<Record<FeeStatus, Checked>>({
    Pending: true,
    'Partially Paid': true,
    Paid: true,
    Overdue: true,
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Data fetching
  const { 
    data: paginatedFees, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ['fees-secure', currentPage, searchQuery, sortBy, sortOrder],
    queryFn: async () => await getStudentFeesSecure({
      page: currentPage,
      limit: 10,
      search: searchQuery,
      sortBy,
      sortOrder,
    }),
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  // Mutations
  const updateStatusMutation = useMutation({
    mutationFn: async ({ feeId, newStatus }: { feeId: string; newStatus: FeeStatus }) => 
      await updateFeeStatusSecure(feeId, newStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fees-secure'] });
      toast({ title: "Status Updated", description: "Fee status has been updated successfully." });
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to update status.", 
        variant: "destructive" 
      });
    },
  });

  const deleteFeeMutation = useMutation({
    mutationFn: async (feeId: string) => await deleteStudentFeeSecure(feeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fees-secure'] });
      toast({ title: "Fee Deleted", description: "Fee record has been deleted successfully." });
      setIsDeleteDialogOpen(false);
      setFeeToDelete(null);
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to delete fee.", 
        variant: "destructive" 
      });
    },
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async (paymentData: {
      feeId: string;
      amountPaid: number;
      paymentDate: string;
      paymentMethod: PaymentTransaction['paymentMethod'];
      notes?: string;
    }) => await recordManualPaymentSecure(paymentData),
    onSuccess: (updatedFee) => {
      queryClient.invalidateQueries({ queryKey: ['fees-secure'] });
      toast({ 
        title: "Payment Recorded", 
        description: `₹${paymentAmount} recorded for ${updatedFee.studentName}.` 
      });
      setIsPaymentDialogOpen(false);
      resetPaymentForm();
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to record payment.", 
        variant: "destructive" 
      });
    },
  });

  const updateDueDateMutation = useMutation({
    mutationFn: async ({ feeId, newDueDate }: { feeId: string; newDueDate: string }) => 
      await updateFeeDueDateSecure(feeId, newDueDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fees-secure'] });
      toast({ title: "Due Date Updated", description: "Due date has been updated successfully." });
      setIsDueDateDialogOpen(false);
      setFeeToEditDueDate(null);
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to update due date.", 
        variant: "destructive" 
      });
    },
  });

  const sendRemindersMutation = useMutation({
    mutationFn: async (type: 'overdue' | 'all') => 
      type === 'overdue' ? await sendOverdueFeeRemindersSecure() : await sendFeeRemindersSecure(),
    onSuccess: (result) => {
      toast({
        title: "Reminders Sent",
        description: `Successfully sent ${result.count} reminders. ${result.details || ''}`
      });
      queryClient.invalidateQueries({ queryKey: ['fees-secure'] });
    },
    onError: (error) => {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to send reminders.", 
        variant: "destructive" 
      });
    },
  });

  // Event handlers
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  }, []);

  const handleUpdateStatus = async (feeId: string, newStatus: FeeStatus) => {
    updateStatusMutation.mutate({ feeId, newStatus });
  };

  const openPaymentDialog = (fee: StudentFee) => {
    setFeeToPay(fee);
    resetPaymentForm();
    setIsPaymentDialogOpen(true);
  };

  const openDueDateDialog = (fee: StudentFee) => {
    setFeeToEditDueDate(fee);
    setNewDueDate(fee.dueDate);
    setIsDueDateDialogOpen(true);
  };

  const openDeleteDialog = (fee: StudentFee) => {
    setFeeToDelete(fee);
    setIsDeleteDialogOpen(true);
  };

  const resetPaymentForm = () => {
    setPaymentAmount('');
    setPaymentMethod('Cash');
    setPaymentNotes('');
  };

  const handleRecordPayment = async () => {
    if (!feeToPay || !paymentAmount || isNaN(parseFloat(paymentAmount))) {
      toast({ 
        title: "Invalid Input", 
        description: "Please enter a valid payment amount.", 
        variant: "destructive" 
      });
      return;
    }

    const amount = parseFloat(paymentAmount);
    if (amount <= 0) {
      toast({ 
        title: "Invalid Amount", 
        description: "Payment amount must be positive.", 
        variant: "destructive" 
      });
      return;
    }

    recordPaymentMutation.mutate({
      feeId: feeToPay.id,
      amountPaid: amount,
      paymentDate: format(new Date(), 'yyyy-MM-dd'),
      paymentMethod: paymentMethod,
      notes: paymentNotes || undefined
    });
  };

  const handleUpdateDueDate = async () => {
    if (!feeToEditDueDate || !newDueDate) {
      toast({ 
        title: "Invalid Input", 
        description: "Please select a valid due date.", 
        variant: "destructive" 
      });
      return;
    }

    updateDueDateMutation.mutate({
      feeId: feeToEditDueDate.id,
      newDueDate: newDueDate
    });
  };

  const handleDeleteConfirmed = async () => {
    if (!feeToDelete) return;
    deleteFeeMutation.mutate(feeToDelete.id);
  };

  const handleExport = async (options: { format: 'csv' | 'excel' | 'pdf' | 'json'; filters?: any }) => {
    // Implementation for export functionality
    toast({ title: "Export Started", description: "Your export is being prepared..." });
  };

  // Filter fees based on status
  const fees = paginatedFees?.data || [];
  const filteredFees = fees.filter(fee => filterStatus[fee.status]);

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary">Fee Management</h1>
            <p className="text-muted-foreground">Manage student fee payments and statuses.</p>
          </div>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load fees: {error instanceof Error ? error.message : 'Unknown error'}</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary">Fee Management</h1>
            <p className="text-muted-foreground">Manage student fee payments and statuses.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-36" />
          </div>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle><Skeleton className="h-7 w-48" /></CardTitle>
            <CardDescription><Skeleton className="h-4 w-72" /></CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-4">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 w-32" />
              </div>
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {[...Array(9)].map((_, i) => (
                        <TableHead key={i}>
                          <Skeleton className="h-5 w-full min-w-20" />
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...Array(5)].map((_, i) => (
                      <TableRow key={i}>
                        {[...Array(9)].map((_, j) => (
                          <TableCell key={j}>
                            {j === 7 ? (
                              <Skeleton className="h-6 w-24 rounded-full" />
                            ) : (
                              <Skeleton className="h-5 w-full" />
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary">Fee Management</h1>
            <p className="text-muted-foreground">Manage student fee payments and statuses.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              onClick={() => setIsExportDialogOpen(true)} 
              disabled={isLoading || fees.length === 0}
            >
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white" 
              onClick={() => sendRemindersMutation.mutate('all')} 
              disabled={sendRemindersMutation.isPending}
            >
              {sendRemindersMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              Send Reminders
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => sendRemindersMutation.mutate('overdue')} 
              disabled={sendRemindersMutation.isPending}
            >
              {sendRemindersMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <MailWarning className="mr-2 h-4 w-4" />
              )}
              Overdue Reminders
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Filter className="mr-2 h-4 w-4" /> Filter Status
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(Object.keys(filterStatus) as Array<FeeStatus>).map((status) => (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={filterStatus[status]}
                    onCheckedChange={(checked) => 
                      setFilterStatus(prev => ({...prev, [status]: checked}))
                    }
                    className="capitalize"
                  >
                    {status}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Fee Records</CardTitle>
            <CardDescription>
              Showing {filteredFees.length} of {fees.length} records. Click actions to manage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-4">
                <SearchInput
                  placeholder="Search by student name, course, or description..."
                  value={searchQuery}
                  onChange={handleSearch}
                  className="flex-1"
                />
                <Button variant="outline" onClick={() => refetch()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>

              {filteredFees.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <IndianRupee className="mx-auto h-12 w-12 mb-4" />
                  <p className="text-xl font-semibold">No fee records found.</p>
                  <p>Check filters or wait for new records to be generated.</p>
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Due (₹)</TableHead>
                        <TableHead className="text-right">Paid (₹)</TableHead>
                        <TableHead className="text-right">Remaining (₹)</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredFees.map((fee) => {
                        const remainingAmount = fee.amountDue - fee.amountPaid;
                        const StatusIcon = statusIconMap[fee.status] || AlertCircle;
                        
                        return (
                          <TableRow 
                            key={fee.id} 
                            className={fee.status === 'Overdue' && remainingAmount > 0 ? 
                              'bg-destructive/5 hover:bg-destructive/10' : ''
                            }
                          >
                            <TableCell className="font-medium">{fee.studentName}</TableCell>
                            <TableCell>{fee.courseName}</TableCell>
                            <TableCell>{fee.feeDescription}</TableCell>
                            <TableCell className="text-right">₹{fee.amountDue.toFixed(2)}</TableCell>
                            <TableCell className="text-right">₹{fee.amountPaid.toFixed(2)}</TableCell>
                            <TableCell className={`text-right font-semibold ${
                              remainingAmount > 0 ? 'text-destructive' : 'text-green-600'
                            }`}>
                              ₹{remainingAmount.toFixed(2)}
                            </TableCell>
                            <TableCell>{format(new Date(fee.dueDate), "PP")}</TableCell>
                            <TableCell>
                              <Badge 
                                variant={statusVariantMap[fee.status] || 'default'} 
                                className="flex items-center gap-1.5 capitalize"
                              >
                                <StatusIcon className="h-3.5 w-3.5" />
                                {fee.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem asChild>
                                    <a href={`/invoice/${fee.id}`}>
                                      <FileText className="mr-2 h-4 w-4" /> View Receipt
                                    </a>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openDueDateDialog(fee)}>
                                    <Calendar className="mr-2 h-4 w-4" /> Edit Due Date
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  {remainingAmount > 0 && (
                                    <>
                                      <DropdownMenuItem onClick={() => openPaymentDialog(fee)}>
                                        <IndianRupee className="mr-2 h-4 w-4" /> Record Payment
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                    </>
                                  )}
                                  <DropdownMenuLabel>Change Status</DropdownMenuLabel>
                                  {(Object.keys(statusVariantMap) as FeeStatus[]).map(statusValue => (
                                    <DropdownMenuItem
                                      key={statusValue}
                                      onClick={() => handleUpdateStatus(fee.id, statusValue)}
                                      disabled={fee.status === statusValue || updateStatusMutation.isPending}
                                      className="capitalize"
                                    >
                                      {React.createElement(statusIconMap[statusValue], { 
                                        className: "mr-2 h-4 w-4" 
                                      })}
                                      {statusValue}
                                    </DropdownMenuItem>
                                  ))}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => openDeleteDialog(fee)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Fee Record
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {paginatedFees?.pagination && (
                <PaginationControls 
                  currentPage={paginatedFees.pagination.page}
                  totalPages={paginatedFees.pagination.totalPages}
                  onPageChange={handlePageChange}
                />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the fee record
              for <span className="font-semibold">{feeToDelete?.feeDescription}</span> for student{' '}
              <span className="font-semibold">{feeToDelete?.studentName}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteFeeMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirmed}
              disabled={deleteFeeMutation.isPending}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteFeeMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Payment Recording Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a payment for <span className="font-semibold">{feeToPay?.feeDescription}</span> for student{' '}
              <span className="font-semibold">{feeToPay?.studentName}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="paymentAmount" className="text-right">
                Amount (₹)
              </Label>
              <Input
                id="paymentAmount"
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="col-span-3"
                disabled={recordPaymentMutation.isPending}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="paymentMethod" className="text-right">
                Payment Method
              </Label>
              <Select 
                value={paymentMethod} 
                onValueChange={(value: PaymentTransaction['paymentMethod']) => setPaymentMethod(value)} 
                disabled={recordPaymentMutation.isPending}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Card">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="paymentNotes" className="text-right pt-2">
                Notes
              </Label>
              <Textarea
                id="paymentNotes"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="col-span-3"
                placeholder="Optional notes about this payment..."
                disabled={recordPaymentMutation.isPending}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={recordPaymentMutation.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={handleRecordPayment} disabled={recordPaymentMutation.isPending}>
              {recordPaymentMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                'Record Payment'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Due Date Edit Dialog */}
      <Dialog open={isDueDateDialogOpen} onOpenChange={setIsDueDateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Due Date</DialogTitle>
            <DialogDescription>
              Update the due date for <span className="font-semibold">{feeToEditDueDate?.feeDescription}</span> for student{' '}
              <span className="font-semibold">{feeToEditDueDate?.studentName}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="newDueDate" className="text-right">
                Due Date
              </Label>
              <Input
                id="newDueDate"
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="col-span-3"
                disabled={updateDueDateMutation.isPending}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={updateDueDateMutation.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={handleUpdateDueDate} disabled={updateDueDateMutation.isPending}>
              {updateDueDateMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                'Update Due Date'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <ExportDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        onExport={handleExport}
        title="Export Fee Records"
        description="Export fee records to CSV or Excel format with optional filters."
      />
    </>
  );
}