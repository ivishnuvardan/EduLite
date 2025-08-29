
'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuthSecure } from '@/lib/server-auth';
import { z } from 'zod';
import { handleServerActionError } from '@/lib/errors';
import { 
  validatePaginationParams, 
  applyPagination, 
  applyTextSearch, 
  createPaginatedResult,
  validateSortField,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination';
import type { Lead } from '@/types';

// Input validation schemas
const createLeadSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format'),
  source: z.string().min(1, 'Source is required').max(50, 'Source must be less than 50 characters'),
  desiredCourse: z.string().optional(),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').optional(),
});

const updateLeadSchema = z.object({
  id: z.string().uuid('Invalid lead ID'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format'),
  source: z.string().min(1, 'Source is required').max(50, 'Source must be less than 50 characters'),
  status: z.enum(['New', 'Contacted', 'Qualified', 'Lost']),
  desiredCourse: z.string().optional(),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').optional(),
  inquiryDate: z.string(), // This should not be updated, but included for type compatibility
});

/**
 * Secure version of getLeads with pagination support
 */
export async function getLeadsSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<Lead>> {
  try {
    await requireAuthSecure(['admin', 'accountant']);
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();
    const params = validatePaginationParams(paginationParams || {});
    
    // Validate sort field
    const sortBy = validateSortField(params.sortBy, 'leads') || 'inquiry_date';
    const validatedParams = { ...params, sortBy };

    // Build base query
    let query = supabase
      .from('leads')
      .select('*', { count: 'exact' });

    // Apply search if provided
    if (validatedParams.search) {
      query = applyTextSearch(query, validatedParams.search, ['name', 'email', 'mobile_number']);
    }

    // Apply pagination and sorting
    query = applyPagination(query, validatedParams);

    const { data: leads, error, count } = await query;

    if (error) {
      handleServerActionError(error, 'getLeadsSecure');
    }

    // Transform database field names to match TypeScript interface
    const transformedLeads = (leads || []).map(lead => ({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.mobile_number,
      inquiryDate: lead.inquiry_date,
      source: lead.source,
      status: lead.status,
      desiredCourse: lead.desired_course,
      notes: lead.notes,
    }));

    return createPaginatedResult(transformedLeads, validatedParams, count || 0);
  } catch (error) {
    handleServerActionError(error, 'getLeadsSecure');
  }
}

/**
 * Fetches all leads from the Supabase database.
 * Requires admin privileges.
 * @returns A promise that resolves to an array of leads.
 */
export async function getLeads(): Promise<Lead[]> {
  try {
    // Use secure authentication
    await requireAuthSecure(['admin', 'accountant']);
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();
    
    const { data: leads, error } = await supabase
      .from('leads')
      .select('*')
      .order('inquiry_date', { ascending: false });

    if (error) {
      handleServerActionError(error, 'getLeads');
      return []; // This line will never be reached due to handleServerActionError throwing an error
    }

    // Transform database field names to match TypeScript interface
    const transformedLeads = (leads || []).map(lead => ({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.mobile_number,
      inquiryDate: lead.inquiry_date,
      source: lead.source,
      status: lead.status,
      desiredCourse: lead.desired_course,
      notes: lead.notes,
    }));

    return transformedLeads;
  } catch (error: unknown) {
    console.error("Error fetching leads:", error);
    
    // Provide more specific error messages
    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Please check your internet connection and try again.");
    }
    
    if (error instanceof Error && error.message?.includes('Database error:')) {
      throw error; // Re-throw database errors as-is
    }
    
    throw new Error("An unexpected error occurred while fetching leads. Please try again.");
  }
}

/**
 * Creates a new lead in the Supabase database.
 * This action is public to support the QR code lead capture form.
 * @param leadData The data for the new lead.
 * @returns A promise that resolves to the newly created lead.
 */
export async function createLead(leadData: Omit<Lead, 'id' | 'inquiryDate' | 'status'>): Promise<Lead> {
  // Validate input data
  const validatedData = createLeadSchema.parse(leadData);
  
  // Use service client for public lead creation (bypasses RLS)
  const supabase = createServiceSupabaseClient();
  
  // Extract course ID from potential "courseId:specialization" format
  const extractCourseId = (courseValue: string | undefined) => {
    if (!courseValue || courseValue === '_none_') return null;
    return courseValue.includes(':') ? courseValue.split(':')[0] : courseValue;
  };
  
  const newLeadData = {
    name: validatedData.name,
    email: validatedData.email,
    mobile_number: validatedData.phone,
    source: validatedData.source,
    desired_course: extractCourseId(validatedData.desiredCourse),
    notes: validatedData.notes,
    inquiry_date: new Date().toISOString().split('T')[0],
    status: 'New', // Default status for new leads
  };

  const { data: createdLead, error } = await supabase
    .from('leads')
    .insert(newLeadData)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create lead: ${error.message}`);
  }

  revalidatePath('/dashboard');
  return {
    id: createdLead.id,
    name: createdLead.name,
    email: createdLead.email,
    phone: createdLead.mobile_number,
    inquiryDate: createdLead.inquiry_date,
    source: createdLead.source,
    status: createdLead.status,
    desiredCourse: createdLead.desired_course,
    notes: createdLead.notes,
  };
}

/**
 * Updates an existing lead in the Supabase database.
 * Requires admin privileges.
 * @param leadData The complete lead object with updated data.
 * @returns A promise that resolves to the updated lead, or null if not found.
 */
export async function updateLead(leadData: Lead): Promise<Lead | null> {
  // Use secure authentication
  await requireAuthSecure(['admin', 'accountant']);
  
  // Validate input data
  const validatedData = updateLeadSchema.parse(leadData);
  
  try {
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();

    // Destructure to separate the ID and the inquiryDate, which should NOT be updated.
    const { id, inquiryDate: _inquiryDate, ...dataToUpdate } = validatedData;
    
    // Extract course ID from potential "courseId:specialization" format
    const extractCourseId = (courseValue: string | undefined) => {
      if (!courseValue || courseValue === '_none_') return null;
      return courseValue.includes(':') ? courseValue.split(':')[0] : courseValue;
    };

    console.log("Updating lead with desired course:", dataToUpdate.desiredCourse);
    const extractedCourseId = extractCourseId(dataToUpdate.desiredCourse);
    console.log("Extracted course ID:", extractedCourseId);

    const updateData = {
      name: dataToUpdate.name,
      email: dataToUpdate.email,
      mobile_number: dataToUpdate.phone,
      source: dataToUpdate.source,
      status: dataToUpdate.status,
      desired_course: extractedCourseId,
      notes: dataToUpdate.notes,
    };

    const { data: updatedLead, error } = await supabase
      .from('leads')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error("Supabase error updating lead:", error);
      throw new Error(`Database error: ${error.message}`);
    }

    if (!updatedLead) {
      throw new Error("Lead not found or could not be updated");
    }

    revalidatePath('/dashboard');
    return {
      id: updatedLead.id,
      name: updatedLead.name,
      email: updatedLead.email,
      phone: updatedLead.mobile_number,
      inquiryDate: updatedLead.inquiry_date,
      source: updatedLead.source,
      status: updatedLead.status,
      desiredCourse: updatedLead.desired_course,
      notes: updatedLead.notes,
    };
  } catch (error: unknown) {
    console.error("Error updating lead:", error);
    
    // Provide more specific error messages
    if (error instanceof Error && error.message?.includes('fetch failed')) {
      throw new Error("Network connection failed. Please check your internet connection and try again.");
    }
    
    if (error instanceof Error && error.message?.includes('Database error:')) {
      throw error; // Re-throw database errors as-is
    }
    
    throw new Error("An unexpected error occurred while updating the lead. Please try again.");
  }
}

/**
 * Deletes a lead from the Supabase database.
 * Requires admin privileges.
 * @param leadId The ID of the lead to delete.
 * @returns A promise that resolves to an object indicating success.
 */
export async function deleteLead(leadId: string): Promise<{ success: boolean }> {
  // Use secure authentication
  await requireAuthSecure(['admin']);
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();
  
  const { error } = await supabase
    .from('leads')
    .delete()
    .eq('id', leadId);

  if (error) {
    throw new Error(`Failed to delete lead: ${error.message}`);
  }
  
  revalidatePath('/dashboard');
  return { success: true };
}
/**
 * Secure version of updateLead with comprehensive validation
 */
export async function updateLeadSecure(leadData: Lead): Promise<Lead | null> {
  try {
    await requireAuthSecure(['admin', 'accountant']);
    
    // Validate input data
    const validatedData = updateLeadSchema.parse(leadData);
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();

    // Destructure to separate the ID and the inquiryDate, which should NOT be updated.
    const { id, inquiryDate: _inquiryDate, ...dataToUpdate } = validatedData;
    
    // Extract course ID from potential "courseId:specialization" format
    const extractCourseId = (courseValue: string | undefined) => {
      if (!courseValue || courseValue === '_none_') return null;
      return courseValue.includes(':') ? courseValue.split(':')[0] : courseValue;
    };

    const extractedCourseId = extractCourseId(dataToUpdate.desiredCourse);

    const updateData = {
      name: dataToUpdate.name,
      email: dataToUpdate.email,
      mobile_number: dataToUpdate.phone,
      source: dataToUpdate.source,
      status: dataToUpdate.status,
      desired_course: extractedCourseId,
      notes: dataToUpdate.notes,
    };

    const { data: updatedLead, error } = await supabase
      .from('leads')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'updateLeadSecure');
    }

    if (!updatedLead) {
      throw new Error("Lead not found or could not be updated");
    }

    revalidatePath('/dashboard');
    return {
      id: updatedLead.id,
      name: updatedLead.name,
      email: updatedLead.email,
      phone: updatedLead.mobile_number,
      inquiryDate: updatedLead.inquiry_date,
      source: updatedLead.source,
      status: updatedLead.status,
      desiredCourse: updatedLead.desired_course,
      notes: updatedLead.notes,
    };
  } catch (error) {
    handleServerActionError(error, 'updateLeadSecure');
  }
}

/**
 * Secure version of createLead with comprehensive validation
 */
export async function createLeadSecure(leadData: Omit<Lead, 'id' | 'inquiryDate' | 'status'>): Promise<Lead> {
  try {
    await requireAuthSecure(['admin', 'accountant']);
    
    // Validate input data
    const validatedData = createLeadSchema.parse(leadData);
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();
    
    // Extract course ID from potential "courseId:specialization" format
    const extractCourseId = (courseValue: string | undefined) => {
      if (!courseValue || courseValue === '_none_') return null;
      return courseValue.includes(':') ? courseValue.split(':')[0] : courseValue;
    };
    
    const newLeadData = {
      name: validatedData.name,
      email: validatedData.email,
      mobile_number: validatedData.phone,
      source: validatedData.source,
      desired_course: extractCourseId(validatedData.desiredCourse),
      notes: validatedData.notes,
      inquiry_date: new Date().toISOString().split('T')[0],
      status: 'New', // Default status for new leads
    };

    const { data: newLead, error } = await supabase
      .from('leads')
      .insert(newLeadData)
      .select()
      .single();

    if (error) {
      handleServerActionError(error, 'createLeadSecure');
      return {} as Lead; // This line will never be reached due to handleServerActionError throwing an error
    }

    revalidatePath('/dashboard');
    return {
      id: newLead.id,
      name: newLead.name,
      email: newLead.email,
      phone: newLead.mobile_number,
      inquiryDate: newLead.inquiry_date,
      source: newLead.source,
      status: newLead.status,
      desiredCourse: newLead.desired_course,
      notes: newLead.notes,
    };
  } catch (error) {
    handleServerActionError(error, 'createLeadSecure');
  }
}

/**
 * Secure version of deleteLead
 */
export async function deleteLeadSecure(leadId: string): Promise<{ success: boolean }> {
  try {
    await requireAuthSecure(['admin']);
    
    if (!leadId) {
      throw new Error('Lead ID is required');
    }
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient();
    
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', leadId);

    if (error) {
      handleServerActionError(error, 'deleteLeadSecure');
    }
    
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    handleServerActionError(error, 'deleteLeadSecure');
  }
}