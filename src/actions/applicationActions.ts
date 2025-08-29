
'use server';

import { revalidatePath } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase';
import type { StudentApplication, EducationDetails, User } from '@/types';
import { getCourseById } from './courseActions';
import { getCourseFeeStructureByCourseId, createStudentFee, createStudentFeeSecure, type CreateStudentFeeData } from './feeActions';
import { format, addDays } from 'date-fns';
import { requireAuth, requireAuthSecure } from '@/lib/server-auth';
import React from 'react';
import { sendEmail } from '@/lib/email';
import ApplicationSubmittedEmail from '@/emails/ApplicationSubmittedEmail';
import ApplicationStatusChangeEmail from '@/emails/ApplicationStatusChangeEmail';
import { getSystemSettings } from './settingsActions';

import { createNotification } from './notificationActions';
import { z } from 'zod';
import { handleServerActionError, ValidationError, NotFoundError } from '@/lib/errors';
import { isValidUUID, formatDateSafely } from '@/lib/type-guards';
import { withTransaction } from '@/lib/database-transactions';
import { 
  validatePaginationParams, 
  applyPagination, 
  applyTextSearch, 
  createPaginatedResult,
  validateSortField,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination';

// Input validation schemas
const educationDetailsSchema = z.object({
  tenthCompletionYear: z.string().optional(),
  twelfthCompletionYear: z.string().optional(),
  diplomaCompletionYear: z.string().optional(),
  graduateCompletionYear: z.string().optional(),
  mastersCompletionYear: z.string().optional(),
});

const createApplicationSchema = z.object({
  userId: z.string().uuid('Invalid user ID').optional(),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100, 'Full name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  mobileNumber: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be in YYYY-MM-DD format'),
  motherName: z.string().min(2, 'Mother name must be at least 2 characters').max(100, 'Mother name must be less than 100 characters'),
  fatherName: z.string().min(2, 'Father name must be at least 2 characters').max(100, 'Father name must be less than 100 characters'),
  religion: z.string().max(50, 'Religion must be less than 50 characters'),
  desiredCourse: z.string().uuid('Invalid course ID'),
  specialization: z.string().max(100, 'Specialization must be less than 100 characters').optional(),
  previousEducation: z.array(z.string()).default([]),
  reference: z.string().max(200, 'Reference must be less than 200 characters'),
  educationDetails: educationDetailsSchema.optional(),
});

const updateApplicationStatusSchema = z.object({
  applicationId: z.string().uuid('Invalid application ID'),
  newStatus: z.enum(['Pending', 'Reviewed', 'Accepted', 'Rejected']),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
});



export type CreateApplicationData = Omit<StudentApplication, 'id' | 'applicationDate' | 'status'> & {
  educationDetails?: EducationDetails;
};

/**
 * Secure version of createApplication with comprehensive validation and transaction support
 */
export async function createApplicationSecure(applicationData: CreateApplicationData): Promise<StudentApplication> {
  try {
    // Validate input data
    const validatedData = createApplicationSchema.parse(applicationData);
    
    // Verify the course exists
    const course = await getCourseById(validatedData.desiredCourse);
    if (!course) {
      throw new NotFoundError('Course');
    }

    const result = await withTransaction(async (_transaction) => {
      const supabase = createServiceSupabaseClient();
      
      const applicationPayload = {
        user_id: validatedData.userId,
        desired_course: validatedData.desiredCourse,
        full_name: validatedData.fullName,
        email: validatedData.email,
        mobile_number: validatedData.mobileNumber,
        date_of_birth: validatedData.dateOfBirth,
        mother_name: validatedData.motherName,
        father_name: validatedData.fatherName,
        religion: validatedData.religion,
        previous_education: validatedData.previousEducation || [],
        education_details: {
          ...validatedData.educationDetails,
          previousEducation: validatedData.previousEducation || []
        },
        status: 'Pending',
        reference: validatedData.reference,
        application_date: formatDateSafely(new Date()),
      };

      const { data: newApplication, error } = await supabase
        .from('applications')
        .insert(applicationPayload)
        .select()
        .single();

      if (error) {
        handleServerActionError(error, 'createApplicationSecure - application creation');
      }

      // Send confirmation email
      try {
        const settings = await getSystemSettings();
        if (settings.sendNewApplicationEmail) {
          await sendEmail({
            to: validatedData.email,
            subject: `Application Submitted - ${settings.institutionName}`,
            reactElement: React.createElement(ApplicationSubmittedEmail, {
              applicantName: validatedData.fullName,
              courseName: course.name,
              applicationDate: newApplication.applicationDate,
              applicationId: newApplication.id,
            }),
          });
        }
      } catch (emailError) {
        console.error('Failed to send application confirmation email:', emailError);
        // Don't fail the application creation if email fails
      }

      return {
        id: newApplication.id,
        userId: newApplication.user_id,
        fullName: newApplication.full_name,
        email: newApplication.email,
        mobileNumber: newApplication.mobile_number,
        dateOfBirth: newApplication.date_of_birth,
        motherName: newApplication.mother_name,
        fatherName: newApplication.father_name,
        religion: newApplication.religion,
        desiredCourse: newApplication.desired_course,
        specialization: validatedData.specialization,
        previousEducation: newApplication.previous_education || [],
        reference: newApplication.reference,
        applicationDate: newApplication.application_date || formatDateSafely(new Date()),
        status: newApplication.status as StudentApplication['status'],
        educationDetails: newApplication.education_details,
      };
    });

    revalidatePath('/applications');
    return result;
  } catch (error) {
    handleServerActionError(error, 'createApplicationSecure');
  }
}

// createApplication is public as it's part of the sign-up process
export async function createApplication(applicationData: CreateApplicationData): Promise<StudentApplication> {
  try {
    // Validate input data
    const validatedData = createApplicationSchema.parse(applicationData);
    
    const supabase = createServiceSupabaseClient();
    
    const applicationPayload = {
      user_id: validatedData.userId,
      desired_course: validatedData.desiredCourse,
      full_name: validatedData.fullName,
      email: validatedData.email,
      mobile_number: validatedData.mobileNumber,
      date_of_birth: validatedData.dateOfBirth,
      mother_name: validatedData.motherName,
      father_name: validatedData.fatherName,
      religion: validatedData.religion,
      previous_education: validatedData.previousEducation || [],
      education_details: {
        ...validatedData.educationDetails,
        previousEducation: validatedData.previousEducation || []
      },
      status: 'Pending',
      reference: validatedData.reference,
      application_date: formatDateSafely(new Date()),
    };

    const { data: newApplication, error } = await supabase
      .from('applications')
      .insert(applicationPayload)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create application: ${error.message}`);
  }

  if (!newApplication) {
      throw new Error("Could not retrieve created application data.");
  }

  // Map Supabase response to StudentApplication format
  const mappedApplication: StudentApplication = {
    id: newApplication.id,
    userId: newApplication.user_id,
    fullName: newApplication.full_name,
    email: newApplication.email,
    mobileNumber: newApplication.mobile_number,
    dateOfBirth: newApplication.date_of_birth,
    motherName: newApplication.mother_name,
    fatherName: newApplication.father_name,
    religion: newApplication.religion,
    desiredCourse: newApplication.desired_course,
    educationDetails: newApplication.education_details,
    reference: newApplication.reference,
    status: newApplication.status,
    applicationDate: newApplication.created_at ? new Date(newApplication.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  } as StudentApplication;
  
  // Send notification email to admin
  console.log('createApplication: About to fetch course with ID:', newApplication.desiredCourse);
  console.log('createApplication: newApplication object:', {
    id: newApplication.id,
    desiredCourse: newApplication.desiredCourse,
    fullName: newApplication.full_name
  });
  
  const course = await getCourseById(newApplication.desiredCourse);
  console.log('createApplication: getCourseById completed, course:', course ? 'Found' : 'Not found');
  
  const systemSettings = await getSystemSettings();

  if (systemSettings.sendNewApplicationEmail && course) {
    try {
        // Sending new application notification to admin
        const emailResult = await sendEmail({
            to: process.env.ADMIN_EMAIL!,
            subject: `New Application Received: ${newApplication.fullName}`,
            reactElement: React.createElement(ApplicationSubmittedEmail, {
                applicantName: newApplication.fullName,
                courseName: course.name,
                applicationDate: newApplication.applicationDate,
                applicationId: newApplication.id,
            }),
        });

        if (emailResult.success) {
            // New application notification email sent successfully
        } else {
            console.error("Failed to send new application notification email:", emailResult.error);
        }

    } catch (emailError) {
        console.error("Exception while sending new application notification email:", emailError);
        // We don't throw here, as the primary action (creating the application) succeeded.
    }
  } else {
      // New application email notification skipped
  }

  revalidatePath('/applications'); 
  return JSON.parse(JSON.stringify(mappedApplication));
  
  } catch (error) {
    console.error('Error in createApplication:', error);
    handleServerActionError(error, 'createApplication');
    throw error;
  }
}

// getApplications is restricted
export async function getApplications(idToken: string): Promise<StudentApplication[]> {
  const authenticatedUser = await requireAuth(idToken, ['admin', 'accountant', 'student']);
  
  const supabase = createServiceSupabaseClient();
  const userRole = authenticatedUser.role as User['role'];
  
  let query = supabase.from('applications').select('*');

  if (userRole === 'student') {
    // For students, filter by their UID
    query = query.eq('user_id', authenticatedUser.id);
  }
  
  // Order by created_at descending
  query = query.order('created_at', { ascending: false });
  
  const { data: applicationsData, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch applications: ${error.message}`);
  }

  if (!applicationsData || applicationsData.length === 0) {
    return [];
  }

  const applications: StudentApplication[] = applicationsData.map((data: Record<string, unknown>) => ({
    id: data.id as string,
    userId: data.user_id as string,
    fullName: data.full_name as string,
    email: data.email as string,
    mobileNumber: data.mobile_number as string,
    dateOfBirth: data.date_of_birth as string,
    motherName: data.mother_name as string,
    fatherName: data.father_name as string,
    religion: data.religion as string,
    desiredCourse: data.desired_course as string,
    previousEducation: (data.education_details as { previousEducation?: string[] })?.previousEducation || [],
    educationDetails: data.education_details as Record<string, unknown>,
    reference: data.reference as string,
    status: data.status as 'Pending' | 'Reviewed' | 'Accepted' | 'Rejected',
    applicationDate: data.created_at ? new Date(data.created_at as string).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  }));

  return JSON.parse(JSON.stringify(applications)); 
}

// updateApplicationStatus should be restricted
export async function updateApplicationStatus(applicationId: string, newStatus: StudentApplication['status'], idToken: string): Promise<StudentApplication | null> {
  await requireAuth(idToken, ['admin']); // Only admins can change application status for now
  
  const supabase = createServiceSupabaseClient();
  const { data: applicationData, error: fetchError } = await supabase
    .from('applications')
    .select('*')
    .eq('id', applicationId)
    .single();

  if (fetchError || !applicationData) {
      return null;
  }

  // Map to StudentApplication format
  const application: StudentApplication = {
    id: applicationData.id,
    userId: applicationData.user_id,
    fullName: applicationData.full_name,
    email: applicationData.email,
    mobileNumber: applicationData.mobile_number,
    dateOfBirth: applicationData.date_of_birth,
    motherName: applicationData.mother_name,
    fatherName: applicationData.father_name,
    religion: applicationData.religion,
    desiredCourse: applicationData.desired_course,
    previousEducation: applicationData.education_details?.previousEducation || [],
    educationDetails: applicationData.education_details,
    reference: applicationData.reference,
    status: applicationData.status,
    applicationDate: applicationData.created_at ? new Date(applicationData.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  };
  const oldStatus = application.status;
  
  // Update the application status
  const { error: updateError } = await supabase
    .from('applications')
    .update({ status: newStatus })
    .eq('id', applicationId);

  if (updateError) {
    throw new Error(`Failed to update application status: ${updateError.message}`);
  }

  // If status is changed to "Accepted", generate fee records.
  if (newStatus === 'Accepted' && oldStatus !== 'Accepted') {
      if (application.userId && application.desiredCourse) {
        const course = await getCourseById(application.desiredCourse);
        if (course) {
          const systemSettings = await getSystemSettings();
          const feeStructure = await getCourseFeeStructureByCourseId(application.desiredCourse, idToken);

          if (feeStructure && feeStructure.items.length > 0) {
            // Generating fees for application
            for (const item of feeStructure.items) {
              const totalAmount = (item.tuitionFee || 0) + (item.examFee || 0) + (item.otherFee || 0);
              const feeData: CreateStudentFeeData = {
                studentId: application.userId,
                studentName: application.fullName,
                courseId: application.desiredCourse,
                courseName: course.name, 
                feeDescription: item.name,
                amountDue: totalAmount,
                // Use the new dynamic due date setting
                dueDate: format(addDays(new Date(), systemSettings.defaultDueDateDays), 'yyyy-MM-dd'),
                tuitionFee: item.tuitionFee,
                examFee: item.examFee,
                otherFee: item.otherFee,
              };
              try {
                // createStudentFee is now a Supabase action.
                await createStudentFee(feeData, idToken);
                // Fee created successfully
              } catch (e) {
                console.error(`Error creating fee ${item.name} for ${application.fullName}:`, e);
              }
            }
          } else {

          }
        } else {
          console.warn(`Course with ID ${application.desiredCourse} not found for fee generation.`);
        }
      } else {
        console.warn('Cannot generate fees: Application missing userId or desiredCourse.');
      }
    }

  // If status is changed to "Accepted" or "Rejected", send notification email and create in-app notification for student.
  if ((newStatus === 'Accepted' || newStatus === 'Rejected') && newStatus !== oldStatus) {
      const course = await getCourseById(application.desiredCourse);

      // Send email
      if (application.email && course) {
          try {
              const emailResult = await sendEmail({
                  to: application.email,
                  subject: `Your EduLite Application Status Update`,
                  reactElement: React.createElement(ApplicationStatusChangeEmail, {
                      applicantName: application.fullName,
                      courseName: course.name,
                      status: newStatus,
                      applicationDate: application.applicationDate,
                  }),
              });

              if (!emailResult.success) {
                  console.error("Failed to send application status update email:", emailResult.error);
              }
          } catch(emailError) {
              console.error("Exception while sending application status update email:", emailError);
          }
      } else {

      }

      // Create an in-app notification
      if (application.userId && course) {
        try {
            await createNotification({
                userId: application.userId,
                message: `Your application for ${course.name} has been ${newStatus.toLowerCase()}.`,
                link: `/my-courses`
            });
            console.log(`In-app notification created for application status change for user ${application.userId}`);
        } catch(notifError) {
            console.error("Failed to create in-app notification for application status:", notifError);
        }
      }
  }

  // Fetch the updated application data
  const { data: updatedApplicationData, error: refetchError } = await supabase
    .from('applications')
    .select('*')
    .eq('id', applicationId)
    .single();

  if (refetchError || !updatedApplicationData) {
    return null;
  }

  const updatedApplication: StudentApplication = {
    id: updatedApplicationData.id,
    userId: updatedApplicationData.user_id,
    fullName: updatedApplicationData.full_name,
    email: updatedApplicationData.email,
    mobileNumber: updatedApplicationData.mobile_number,
    dateOfBirth: updatedApplicationData.date_of_birth,
    motherName: updatedApplicationData.mother_name,
    fatherName: updatedApplicationData.father_name,
    religion: updatedApplicationData.religion,
    desiredCourse: updatedApplicationData.desired_course,
    previousEducation: updatedApplicationData.education_details?.previousEducation || [],
    educationDetails: updatedApplicationData.education_details,
    reference: updatedApplicationData.reference,
    status: updatedApplicationData.status,
    applicationDate: updatedApplicationData.created_at ? new Date(updatedApplicationData.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  };

  revalidatePath('/applications');
  if (newStatus === 'Accepted') {
    revalidatePath('/fee-management');
    revalidatePath('/my-courses');
    revalidatePath('/my-fees');
  }
  return JSON.parse(JSON.stringify(updatedApplication));
}

export async function deleteApplication(applicationId: string, idToken: string): Promise<{ success: boolean }> {
  await requireAuth(idToken, ['admin']); // Only admins can delete applications

  const supabase = createServiceSupabaseClient();
  // Check if application exists
  const { data: applicationData, error: fetchError } = await supabase
    .from('applications')
    .select('id')
    .eq('id', applicationId)
    .single();

  if (fetchError || !applicationData) {
      throw new Error("Application not found.");
  }
  
  // Delete the application
  const { error: deleteError } = await supabase
    .from('applications')
    .delete()
    .eq('id', applicationId);

  if (deleteError) {
    throw new Error(`Failed to delete application: ${deleteError.message}`);
  }

  revalidatePath('/applications');
  return { success: true };
}

/**
 * Secure version of getApplications with pagination support
 */
export async function getApplicationsSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<StudentApplication>> {
  try {
    const authenticatedUser = await requireAuthSecure(['admin', 'accountant', 'student']);
    
    const supabase = createServiceSupabaseClient();
    const params = validatePaginationParams(paginationParams || {});
    
    // Validate sort field
    const sortBy = validateSortField(params.sortBy, 'applications') || 'created_at';
    const validatedParams = { ...params, sortBy };

    // Build base query
    let query = supabase
      .from('applications')
      .select('*', { count: 'exact' });
    
    // Apply role-based filtering
    if (authenticatedUser.role === 'student') {
      query = query.eq('user_id', authenticatedUser.id);
    }

    // Apply search if provided
    if (validatedParams.search) {
      query = applyTextSearch(query, validatedParams.search, ['full_name', 'email', 'mobile_number']);
    }

    // Apply pagination and sorting
    query = applyPagination(query, validatedParams);

    const { data: applicationsData, error, count } = await query;

    if (error) {
      handleServerActionError(error, 'getApplicationsSecure');
    }

    const applications: StudentApplication[] = (applicationsData || []).map((data: Record<string, unknown>) => ({
      id: data.id as string,
      userId: data.user_id as string,
      fullName: data.full_name as string,
      email: data.email as string,
      mobileNumber: data.mobile_number as string,
      dateOfBirth: data.date_of_birth as string,
      motherName: data.mother_name as string,
      fatherName: data.father_name as string,
      religion: data.religion as string,
      desiredCourse: data.desired_course as string,
      specialization: data.specialization as string,
      previousEducation: (data.education_details as { previousEducation?: string[] })?.previousEducation || [],
      educationDetails: data.education_details as Record<string, unknown>,
      reference: data.reference as string,
      status: data.status as StudentApplication['status'],
      applicationDate: data.created_at ? new Date(data.created_at as string).toISOString().split('T')[0] : formatDateSafely(new Date()),
    }));
    
    return createPaginatedResult(applications, validatedParams, count || 0);
  } catch (error) {
    handleServerActionError(error, 'getApplicationsSecure');
  }
}

/**
 * Secure version of updateApplicationStatus
 */
export async function updateApplicationStatusSecure(
  applicationId: string, 
  newStatus: StudentApplication['status'],
  notes?: string
): Promise<StudentApplication> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin']);
    
    if (!isValidUUID(applicationId)) {
      throw new ValidationError('Invalid application ID format');
    }

    const _validatedData = updateApplicationStatusSchema.parse({ 
      applicationId, 
      newStatus, 
      notes 
    });
    
    const result = await withTransaction(async (_transaction) => {
      const supabase = createServiceSupabaseClient();
      
      // Get current application
      const { data: applicationData, error: fetchError } = await supabase
        .from('applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (fetchError || !applicationData) {
        throw new NotFoundError('Application');
      }

      const application: StudentApplication = {
        id: applicationData.id,
        userId: applicationData.user_id,
        fullName: applicationData.full_name,
        email: applicationData.email,
        mobileNumber: applicationData.mobile_number,
        dateOfBirth: applicationData.date_of_birth,
        motherName: applicationData.mother_name,
        fatherName: applicationData.father_name,
        religion: applicationData.religion,
        desiredCourse: applicationData.desired_course,
        specialization: applicationData.specialization,
        previousEducation: applicationData.education_details?.previousEducation || [],
        educationDetails: applicationData.education_details,
        reference: applicationData.reference,
        status: applicationData.status,
        applicationDate: applicationData.created_at ? new Date(applicationData.created_at).toISOString().split('T')[0] : formatDateSafely(new Date()),
      };

      const oldStatus = application.status;
      
      // Update the application status
      const { error: updateError } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId);

      if (updateError) {
        handleServerActionError(updateError, 'updateApplicationStatusSecure - status update');
      }

      // Handle status change logic (fee generation, notifications, emails)
      if (newStatus === 'Accepted' && oldStatus !== 'Accepted') {
        if (application.userId && application.desiredCourse) {
          const course = await getCourseById(application.desiredCourse);
          if (course) {
            const systemSettings = await getSystemSettings();
            const feeStructure = await getCourseFeeStructureByCourseId(application.desiredCourse, await requireAuthSecure(['admin']).then(u => u.id));

            if (feeStructure && feeStructure.items.length > 0) {
              for (const item of feeStructure.items) {
                const totalAmount = (item.tuitionFee || 0) + (item.examFee || 0) + (item.otherFee || 0);
                const feeData: CreateStudentFeeData = {
                  studentId: application.userId,
                  studentName: application.fullName,
                  courseId: application.desiredCourse,
                  courseName: course.name, 
                  feeDescription: item.name,
                  amountDue: totalAmount,
                  dueDate: format(addDays(new Date(), systemSettings.defaultDueDateDays), 'yyyy-MM-dd'),
                  tuitionFee: item.tuitionFee,
                  examFee: item.examFee,
                  otherFee: item.otherFee,
                };
                try {
                  await createStudentFeeSecure(feeData);
                } catch (e) {
                  console.error(`Error creating fee ${item.name} for ${application.fullName}:`, e);
                }
              }
            }
          }
        }
      }

      // Send notifications and emails for status changes
      if ((newStatus === 'Accepted' || newStatus === 'Rejected') && newStatus !== oldStatus) {
        const course = await getCourseById(application.desiredCourse);

        if (application.email && course) {
          try {
            await sendEmail({
              to: application.email,
              subject: `Your EduLite Application Status Update`,
              reactElement: React.createElement(ApplicationStatusChangeEmail, {
                applicantName: application.fullName,
                courseName: course.name,
                status: newStatus,
                applicationDate: application.applicationDate,
              }),
            });
          } catch(emailError) {
            console.error("Exception while sending application status update email:", emailError);
          }
        }

        if (application.userId && course) {
          try {
            await createNotification({
              userId: application.userId,
              message: `Your application for ${course.name} has been ${newStatus.toLowerCase()}.`,
              link: `/my-courses`
            });
          } catch(notifError) {
            console.error("Failed to create in-app notification for application status:", notifError);
          }
        }
      }

      // Return updated application
      const { data: updatedApplicationData, error: refetchError } = await supabase
        .from('applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (refetchError || !updatedApplicationData) {
        throw new NotFoundError('Updated application');
      }

      return {
        id: updatedApplicationData.id,
        userId: updatedApplicationData.user_id,
        fullName: updatedApplicationData.full_name,
        email: updatedApplicationData.email,
        mobileNumber: updatedApplicationData.mobile_number,
        dateOfBirth: updatedApplicationData.date_of_birth,
        motherName: updatedApplicationData.mother_name,
        fatherName: updatedApplicationData.father_name,
        religion: updatedApplicationData.religion,
        desiredCourse: updatedApplicationData.desired_course,
        specialization: updatedApplicationData.specialization,
        previousEducation: updatedApplicationData.education_details?.previousEducation || [],
        educationDetails: updatedApplicationData.education_details,
        reference: updatedApplicationData.reference,
        status: updatedApplicationData.status,
        applicationDate: updatedApplicationData.created_at ? new Date(updatedApplicationData.created_at).toISOString().split('T')[0] : formatDateSafely(new Date()),
      };
    });

    revalidatePath('/applications');
    if (newStatus === 'Accepted') {
      revalidatePath('/fee-management');
      revalidatePath('/my-courses');
      revalidatePath('/my-fees');
    }
    
    return result;
  } catch (error) {
    handleServerActionError(error, 'updateApplicationStatusSecure');
  }
}

/**
 * Secure version of deleteApplication
 */
export async function deleteApplicationSecure(applicationId: string): Promise<{ success: boolean }> {
  try {
    const _authenticatedUser = await requireAuthSecure(['admin']);
    
    if (!isValidUUID(applicationId)) {
      throw new ValidationError('Invalid application ID format');
    }

    const supabase = createServiceSupabaseClient();
    
    // Check if application exists
    const { data: applicationData, error: fetchError } = await supabase
      .from('applications')
      .select('id')
      .eq('id', applicationId)
      .single();

    if (fetchError || !applicationData) {
      throw new NotFoundError('Application');
    }
    
    // Delete the application
    const { error: deleteError } = await supabase
      .from('applications')
      .delete()
      .eq('id', applicationId);

    if (deleteError) {
      handleServerActionError(deleteError, 'deleteApplicationSecure');
    }

    revalidatePath('/applications');
    return { success: true };
  } catch (error) {
    handleServerActionError(error, 'deleteApplicationSecure');
  }
}
