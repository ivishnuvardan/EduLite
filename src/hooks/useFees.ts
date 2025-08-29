import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { queryKeys, optimisticUpdates } from '@/lib/react-query';
import { useToast } from '@/hooks/use-toast';
import { 
  getFinancialReportData, 
  getAllPaymentTransactions,
  getStudentFeesByStudentId,
  updateFeeStatus
} from '@/actions/feeActions';
import type { StudentFee, PaymentTransaction } from '@/types';

// Hook to fetch financial report data
export function useFinancialReports() {
  const { user, getIdToken } = useAuth();
  
  return useQuery<any>({
    queryKey: queryKeys.fees.reports(),
    queryFn: async () => {
      if (!user) return null;
      const idToken = await getIdToken();
      return getFinancialReportData({}, idToken);
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes for financial data
  });
}

// Hook to fetch all payment transactions
export function usePaymentTransactions() {
  const { user, getIdToken } = useAuth();
  
  return useQuery<PaymentTransaction[]>({
    queryKey: queryKeys.fees.transactions(),
    queryFn: async () => {
      if (!user) return [];
      const idToken = await getIdToken();
      return getAllPaymentTransactions(idToken);
    },
    enabled: !!user,
    staleTime: 3 * 60 * 1000, // 3 minutes for transaction data
  });
}

// Hook to fetch student fees by student ID
export function useStudentFees(studentId: string) {
  const { user, getIdToken } = useAuth();
  
  return useQuery<StudentFee[]>({
    queryKey: queryKeys.fees.byStudentId(studentId),
    queryFn: async () => {
      if (!user || !studentId) return [];
      const idToken = await getIdToken();
      return getStudentFeesByStudentId(studentId, idToken!);
    },
    enabled: !!user && !!studentId,
    staleTime: 5 * 60 * 1000, // 5 minutes for fee data
  });
}

// Hook to update fee status
export function useUpdateFeeStatus() {
  const { toast } = useToast();
  const { getIdToken } = useAuth();
  
  return useMutation({
    mutationFn: async ({ feeId, newStatus }: { feeId: string; newStatus: any }) => {
      const idToken = await getIdToken();
      return updateFeeStatus(feeId, newStatus as any, idToken);
    },
    onSuccess: () => {
      toast({
        title: "Fee Status Updated",
        description: "The fee status has been updated successfully.",
      });
    },
    onError: (error) => {
      console.error("Failed to update fee status:", error);
      toast({
        title: "Error",
        description: "Could not update fee status. Please try again.",
        variant: "destructive",
      });
    },
  });
}

