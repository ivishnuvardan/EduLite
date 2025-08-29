'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatCurrency } from '@/lib/utils';
import { StudentFee, FeeStatus } from '@/types';
import { useRouter } from 'next/navigation';

interface InvoiceActionsProps {
  fee: StudentFee;
}

export const InvoiceActions = ({ fee }: InvoiceActionsProps) => {
  const router = useRouter();

  const handleMarkAsPaid = () => {
    // Fee payment functionality to be implemented
  };

  const handleDownloadInvoice = () => {
    // PDF invoice generation to be implemented
  };

  const handleSendReminder = () => {
    // Reminder functionality to be implemented
  };

  return (
    <div className="flex justify-between items-center mb-6">
      <div>
        <h2 className="text-xl font-semibold">Invoice for {fee.feeDescription}</h2>
        <p className="text-sm text-muted-foreground">
          Amount Due: {formatCurrency(fee.amountDue)}
        </p>
        <p className="text-sm text-muted-foreground">Due Date: {fee.dueDate}</p>
        <p className="text-sm text-muted-foreground">
          Status: {fee.status}
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {fee.status !== 'Paid' && (
            <>
              <DropdownMenuItem onClick={handleMarkAsPaid}>
                Mark as Paid
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSendReminder}>
                Send Reminder
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onClick={handleDownloadInvoice}>
            Download Invoice (PDF)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};