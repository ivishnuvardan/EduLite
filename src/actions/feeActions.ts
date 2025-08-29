
'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';

import type { StudentFee, FeeStatus, CourseFeeStructure, FeeItem, Course, User, PaymentTransaction } from '@/types';
import { format, addDays } from 'date-fns';
import { requireAuth, requireAuthSecure } from '@/lib/server-auth';
import { sendEmail } from '@/lib/email';
import React from 'react';
import FeeReminderEmail from '@/emails/FeeReminderEmail';
import OverdueFeeReminderEmail from '@/emails/OverdueFeeReminderEmail';
import { createNotification } from './notificationActions';
import { getSystemSettings } from './settingsActions';
import PaymentConfirmationEmail from '@/emails/PaymentConfirmationEmail';
import { z } from 'zod';
import { handleServerActionError, ValidationError, NotFoundError } from '@/lib/errors';
import { isValidUUID, formatDateSafely } from '@/lib/type-guards';
import { 
  validatePaginationParams, 
  applyPagination, 
  applyTextSearch, 
  createPaginatedResult,
  validateSortField,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination';

// Helper function to create server-side Supabase client
async function createServerSupabaseClient() {
  const { createClient } = await import('@/lib/supabase-server');
  return createClient();
}

// Input validation schemas
const _createStudentFeeSchema = z.object({
  studentId: z.string().uuid('Invalid student ID'),
  courseId: z.string().uuid('Invalid course ID'),
  feeDescription: z.string().min(1, 'Fee description is required').max(200, 'Fee description must be less than 200 characters'),
  amountDue: z.number().min(0, 'Amount due must be positive'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format'),
  tuitionFee: z.number().min(0, 'Tuition fee must be positive').optional(),
  examFee: z.number().min(0, 'Exam fee must be positive').optional(),
  otherFee: z.number().min(0, 'Other fee must be positive').optional(),
});

const recordPaymentSchema = z.object({
  feeId: z.string().uuid('Invalid fee ID'),
  amount: z.number().min(0.01, 'Payment amount must be greater than 0'),
  paymentMethod: z.enum(['Cash', 'Online', 'Bank Transfer', 'Cheque', 'UPI', 'Card']),
  transactionId: z.string().optional(),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
});

const updateFeeStatusSchema = z.object({
  feeId: z.string().uuid('Invalid fee ID'),
  newStatus: z.enum(['Pending', 'Paid', 'Partially Paid', 'Overdue']),
});

// CreateStudentFeeData is defined as a type below (line 280)

export interface FinancialReportFilters {
  startDate?: string;
  endDate?: string;
  courseId?: string;
  status?: FeeStatus;
}



// Commented out unused function
// const mapFeeFromDoc = (doc: { id: string; data: () => Record<string, unknown> }): StudentFee => {
//     const data = doc.data() as Record<string, unknown>;
//     return {
//         id: doc.id,
//         studentId: data.student_id as string,
//         studentName: data.student_name as string,
//         courseId: data.course_id as string,
//         courseName: data.course_name as string,
//         feeDescription: data.fee_description as string,
//         amountDue: data.amount_due as number,
//         amountPaid: data.amount_paid as number,
//         dueDate: data.due_date ? new Date(data.due_date as string).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
//         status: data.status as 'Pending' | 'Paid' | 'Partially Paid' | 'Overdue',
//         paymentDate: data.payment_date ? new Date(data.payment_date as string).toISOString().split('T')[0] : undefined,
//         lastPaymentDate: data.last_payment_date ? new Date(data.last_payment_date as string).toISOString().split('T')[0] : undefined,
//         tuitionFee: data.tuition_fee as number,
//         examFee: data.exam_fee as number,
//         otherFee: data.other_fee as number,
//     };
// };

const mapFeeFromSupabase = (data: Record<string, unknown>): StudentFee => {
    return {
        id: data.id,
        studentId: data.student_id,
        studentName: data.student_name || 'Unknown Student',
        courseId: data.course_id || '',
        courseName: data.course_name || 'Unknown Course',
        feeDescription: data.fee_description || 'Fee',
        amountDue: Number(data.amount_due) || 0,
        amountPaid: Number(data.amount_paid) || 0,
        status: data.status === 'paid' ? 'Paid' : data.status === 'partial' ? 'Partially Paid' : data.status === 'overdue' ? 'Overdue' : 'Pending',
        dueDate: data.due_date ? new Date(data.due_date as string).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        paymentDate: data.payment_date ? new Date(data.payment_date as string).toISOString().split('T')[0] : undefined,
        lastPaymentDate: data.last_payment_date ? new Date(data.last_payment_date as string).toISOString().split('T')[0] : undefined,
        tuitionFee: Number(data.tuition_fee) || undefined,
        examFee: Number(data.exam_fee) || undefined,
        otherFee: Number(data.other_fee) || undefined,
        academicYear: (data.academic_years as any)?.name || 'Not assigned',
    } as StudentFee;
};

// Commented out unused function
// const mapPaymentTransactionFromDoc = (doc: { id: string; data: () => Record<string, unknown> }): PaymentTransaction => {
//     const data = doc.data() as Record<string, unknown>;
//     return {
//         id: doc.id,
//         feeId: data.fee_id as string,
//         studentId: data.student_id as string,
//         studentName: data.student_name as string,
//         amount: data.amount as number,
//         paymentDate: data.payment_date as string,
//         paymentMethod: data.payment_method as 'Cash' | 'Online' | 'Bank Transfer' | 'Cheque' | 'UPI' | 'Card',
//         transactionId: data.transaction_id as string | null,
//         notes: data.notes as string | null,
//         recordedBy: data.recorded_by as string,
//         recordedAt: data.recorded_at as string,
//     };
// };

/**
 * Secure version of getStudentFees with pagination support
 */
export async function getStudentFeesSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<StudentFee>> {
  try {
    const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
    
    // Use service client for admin/accountant operations, server client for students
    const supabase = authenticatedUser.role === 'student' 
      ? await createServerSupabaseClient()
      : createServiceSupabaseClient();
    const params = validatePaginationParams(paginationParams || {});
    
    // Validate sort field
    const sortBy = validateSortField(params.sortBy, 'fees') || 'due_date';
    const validatedParams = { ...params, sortBy };

    // Build base query
    let query = supabase
      .from('student_fees')
      .select(`
        *,
        academic_years(name)
      `, { count: 'exact' });
    
    // Apply role-based filtering
    if (authenticatedUser.role === 'student') {
      query = query.eq('student_id', authenticatedUser.id);
    }

    // Apply search if provided
    if (validatedParams.search) {
      query = applyTextSearch(query, validatedParams.search, ['student_name', 'course_name', 'fee_description']);
    }

    // Apply pagination and sorting
    query = applyPagination(query, validatedParams);

    const { data: feesData, error, count } = await query;

    if (error) {
      handleServerActionError(error, 'getStudentFeesSecure');
    }

    const fees: StudentFee[] = (feesData || []).map(mapFeeFromSupabase);
    
    return createPaginatedResult(fees, validatedParams, count || 0);
  } catch (error) {
    handleServerActionError(error, 'getStudentFeesSecure');
  }
}

export async function getStudentFees(): Promise<StudentFee[]> {
  try {
    // In development mode, return empty fees if database access fails
    if (process.env.NODE_ENV === 'development') {
      try {
        const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
        
        // Use service client for admin/accountant, server client for students
        const supabase = authenticatedUser.role === 'student' 
          ? await createServerSupabaseClient()
          : createServiceSupabaseClient();
        const userRole = authenticatedUser.role as User['role'];
        
        let query = supabase.from('student_fees').select(`
          *,
          academic_years(name)
        `);
        
        if (userRole === 'student') {
          query = query.eq('student_id', authenticatedUser.id);
        }
        
        const { data: feesData, error } = await query;

        if (error) {
          console.warn('Development mode: Student fees table error, returning empty array:', error);
          return [];
        }

        if (!feesData || feesData.length === 0) {
          return [];
        }

        return feesData.map(mapFeeFromSupabase);
      } catch (devError) {
        console.warn('Development mode: Student fees error, returning empty array:', devError);
        return [];
      }
    }
    
    const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
    
    // Use service client for admin/accountant, server client for students
    const supabase = authenticatedUser.role === 'student' 
      ? await createServerSupabaseClient()
      : createServiceSupabaseClient();
    const userRole = authenticatedUser.role as User['role'];
    
    let query = supabase.from('student_fees').select(`
      *,
      academic_years(name)
    `);
    
    if (userRole === 'student') {
      query = query.eq('student_id', authenticatedUser.id);
    }
    
    const { data: feesData, error } = await query;

    if (error) {
      handleServerActionError(error, 'getStudentFees');
    }

    if (!feesData || feesData.length === 0) {
      return [];
    }
    
    const fees: StudentFee[] = feesData.map(mapFeeFromSupabase);
    
    // Sort in memory after fetching
    fees.sort((a, b) => {
        const dateDiff = new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
        if (dateDiff !== 0) return dateDiff;
        return a.studentName.localeCompare(b.studentName);
    });
    
    return fees;
  } catch (error) {
    handleServerActionError(error, 'getStudentFees');
  }
}

export async function getStudentFeeById(feeId: string, idToken?: string): Promise<StudentFee | null> {
  // Allow fetching without token for webhook, but secure it if token is present
  let uid: string | null = null;
  let userRole: string | null = null;
  
  if (idToken) {
    const authResult = await requireAuth(idToken, ['admin', 'accountant', 'student']);
    uid = authResult.id;
    userRole = authResult.role;
  }
  
  // Use service client for webhooks (no token) or admin/accountant, server client for students
  const supabase = (!idToken || (userRole && userRole !== 'student'))
    ? createServiceSupabaseClient()
    : await createServerSupabaseClient();
  
  const { data: feeData, error } = await supabase
    .from('student_fees')
    .select(`
      *,
      academic_years(name)
    `)
    .eq('id', feeId)
    .single();
    
  if (error || !feeData) {
    return null;
  }
  
  const fee = mapFeeFromSupabase(feeData);
  
  // Security check: If the user is a student, ensure they are the owner of the fee record.
  if (uid && fee.studentId !== uid) {
      const authResult = await requireAuth(idToken!, ['admin', 'accountant']); // Re-auth to check role
      if (authResult.role !== 'admin' && authResult.role !== 'accountant') {
          throw new Error("Forbidden: You do not have permission to view this fee record.");
      }
  }

  return JSON.parse(JSON.stringify(fee));
}

export async function getStudentFeesByStudentId(studentId: string, _idToken: string): Promise<StudentFee[]> {
  // In development mode, return empty fees if database access fails
  if (process.env.NODE_ENV === 'development') {
    try {
      const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
      
      // A student can only view their own fees. An admin/accountant can view any student's fees.
      if (authenticatedUser.role === 'student' && authenticatedUser.id !== studentId) {
        console.warn('Development mode: Student access denied, returning empty array');
        return [];
      }

      // Use service client for admin/accountant, server client for students
      const supabase = authenticatedUser.role === 'student' 
        ? await createServerSupabaseClient()
        : createServiceSupabaseClient();
      const { data: feesData, error } = await supabase
        .from('student_fees')
        .select(`
          *,
          academic_years(name)
        `)
        .eq('student_id', studentId);

      if (error) {
        console.warn('Development mode: Student fees by ID error, returning empty array:', error);
        return [];
      }

      if (!feesData || feesData.length === 0) {
        return [];
      }

      return feesData.map(mapFeeFromSupabase);
    } catch (devError) {
      console.warn('Development mode: Student fees by ID error, returning empty array:', devError);
      return [];
    }
  }
  
  const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
  // A student can only view their own fees. An admin/accountant can view any student's fees.
  if (authenticatedUser.role === 'student' && authenticatedUser.id !== studentId) {
     throw new Error("Forbidden: You can only view your own fee details.");
  }

  // Use service client for admin/accountant, server client for students
  const supabase = authenticatedUser.role === 'student' 
    ? await createServerSupabaseClient()
    : createServiceSupabaseClient();

  const { data: feesData, error } = await supabase
    .from('student_fees')
    .select(`
      *,
      academic_years(name)
    `)
    .eq('student_id', studentId);

  if (error) {
    throw new Error(`Failed to fetch student fees: ${error.message}`);
  }

  if (!feesData || feesData.length === 0) {
    return [];
  }

  const fees = feesData.map(mapFeeFromSupabase);
  fees.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
  return JSON.parse(JSON.stringify(fees));
}

export type CreateStudentFeeData = Omit<StudentFee, 'id' | 'amountPaid' | 'status' | 'paymentDate' | 'lastPaymentDate'>;

export async function createStudentFee(data: CreateStudentFeeData, idToken: string): Promise<StudentFee> {
  await requireAuth(idToken, ['admin']);

  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const newFeeData = {
    student_id: data.studentId,
    course_id: data.courseId,
    student_name: data.studentName,
    course_name: data.courseName,
    fee_description: data.feeDescription,
    amount_due: data.amountDue,
    amount_paid: 0,
    tuition_fee: data.tuitionFee || 0,
    exam_fee: data.examFee || 0,
    other_fee: data.otherFee || 0,
    status: 'Pending',
    due_date: data.dueDate,
  };
  
  const { data: insertedFee, error } = await supabase
    .from('student_fees')
    .insert(newFeeData)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create student fee: ${error.message}`);
  }

  try {
    await createNotification({
        userId: data.studentId,
        message: `A new fee of ₹${data.amountDue.toFixed(2)} for "${data.feeDescription}" has been added.`,
        link: `/my-fees`
    });
  } catch(notifError) {
    console.error("Failed to create in-app notification for new fee:", notifError);
  }

  const newFee: StudentFee = {
    id: insertedFee.id,
    studentId: data.studentId,
    studentName: data.studentName,
    courseId: data.courseId,
    courseName: data.courseName,
    feeDescription: data.feeDescription,
    amountDue: data.amountDue,
    amountPaid: 0,
    status: 'Pending',
    dueDate: data.dueDate,
    tuitionFee: data.tuitionFee || 0,
    examFee: data.examFee || 0,
    otherFee: data.otherFee || 0,
  }

  revalidatePath('/fee-management');
  revalidatePath(`/my-courses/${data.courseId}`);
  revalidatePath('/my-fees');
  return JSON.parse(JSON.stringify(newFee));
}

/**
 * Secure version of createStudentFee - doesn't require idToken
 */
export async function createStudentFeeSecure(data: CreateStudentFeeData): Promise<StudentFee> {
  // No auth check needed - this is called from already authenticated admin operations
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const newFeeData = {
    student_id: data.studentId,
    course_id: data.courseId,
    student_name: data.studentName,
    course_name: data.courseName,
    fee_description: data.feeDescription,
    amount_due: data.amountDue,
    amount_paid: 0,
    tuition_fee: data.tuitionFee || 0,
    exam_fee: data.examFee || 0,
    other_fee: data.otherFee || 0,
    status: 'Pending',
    due_date: data.dueDate,
  };
  
  const { data: insertedFee, error } = await supabase
    .from('student_fees')
    .insert(newFeeData)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create student fee: ${error.message}`);
  }

  try {
    await createNotification({
        userId: data.studentId,
        message: `A new fee of ₹${data.amountDue.toFixed(2)} for "${data.feeDescription}" has been added.`,
        link: `/my-fees`
    });
  } catch (notificationError) {
    console.error('Failed to create fee notification:', notificationError);
    // Don't fail the fee creation if notification fails
  }

  const newFee: StudentFee = {
    id: insertedFee.id,
    studentId: insertedFee.student_id,
    studentName: insertedFee.student_name,
    courseId: insertedFee.course_id,
    courseName: insertedFee.course_name,
    feeDescription: insertedFee.fee_description,
    amountDue: insertedFee.amount_due,
    amountPaid: insertedFee.amount_paid,
    dueDate: insertedFee.due_date,
    status: insertedFee.status,
    paymentDate: insertedFee.payment_date,
    lastPaymentDate: insertedFee.last_payment_date,
    tuitionFee: insertedFee.tuition_fee,
    examFee: insertedFee.exam_fee,
    otherFee: insertedFee.other_fee,
  };

  revalidatePath('/fee-management');
  revalidatePath('/my-fees');
  return JSON.parse(JSON.stringify(newFee));
}

export async function recordManualPayment(
  { feeId, amountPaid, paymentDate, notes, paymentId, paymentMethod = 'Cash' }:
  { feeId: string; amountPaid: number; paymentDate: string; notes?: string, paymentId?: string, paymentMethod?: PaymentTransaction['paymentMethod'] },
  idToken?: string | null // idToken is optional, not needed for webhook calls
): Promise<StudentFee> {
    // If idToken is provided, it's a manual payment from an admin/accountant.
    // If not, it's from a webhook, which is verified by its signature.
    if (idToken) {
        await requireAuth(idToken, ['admin', 'accountant']);
    }

    // Get current user for recordedBy field
    let recordedBy = 'System';
    if (idToken) {
        try {
            const authResult = await requireAuth(idToken, ['admin', 'accountant']);
            recordedBy = authResult.email || authResult.id;
        } catch (error) {
            console.error('Error getting user info:', error);
        }
    }

    // Get the current fee record
    
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: currentFee, error: fetchError } = await supabase
        .from('student_fees')
        .select('*')
        .eq('id', feeId)
        .single();

    if (fetchError || !currentFee) {
        throw new Error(`Fee record with ID ${feeId} not found.`);
    }

    const fee = mapFeeFromSupabase(currentFee);
    const newAmountPaid = (fee.amountPaid || 0) + amountPaid;
    let newStatus: FeeStatus = 'Partially Paid';

    if (newAmountPaid >= fee.amountDue) {
        newStatus = 'Paid';
    }

    const updates: Record<string, unknown> = {
        amount_paid: newAmountPaid,
        status: newStatus, // Use the status as-is since it's already in the correct format ('Paid', 'Partially Paid', 'Pending')
        last_payment_date: paymentDate,
    };
    
    if (newStatus === 'Paid') {
        updates.payment_date = paymentDate;
    }

    // Update the fee record
    const { error: updateError } = await supabase
        .from('student_fees')
        .update(updates)
        .eq('id', feeId);

    if (updateError) {
        throw new Error(`Failed to update fee record: ${updateError.message}`);
    }

    // Create payment transaction record
    const paymentTransactionData = {
        fee_id: feeId,
        student_id: fee.studentId,
        amount: amountPaid,
        payment_method: paymentMethod,
        transaction_id: paymentId || null,
        payment_date: paymentDate,
        recorded_by: recordedBy,
        notes: notes || null,
    };

    const { error: transactionError } = await supabase
        .from('payment_transactions')
        .insert(paymentTransactionData);

    if (transactionError) {
        console.error('Failed to create payment transaction record:', transactionError);
    }

    const updatedFee = { ...fee, amountPaid: newAmountPaid, status: newStatus, lastPaymentDate: paymentDate } as StudentFee;

    const paymentType = idToken ? 'manual' : 'online';
    const notificationMessage = `${paymentType === 'manual' ? 'A manual' : 'An online'} payment of ₹${amountPaid.toFixed(2)} was recorded for "${updatedFee.feeDescription}".`;
    
    try {
        await createNotification({
            userId: updatedFee.studentId,
            message: notificationMessage,
            link: `/invoice/${updatedFee.id}`
        });
    } catch (notifError) {
        console.error("Failed to create payment notification:", notifError);
    }
    
    // Send email confirmation for online payments
    if(paymentType === 'online' && paymentId) {
        try {
            // Get user profile from Supabase
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('email, full_name')
                .eq('id', updatedFee.studentId)
                .single();

            if (!profileError && profile?.email) {
                await sendEmail({
                    to: profile.email,
                    subject: `Payment Confirmation for ${updatedFee.courseName}`,
                    reactElement: React.createElement(PaymentConfirmationEmail, {
                        studentName: updatedFee.studentName,
                        courseName: updatedFee.courseName,
                        feeDescription: updatedFee.feeDescription,
                        amountPaid: amountPaid,
                        paymentId: paymentId,
                        paymentDate: paymentDate,
                    })
                });
            }
        } catch (emailError) {
            console.error("Failed to send payment confirmation email:", emailError);
        }
    }

    revalidatePath('/fee-management');
    revalidatePath(`/invoice/${feeId}`);
    revalidatePath(`/my-courses/${updatedFee.courseId}`);
    revalidatePath('/financial-reports');
    revalidatePath('/my-fees');
    
    return JSON.parse(JSON.stringify(updatedFee));
}

export async function updateFeeStatus(feeId: string, newStatus: FeeStatus, idToken: string): Promise<StudentFee | null> {
  await requireAuth(idToken, ['admin', 'accountant']);
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feeData, error: fetchError } = await supabase
    .from('student_fees')
    .select('*')
    .eq('id', feeId)
    .single();

  if (fetchError || !feeData) return null;
  
  const fee = mapFeeFromSupabase(feeData);

  const updates: Record<string, unknown> = { 
    status: newStatus === 'Paid' ? 'paid' : newStatus === 'Partially Paid' ? 'partial' : newStatus === 'Overdue' ? 'overdue' : 'pending'
  };

  if (newStatus === 'Paid') {
    updates.payment_date = fee.paymentDate || format(new Date(), 'yyyy-MM-dd');
    updates.paid_amount = fee.amountDue; // Mark as fully paid
  }

  // Clear payment date if moving away from Paid status
  if (newStatus !== 'Paid' && fee.paymentDate) {
    updates.payment_date = null;
  }

  const { error: updateError } = await supabase
    .from('student_fees')
    .update(updates)
    .eq('id', feeId);

  if (updateError) {
    throw new Error(`Failed to update fee status: ${updateError.message}`);
  }
  
  const { data: updatedFeeData, error: refetchError } = await supabase
    .from('student_fees')
    .select('*')
    .eq('id', feeId)
    .single();

  if (refetchError || !updatedFeeData) return null;
  
  const updatedFee = mapFeeFromSupabase(updatedFeeData);

  revalidatePath('/fee-management');
  revalidatePath(`/invoice/${feeId}`);
  revalidatePath(`/my-courses/${updatedFee.courseId}`);
  revalidatePath('/financial-reports');
  revalidatePath('/my-fees');
  
  return JSON.parse(JSON.stringify(updatedFee));
}

export async function deleteStudentFee(feeId: string, idToken: string): Promise<{ success: boolean }> {
  await requireAuth(idToken, ['admin', 'accountant']);
  
  // Check if fee exists
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feeData, error: fetchError } = await supabase
    .from('student_fees')
    .select('*')
    .eq('id', feeId)
    .single();

  if (fetchError || !feeData) {
    throw new Error("Fee record not found.");
  }

  const fee = mapFeeFromSupabase(feeData);

  // Delete the fee record
  const { error: deleteError } = await supabase
    .from('student_fees')
    .delete()
    .eq('id', feeId);

  if (deleteError) {
    throw new Error(`Failed to delete fee record: ${deleteError.message}`);
  }

  revalidatePath('/fee-management');
  revalidatePath('/financial-reports');
  revalidatePath('/my-fees');
  if (fee.courseId) {
    revalidatePath(`/my-courses/${fee.courseId}`);
  }
  
  return { success: true };
}

export async function sendOverdueFeeReminders(idToken: string): Promise<{ count: number; details?: string }> {
    await requireAuth(idToken, ['admin', 'accountant']);

    const todayString = format(new Date(), 'yyyy-MM-dd');

    // Get all pending and partially paid fees
    
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feesData, error } = await supabase
        .from('student_fees')
        .select('*')
        .in('status', ['pending', 'partial']);

    if (error) {
        throw new Error(`Failed to fetch fees: ${error.message}`);
    }

    // Convert to StudentFee format and filter by due date in memory
    const allFees = feesData ? feesData.map(mapFeeFromSupabase) : [];

    const overdueFees = allFees.filter(fee => {
        return fee.dueDate < todayString;
    });

    if (overdueFees.length === 0) {
        return { count: 0, details: 'No overdue fees found in the system' };
    }

    let remindersSent = 0;
    let emailErrors = 0;
    const notificationPromises = [];

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    for (const feeData of overdueFees) {
        const fee = feeData as StudentFee;
        
        try {
            // Get user profile from Supabase
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('email, full_name')
                .eq('id', fee.studentId)
                .single();

            if (!profileError && profile?.email) {
                const studentEmail = profile.email;
                const invoiceUrl = `${baseUrl}/invoice/${fee.id}`;

                const emailPromise = sendEmail({
                    to: studentEmail,
                    subject: `URGENT: Fee Payment Overdue for ${fee.courseName}`,
                    reactElement: React.createElement(OverdueFeeReminderEmail, {
                        studentName: fee.studentName,
                        courseName: fee.courseName,
                        feeDescription: fee.feeDescription,
                        amountDue: fee.amountDue - fee.amountPaid,
                        dueDate: fee.dueDate,
                        invoiceUrl: invoiceUrl,
                    }),
                }).then(result => {
                    if (!result.success) {
                        console.error(`Failed to send email to ${studentEmail}:`, result.error);
                        emailErrors++;
                    }
                    return result;
                }).catch(error => {
                    console.error(`Exception sending email to ${studentEmail}:`, error);
                    emailErrors++;
                    return { success: false, error: error.message };
                });

                notificationPromises.push(emailPromise);

                const notificationPromise = createNotification({
                    userId: fee.studentId,
                    message: `Payment for "${fee.feeDescription}" is overdue. Amount: ₹${(fee.amountDue - fee.amountPaid).toFixed(2)}`,
                    link: `/invoice/${fee.id}`
                }).catch(err => {
                    console.error(`Failed to create notification for fee ${fee.id}:`, err);
                });
                notificationPromises.push(notificationPromise);

                // Update fee status to overdue
                const { error: updateError } = await supabase
                    .from('student_fees')
                    .update({ status: 'overdue' })
                    .eq('id', fee.id);

                if (updateError) {
                    console.error(`Failed to update fee status to overdue for fee ${fee.id}:`, updateError);
                }

                remindersSent++;
            } else {
                console.warn(`No email found for student ${fee.studentId}`);
            }
        } catch (error) {
            console.error(`Failed to process reminder for fee ${fee.id} and student ${fee.studentId}:`, error);
        }
    }

    await Promise.all(notificationPromises);

    if (remindersSent > 0) {
        revalidatePath('/fee-management');
        revalidatePath('/financial-reports');
    }

    const details = emailErrors > 0
        ? `${remindersSent} reminders processed, ${emailErrors} email errors occurred`
        : `${remindersSent} reminders sent successfully`;

    return { count: remindersSent, details };
}

/**
 * Send fee reminders to all students with pending or partially paid fees (not just overdue)
 * This allows admins to manually send reminders at any time
 */
export async function sendFeeReminders(idToken: string): Promise<{ count: number; details?: string }> {
    await requireAuth(idToken, ['admin', 'accountant']);



    // Get all pending and partially paid fees (regardless of due date)
    
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feesData, error } = await supabase
        .from('student_fees')
        .select('*')
        .in('status', ['pending', 'partial']);

    if (error) {
        throw new Error(`Failed to fetch fees: ${error.message}`);
    }

    // Convert to StudentFee format
    const allFees = feesData ? feesData.map(mapFeeFromSupabase) : [];

    if (allFees.length === 0) {
        return { count: 0, details: 'No pending or partially paid fees found in the system' };
    }

    let remindersSent = 0;
    let emailErrors = 0;
    const notificationPromises = [];

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    for (const feeData of allFees) {
        const fee = feeData as StudentFee;

        try {
            // Get user profile from Supabase
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('email, full_name')
                .eq('id', fee.studentId)
                .single();

            if (!profileError && profile?.email) {
                const studentEmail = profile.email;
                const invoiceUrl = `${baseUrl}/invoice/${fee.id}`;

                const emailPromise = sendEmail({
                    to: studentEmail,
                    subject: `Fee Payment Reminder for ${fee.courseName}`,
                    reactElement: React.createElement(FeeReminderEmail, {
                        studentName: fee.studentName,
                        courseName: fee.courseName,
                        feeDescription: fee.feeDescription,
                        amountDue: fee.amountDue - fee.amountPaid,
                        dueDate: fee.dueDate,
                        invoiceUrl: invoiceUrl,
                    }),
                }).then(result => {
                    if (!result.success) {
                        console.error(`Failed to send fee reminder email to ${studentEmail}:`, result.error);
                        emailErrors++;
                    }
                    return result;
                }).catch(error => {
                    console.error(`Exception sending fee reminder email to ${studentEmail}:`, error);
                    emailErrors++;
                    return { success: false, error: error.message };
                });

                notificationPromises.push(emailPromise);

                const notificationPromise = createNotification({
                    userId: fee.studentId,
                    message: `Reminder: Payment for "${fee.feeDescription}" is due. Amount: ₹${(fee.amountDue - fee.amountPaid).toFixed(2)}`,
                    link: `/invoice/${fee.id}`
                }).catch(err => {
                    console.error(`Failed to create notification for fee ${fee.id}:`, err);
                });
                notificationPromises.push(notificationPromise);

                remindersSent++;
            } else {
                console.warn(`No email found for student ${fee.studentId}`);
            }
        } catch (error) {
            console.error(`Failed to process fee reminder for fee ${fee.id} and student ${fee.studentId}:`, error);
        }
    }

    await Promise.all(notificationPromises);

    if (remindersSent > 0) {
        revalidatePath('/fee-management');
        revalidatePath('/financial-reports');
    }

    const details = emailErrors > 0
        ? `${remindersSent} fee reminders processed, ${emailErrors} email errors occurred`
        : `${remindersSent} fee reminders sent successfully`;

    console.log(`Fee reminder process completed: ${details}`);
    return { count: remindersSent, details };
}

/**
 * Update the due date of a specific fee
 */
/**
 * Secure version of updateFeeStatus
 */
export async function updateFeeStatusSecure(feeId: string, newStatus: FeeStatus): Promise<StudentFee> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    if (!isValidUUID(feeId)) {
      throw new ValidationError('Invalid fee ID format');
    }

    const validatedData = updateFeeStatusSchema.parse({ feeId, newStatus });
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();

    const { data: feeData, error: fetchError } = await supabase
      .from('student_fees')
      .select('*')
      .eq('id', validatedData.feeId)
      .single();

    if (fetchError || !feeData) {
      throw new NotFoundError('Fee record');
    }
    
    const fee = mapFeeFromSupabase(feeData);

    const updates: Record<string, unknown> = { 
      status: newStatus === 'Paid' ? 'paid' : newStatus === 'Partially Paid' ? 'partial' : newStatus === 'Overdue' ? 'overdue' : 'pending'
    };

    if (newStatus === 'Paid') {
      updates.payment_date = fee.paymentDate || formatDateSafely(new Date());
      updates.amount_paid = fee.amountDue;
    }

    if (newStatus !== 'Paid' && fee.paymentDate) {
      updates.payment_date = null;
    }

    const { error: updateError } = await supabase
      .from('student_fees')
      .update(updates)
      .eq('id', validatedData.feeId);

    if (updateError) {
      handleServerActionError(updateError, 'updateFeeStatusSecure');
    }
    
    const { data: updatedFeeData, error: refetchError } = await supabase
      .from('student_fees')
      .select('*')
      .eq('id', validatedData.feeId)
      .single();

    if (refetchError || !updatedFeeData) {
      throw new NotFoundError('Updated fee record');
    }
    
    const updatedFee = mapFeeFromSupabase(updatedFeeData);

    revalidatePath('/fee-management');
    revalidatePath(`/invoice/${validatedData.feeId}`);
    revalidatePath(`/my-courses/${updatedFee.courseId}`);
    revalidatePath('/financial-reports');
    revalidatePath('/my-fees');
    
    return updatedFee;
  } catch (error) {
    handleServerActionError(error, 'updateFeeStatusSecure');
  }
}

/**
 * Secure version of deleteStudentFee
 */
export async function deleteStudentFeeSecure(feeId: string): Promise<{ success: boolean }> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    if (!isValidUUID(feeId)) {
      throw new ValidationError('Invalid fee ID format');
    }
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();

    const { data: feeData, error: fetchError } = await supabase
      .from('student_fees')
      .select('*')
      .eq('id', feeId)
      .single();

    if (fetchError || !feeData) {
      throw new NotFoundError('Fee record');
    }

    const fee = mapFeeFromSupabase(feeData);

    const { error: deleteError } = await supabase
      .from('student_fees')
      .delete()
      .eq('id', feeId);

    if (deleteError) {
      handleServerActionError(deleteError, 'deleteStudentFeeSecure');
    }

    revalidatePath('/fee-management');
    revalidatePath('/financial-reports');
    revalidatePath('/my-fees');
    if (fee.courseId) {
      revalidatePath(`/my-courses/${fee.courseId}`);
    }
    
    return { success: true };
  } catch (error) {
    handleServerActionError(error, 'deleteStudentFeeSecure');
  }
}

/**
 * Secure version of recordManualPayment
 */
export async function recordManualPaymentSecure(paymentData: {
  feeId: string;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: PaymentTransaction['paymentMethod'];
  notes?: string;
}): Promise<StudentFee> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    const validatedData = recordPaymentSchema.parse({
      feeId: paymentData.feeId,
      amount: paymentData.amountPaid,
      paymentMethod: paymentData.paymentMethod,
      notes: paymentData.notes,
    });

    return await recordManualPayment({
      feeId: validatedData.feeId,
      amountPaid: validatedData.amount,
      paymentDate: paymentData.paymentDate,
      paymentMethod: validatedData.paymentMethod,
      notes: validatedData.notes,
    });
  } catch (error) {
    handleServerActionError(error, 'recordManualPaymentSecure');
  }
}

/**
 * Secure version of updateFeeDueDate
 */
export async function updateFeeDueDateSecure(feeId: string, newDueDate: string): Promise<StudentFee> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    if (!isValidUUID(feeId)) {
      throw new ValidationError('Invalid fee ID format');
    }

    if (!newDueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      throw new ValidationError('Due date must be in YYYY-MM-DD format');
    }

    const supabase = await createServerSupabaseClient();

    const { data: feeData, error: fetchError } = await supabase
      .from('student_fees')
      .select('*')
      .eq('id', feeId)
      .single();

    if (fetchError || !feeData) {
      throw new NotFoundError('Fee record');
    }

    const { error: updateError } = await supabase
      .from('student_fees')
      .update({ due_date: newDueDate })
      .eq('id', feeId);

    if (updateError) {
      handleServerActionError(updateError, 'updateFeeDueDateSecure');
    }

    const { data: updatedFeeData, error: refetchError } = await supabase
      .from('student_fees')
      .select('*')
      .eq('id', feeId)
      .single();

    if (refetchError || !updatedFeeData) {
      throw new NotFoundError('Updated fee record');
    }

    const updatedFee = mapFeeFromSupabase(updatedFeeData);

    revalidatePath('/fee-management');
    revalidatePath(`/invoice/${feeId}`);
    revalidatePath(`/my-courses/${updatedFee.courseId}`);
    revalidatePath('/my-fees');

    return updatedFee;
  } catch (error) {
    handleServerActionError(error, 'updateFeeDueDateSecure');
  }
}

/**
 * Secure version of sendOverdueFeeReminders
 */
export async function sendOverdueFeeRemindersSecure(): Promise<{ count: number; details?: string }> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    const todayString = formatDateSafely(new Date());
    const supabase = await createServerSupabaseClient();

    const { data: feesData, error } = await supabase
      .from('student_fees')
      .select('*')
      .in('status', ['pending', 'partial']);

    if (error) {
      handleServerActionError(error, 'sendOverdueFeeRemindersSecure');
    }

    const allFees = feesData ? feesData.map(mapFeeFromSupabase) : [];
    const overdueFees = allFees.filter(fee => fee.dueDate < todayString);

    if (overdueFees.length === 0) {
      return { count: 0, details: 'No overdue fees found in the system' };
    }

    let remindersSent = 0;
    let emailErrors = 0;
    const notificationPromises = [];

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    for (const fee of overdueFees) {
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('email, full_name')
          .eq('id', fee.studentId)
          .single();

        if (!profileError && profile?.email) {
          const studentEmail = profile.email;
          const invoiceUrl = `${baseUrl}/invoice/${fee.id}`;

          const emailPromise = sendEmail({
            to: studentEmail,
            subject: `URGENT: Fee Payment Overdue for ${fee.courseName}`,
            reactElement: React.createElement(OverdueFeeReminderEmail, {
              studentName: fee.studentName,
              courseName: fee.courseName,
              feeDescription: fee.feeDescription,
              amountDue: fee.amountDue - fee.amountPaid,
              dueDate: fee.dueDate,
              invoiceUrl: invoiceUrl,
            }),
          }).catch(error => {
            console.error(`Exception sending email to ${studentEmail}:`, error);
            emailErrors++;
            return { success: false, error: error.message };
          });

          notificationPromises.push(emailPromise);

          const notificationPromise = createNotification({
            userId: fee.studentId,
            message: `Payment for "${fee.feeDescription}" is overdue. Amount: ₹${(fee.amountDue - fee.amountPaid).toFixed(2)}`,
            link: `/invoice/${fee.id}`
          }).catch(err => {
            console.error(`Failed to create notification for fee ${fee.id}:`, err);
          });
          notificationPromises.push(notificationPromise);

          const { error: updateError } = await supabase
            .from('student_fees')
            .update({ status: 'overdue' })
            .eq('id', fee.id);

          if (updateError) {
            console.error(`Failed to update fee status to overdue for fee ${fee.id}:`, updateError);
          }

          remindersSent++;
        } else {
          console.warn(`No email found for student ${fee.studentId}`);
        }
      } catch (error) {
        console.error(`Failed to process reminder for fee ${fee.id} and student ${fee.studentId}:`, error);
      }
    }

    await Promise.all(notificationPromises);

    if (remindersSent > 0) {
      revalidatePath('/fee-management');
      revalidatePath('/financial-reports');
    }

    const details = emailErrors > 0
      ? `${remindersSent} reminders processed, ${emailErrors} email errors occurred`
      : `${remindersSent} reminders sent successfully`;

    return { count: remindersSent, details };
  } catch (error) {
    handleServerActionError(error, 'sendOverdueFeeRemindersSecure');
  }
}

/**
 * Secure version of sendFeeReminders
 */
export async function sendFeeRemindersSecure(): Promise<{ count: number; details?: string }> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin', 'accountant']);
    
    const supabase = await createServerSupabaseClient();

    const { data: feesData, error } = await supabase
      .from('student_fees')
      .select('*')
      .in('status', ['pending', 'partial']);

    if (error) {
      handleServerActionError(error, 'sendFeeRemindersSecure');
    }

    const allFees = feesData ? feesData.map(mapFeeFromSupabase) : [];

    if (allFees.length === 0) {
      return { count: 0, details: 'No pending or partially paid fees found in the system' };
    }

    let remindersSent = 0;
    let emailErrors = 0;
    const notificationPromises = [];

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    for (const fee of allFees) {
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('email, full_name')
          .eq('id', fee.studentId)
          .single();

        if (!profileError && profile?.email) {
          const studentEmail = profile.email;
          const invoiceUrl = `${baseUrl}/invoice/${fee.id}`;

          const emailPromise = sendEmail({
            to: studentEmail,
            subject: `Fee Payment Reminder for ${fee.courseName}`,
            reactElement: React.createElement(FeeReminderEmail, {
              studentName: fee.studentName,
              courseName: fee.courseName,
              feeDescription: fee.feeDescription,
              amountDue: fee.amountDue - fee.amountPaid,
              dueDate: fee.dueDate,
              invoiceUrl: invoiceUrl,
            }),
          }).catch(error => {
            console.error(`Exception sending fee reminder email to ${studentEmail}:`, error);
            emailErrors++;
            return { success: false, error: error.message };
          });

          notificationPromises.push(emailPromise);

          const notificationPromise = createNotification({
            userId: fee.studentId,
            message: `Reminder: Payment for "${fee.feeDescription}" is due. Amount: ₹${(fee.amountDue - fee.amountPaid).toFixed(2)}`,
            link: `/invoice/${fee.id}`
          }).catch(err => {
            console.error(`Failed to create notification for fee ${fee.id}:`, err);
          });
          notificationPromises.push(notificationPromise);

          remindersSent++;
        } else {
          console.warn(`No email found for student ${fee.studentId}`);
        }
      } catch (error) {
        console.error(`Failed to process fee reminder for fee ${fee.id} and student ${fee.studentId}:`, error);
      }
    }

    await Promise.all(notificationPromises);

    if (remindersSent > 0) {
      revalidatePath('/fee-management');
      revalidatePath('/financial-reports');
    }

    const details = emailErrors > 0
      ? `${remindersSent} fee reminders processed, ${emailErrors} email errors occurred`
      : `${remindersSent} fee reminders sent successfully`;

    console.log(`Fee reminder process completed: ${details}`);
    return { count: remindersSent, details };
  } catch (error) {
    handleServerActionError(error, 'sendFeeRemindersSecure');
  }
}

export async function updateFeeDueDate(feeId: string, newDueDate: string, idToken: string): Promise<StudentFee | null> {
    await requireAuth(idToken, ['admin', 'accountant']);

    
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feeData, error: fetchError } = await supabase
        .from('student_fees')
        .select('*')
        .eq('id', feeId)
        .single();

    if (fetchError || !feeData) return null;

    const { error: updateError } = await supabase
        .from('student_fees')
        .update({ due_date: newDueDate })
        .eq('id', feeId);

    if (updateError) {
        throw new Error(`Failed to update due date: ${updateError.message}`);
    }

    const { data: updatedFeeData, error: refetchError } = await supabase
        .from('student_fees')
        .select('*')
        .eq('id', feeId)
        .single();

    if (refetchError || !updatedFeeData) return null;

    const updatedFee = mapFeeFromSupabase(updatedFeeData);

    // Create notification for student
    try {
        await createNotification({
            userId: updatedFee.studentId,
            message: `Due date for "${updatedFee.feeDescription}" has been updated to ${format(new Date(newDueDate), 'PP')}.`,
            link: `/invoice/${feeId}`
        });
    } catch (notifError) {
        console.error("Failed to create notification for due date update:", notifError);
    }

    revalidatePath('/fee-management');
    revalidatePath('/my-fees');
    return JSON.parse(JSON.stringify(updatedFee));
}

export async function generateFeeForEnrolledStudents(
  courseId: string, 
  feeItem: FeeItem, 
  idToken: string
): Promise<{ success: boolean; count: number }> {
  await requireAuth(idToken, ['admin']);

  // Get course data
  
  const supabase = await createServerSupabaseClient();

  const { data: courseData, error: courseError } = await supabase
    .from('courses')
    .select('*')
    .eq('id', courseId)
    .single();

  if (courseError || !courseData) {
    throw new Error('Course not found.');
  }

  // Get accepted applications for this course
  const { data: applicationsData, error: applicationsError } = await supabase
    .from('applications')
    .select('*')
    .eq('status', 'Accepted')
    .eq('desired_course', courseId);

  if (applicationsError) {
    throw new Error(`Failed to fetch applications: ${applicationsError.message}`);
  }

  if (!applicationsData || applicationsData.length === 0) {
    return { success: true, count: 0 };
  }
  
  let generatedCount = 0;
  const notificationPromises = [];
  const totalAmount = (feeItem.tuitionFee || 0) + (feeItem.examFee || 0) + (feeItem.otherFee || 0);
  const systemSettings = await getSystemSettings();

  for (const applicationData of applicationsData) {
    if (!applicationData.user_id) continue;

    // Check if fee already exists for this student and course
    const { data: existingFees, error: feeCheckError } = await supabase
      .from('student_fees')
      .select('id')
      .eq('student_id', applicationData.user_id)
      .eq('course_id', courseId);

    if (feeCheckError) {
      console.error(`Error checking existing fees for student ${applicationData.user_id}:`, feeCheckError);
      continue;
    }

    // Check if a fee with the same description already exists
    const _hasSimilarFee = existingFees?.some(_fee => {
      // This is a simplified check - you might want to make it more sophisticated
      return true; // For now, we'll assume we want to check fee items more carefully
    });

    if (existingFees && existingFees.length > 0) {

      continue;
    }

    const newFeeData = {
      student_id: applicationData.user_id,
      course_id: courseId,
      student_name: applicationData.full_name,
      course_name: courseData.name,
      fee_description: feeItem.name,
      amount_due: totalAmount,
      amount_paid: 0,
      tuition_fee: feeItem.tuitionFee || 0,
      exam_fee: feeItem.examFee || 0,
      other_fee: feeItem.otherFee || 0,
      status: 'Pending',
      due_date: format(addDays(new Date(), systemSettings.defaultDueDateDays), 'yyyy-MM-dd'),
    };

    const { data: insertedFee, error: insertError } = await supabase
      .from('student_fees')
      .insert(newFeeData)
      .select()
      .single();

    if (insertError) {
      console.error(`Failed to create fee for student ${applicationData.user_id}:`, insertError);
      continue;
    }

    const notificationPromise = createNotification({
        userId: applicationData.user_id,
        message: `A new fee of ₹${totalAmount.toFixed(2)} for "${feeItem.name}" has been added.`,
        link: `/invoice/${insertedFee.id}`
    }).catch(err => console.error(`Failed to create notification for student ${applicationData.user_id}:`, err));
    notificationPromises.push(notificationPromise);
    
    generatedCount++;
  }

  if (generatedCount > 0) {
    await Promise.all(notificationPromises);
    
    revalidatePath('/fee-management');
    revalidatePath('/my-fees');
    revalidatePath('/financial-reports');
  }

  return { success: true, count: generatedCount };
}

export interface FinancialReportFilters {
  startDate?: string;
  endDate?: string;
  courseId?: string;
  status?: FeeStatus;
}

export async function getFinancialReportData(filters: FinancialReportFilters, idToken: string): Promise<StudentFee[]> {
  await requireAuth(idToken, ['admin', 'accountant']);

  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  // Get all fee data
  const { data: feesData, error } = await supabase
    .from('student_fees')
    .select('*');

  if (error) {
    throw new Error(`Failed to fetch fees for financial report: ${error.message}`);
  }

  if (!feesData || feesData.length === 0) {
    return [];
  }

  let fees = feesData.map(mapFeeFromSupabase);

  // Apply client-side filtering
  if (filters.status) {
    fees = fees.filter(fee => fee.status === filters.status);
  }

  if (filters.courseId) {
    fees = fees.filter(fee => fee.courseId === filters.courseId);
  }

  if (filters.startDate) {
    fees = fees.filter(fee => fee.dueDate >= filters.startDate!);
  }

  if (filters.endDate) {
    fees = fees.filter(fee => fee.dueDate <= filters.endDate!);
  }

  // Sort client-side
  fees.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

  return JSON.parse(JSON.stringify(fees));
}

// --- Payment Transaction Actions ---

export async function getPaymentTransactionsByFeeId(feeId: string, idToken: string): Promise<PaymentTransaction[]> {
  await requireAuth(idToken, ['admin', 'accountant']);

  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: transactionsData, error } = await supabase
    .from('payment_transactions')
    .select('*')
    .eq('fee_id', feeId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch payment transactions: ${error.message}`);
  }

  if (!transactionsData || transactionsData.length === 0) {
    return [];
  }

  const transactions: PaymentTransaction[] = transactionsData.map(data => ({
    id: data.id,
    feeId: data.fee_id,
    studentId: data.student_id || '',
    studentName: data.student_name || '',
    amount: data.amount,
    paymentDate: data.created_at ? new Date(data.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    paymentMethod: data.payment_method,
    transactionId: data.transaction_id,
    notes: data.notes,
    recordedBy: data.recorded_by || 'System',
    recordedAt: data.created_at || new Date().toISOString(),
  }));

  return JSON.parse(JSON.stringify(transactions));
}

export async function getAllPaymentTransactions(idToken: string): Promise<PaymentTransaction[]> {
  await requireAuth(idToken, ['admin', 'accountant']);

  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: transactionsData, error } = await supabase
    .from('payment_transactions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch payment transactions: ${error.message}`);
  }

  if (!transactionsData || transactionsData.length === 0) {
    return [];
  }

  const transactions: PaymentTransaction[] = transactionsData.map(data => ({
    id: data.id,
    feeId: data.fee_id,
    studentId: data.student_id || '',
    studentName: data.student_name || '',
    amount: data.amount,
    paymentDate: data.created_at ? new Date(data.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    paymentMethod: data.payment_method,
    transactionId: data.transaction_id,
    notes: data.notes,
    recordedBy: data.recorded_by || 'System',
    recordedAt: data.created_at || new Date().toISOString(),
  }));

  return JSON.parse(JSON.stringify(transactions));
}

export async function getCoursesWithFees(idToken: string): Promise<Course[]> {
  await requireAuth(idToken, ['admin', 'accountant']);

  // Get all fee records to find which courses have fees
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: feesData, error: feesError } = await supabase
    .from('student_fees')
    .select('course_id');

  if (feesError) {
    throw new Error(`Failed to fetch fees: ${feesError.message}`);
  }

  if (!feesData || feesData.length === 0) {
    return [];
  }

  // Extract unique course IDs from fee records
  const courseIds = new Set<string>();
  feesData.forEach(fee => {
    if (fee.course_id) {
      courseIds.add(fee.course_id);
    }
  });

  if (courseIds.size === 0) {
    return [];
  }

  // Get course details for these course IDs
  const { data: coursesData, error: coursesError } = await supabase
    .from('courses')
    .select('*')
    .in('id', Array.from(courseIds));

  if (coursesError) {
    throw new Error(`Failed to fetch courses: ${coursesError.message}`);
  }

  if (!coursesData) {
    return [];
  }

  const courses: Course[] = coursesData.map(courseData => ({
    id: courseData.id,
    name: courseData.name,
    code: courseData.code || '',
    instructor: courseData.instructor || '',
    description: courseData.description,
    duration_months: courseData.duration_months,
    curriculum: courseData.curriculum || [],
    semesters: courseData.semesters || [],
    specializations: courseData.specializations || [],
    fee_structure: courseData.fee_structure || {},
    is_active: courseData.is_active,
    created_at: courseData.created_at,
    updated_at: courseData.updated_at,
  } as Course));

  return JSON.parse(JSON.stringify(courses));
}

// --- Course Fee Structure Actions ---

export async function getCourseFeeStructureByCourseId(courseId: string, idToken: string): Promise<CourseFeeStructure | null> {
  await requireAuth(idToken, ['admin']);
  
  // Check if course fee structure exists in the course record
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();

  const { data: courseData, error } = await supabase
    .from('courses')
    .select('fee_structure')
    .eq('id', courseId)
    .single();

  if (error || !courseData) {
    const newStructure: CourseFeeStructure = {
      id: courseId,
      courseId: courseId,
      items: [],
    };
    return JSON.parse(JSON.stringify(newStructure));
  }

  if (courseData.fee_structure && courseData.fee_structure.items) {
    const structure: CourseFeeStructure = {
      id: courseId,
      courseId: courseId,
      items: courseData.fee_structure.items,
    };
    return JSON.parse(JSON.stringify(structure));
  } else {
    const newStructure: CourseFeeStructure = {
      id: courseId,
      courseId: courseId,
      items: [],
    };
    return JSON.parse(JSON.stringify(newStructure));
  }
}

export async function saveCourseFeeStructure(courseId: string, items: FeeItem[], idToken: string): Promise<CourseFeeStructure | null> {
  await requireAuth(idToken, ['admin']);

  const sanitizedItems = items.map(item => ({
    id: item.id || `item-${Date.now()}-${Math.random().toString(36).substring(2,7)}`,
    name: item.name,
    tuitionFee: item.tuitionFee || 0,
    examFee: item.examFee || 0,
    otherFee: item.otherFee || 0,
  }));
  
  const structure: CourseFeeStructure = {
      id: courseId,
      courseId: courseId,
      items: sanitizedItems
  };

  // Save the fee structure to the courses table fee_structure column
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();
  
  // Update the course record with the fee structure
  const { error } = await supabase
    .from('courses')
    .update({ 
      fee_structure: { 
        items: sanitizedItems 
      } 
    })
    .eq('id', courseId);

  if (error) {
    console.error("Supabase error saving fee structure:", error);
    console.error("Error details:", JSON.stringify(error, null, 2));
    
    // Handle specific error cases
    if (error.code === '42P01') {
      throw new Error('Fee structure table does not exist. Please check database schema.');
    }
    
    const errorMessage = error.message || error.details || error.hint || 
                        (error.code ? `Database error code: ${error.code}` : 'Unknown database error');
    throw new Error(`Failed to save course fee structure: ${errorMessage}`);
  }

  revalidatePath(`/courses`);
  return JSON.parse(JSON.stringify(structure));
}
