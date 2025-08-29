
'use server'

import { createServerSupabaseClient, createServiceSupabaseClient } from '@/lib/supabase'
import { requireAuth, requireAuthSecure } from '@/lib/server-auth'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { handleServerActionError } from '@/lib/errors'
import { 
  transformToEnrolledStudent
} from '@/lib/type-guards'
import { withTransaction } from '@/lib/database-transactions'
import { 
  validatePaginationParams, 
  applyPagination, 
  applyTextSearch, 
  createPaginatedResult,
  validateSortField,
  type PaginationParams,
  type PaginatedResult 
} from '@/lib/pagination'

// Input validation schemas
const createStudentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format'),
  address: z.string().min(10, 'Address must be at least 10 characters').max(500, 'Address must be less than 500 characters'),
})

const updateStudentSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters').optional(),
  mobileNumber: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format').optional(),
  motherName: z.string().min(2, 'Mother name must be at least 2 characters').max(100, 'Mother name must be less than 100 characters').optional(),
  fatherName: z.string().min(2, 'Father name must be at least 2 characters').max(100, 'Father name must be less than 100 characters').optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  religion: z.string().max(50, 'Religion must be less than 50 characters').optional(),
})

/**
 * Secure version of getStudents with pagination support
 */
export async function getStudentsSecure(
  paginationParams?: Partial<PaginationParams>
): Promise<PaginatedResult<any>> {
  try {
    // Check authentication and role using secure method
    await requireAuthSecure(['admin', 'accountant'])
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()
    const params = validatePaginationParams(paginationParams || {})
    
    // Validate sort field
    const sortBy = validateSortField(params.sortBy, 'students') || 'created_at'
    const validatedParams = { ...params, sortBy }

    // Build base query
    let query = supabase
      .from('applications')
      .select(`
        *,
        courses(name),
        academic_years(name)
      `, { count: 'exact' })
      .eq('status', 'Accepted')

    // Apply search if provided
    if (validatedParams.search) {
      query = applyTextSearch(query, validatedParams.search, ['full_name', 'email'])
    }

    // Apply pagination and sorting
    query = applyPagination(query, validatedParams)

    const { data, error, count } = await query

    if (error) {
      handleServerActionError(error, 'getStudentsSecure')
    }

    return createPaginatedResult(data || [], validatedParams, count || 0)
  } catch (error) {
    handleServerActionError(error, 'getStudentsSecure')
  }
}

/**
 * Legacy version of getStudents - uses token authentication
 */
export async function getStudentsLegacy() {
  try {
    // Check authentication and role using secure method
    await requireAuthSecure(['admin', 'accountant'])
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()
    
    // Get students from applications that have been accepted
    const { data, error } = await supabase
      .from('applications')
      .select(`
        *,
        courses(name)
      `)
      .eq('status', 'Accepted')
      .order('created_at', { ascending: false })

    if (error) {
      handleServerActionError(error, 'getStudentsLegacy')
    }

    return data || []
  } catch (error) {
    handleServerActionError(error, 'getStudentsLegacy')
  }
}

export async function getStudents(idToken: string) {
  try {
    // Check authentication and role
    await requireAuth(idToken, ['admin', 'accountant'])
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()
    
    // Get students from applications that have been accepted
    const { data, error } = await supabase
      .from('applications')
      .select(`
        *,
        courses(name)
      `)
      .eq('status', 'Accepted')
      .order('created_at', { ascending: false })

    if (error) {
      handleServerActionError(error, 'getStudents')
    }

    return data || []
  } catch (error) {
    handleServerActionError(error, 'getStudents')
  }
}

// Helper function to generate 10-digit student ID
function generateStudentId(): string {
  // Generate a 10-digit number starting with 1-9 (to avoid leading zeros)
  const firstDigit = Math.floor(Math.random() * 9) + 1;
  const remainingDigits = Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
  return firstDigit + remainingDigits;
}

/**
 * Secure version of createStudent with transaction support
 */
export async function createStudentSecure(formData: FormData) {
  try {
    // Check authentication and role using secure method
    await requireAuthSecure(['admin', 'accountant'])

    // Extract form data for old student migration
    const rawData = {
      fullName: formData.get('fullName') as string,
      email: formData.get('email') as string,
      mobileNumber: formData.get('mobileNumber') as string,
      dateOfBirth: formData.get('dateOfBirth') as string,
      fatherName: formData.get('fatherName') as string,
      motherName: formData.get('motherName') as string,
      address: formData.get('address') as string,
      religion: formData.get('religion') as string,
      desiredCourse: formData.get('desiredCourse') as string,
      specialization: formData.get('specialization') as string || '',
      previousEducation: JSON.parse(formData.get('previousEducation') as string || '[]'),
      reference: formData.get('reference') as string || '',
    }

    // Generate a unique 10-digit student ID
    const studentId = generateStudentId();

    // Execute student creation within a transaction
    const result = await withTransaction(async (transaction) => {
      // Create user account with rollback support
      const authUser = await transaction.createUserAccount({
        email: rawData.email,
        password: 'temp123456', // Default password - should be changed on first login
        metadata: {
          full_name: rawData.fullName,
          role: 'student',
          student_id: studentId // Store the 10-digit ID in metadata
        }
      })

      // Create profile with rollback support
      const profile = await transaction.createUserProfile({
        id: authUser.id,
        email: rawData.email,
        full_name: rawData.fullName,
        role: 'student'
      })

      // Create application record for the old student (auto-accepted)
      const supabase = createServiceSupabaseClient();
      const { data: application, error: appError } = await supabase
        .from('applications')
        .insert({
          user_id: authUser.id,
          full_name: rawData.fullName,
          email: rawData.email,
          mobile_number: rawData.mobileNumber,
          date_of_birth: rawData.dateOfBirth,
          father_name: rawData.fatherName,
          mother_name: rawData.motherName,
          address: rawData.address,
          religion: rawData.religion,
          desired_course: rawData.desiredCourse,
          status: 'Accepted', // Auto-accept for old data migration
          application_date: new Date().toISOString().split('T')[0],
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (appError) {
        throw new Error(`Failed to create application: ${appError.message}`);
      }

      return { ...profile, studentId, applicationId: application.id }
    })

    revalidatePath('/students')
    return result
  } catch (error) {
    handleServerActionError(error, 'createStudentSecure')
  }
}

export async function createStudent(formData: FormData, idToken: string) {
  try {
    // Check authentication and role
    await requireAuth(idToken, ['admin', 'accountant'])
    
    // Validate input data
    const rawData = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      address: formData.get('address') as string,
    }
    
    const validatedData = createStudentSchema.parse(rawData)
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()

    // First create user account
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email: validatedData.email,
      password: 'temp123456', // Default password - should be changed on first login
      email_confirm: true,
      user_metadata: {
        full_name: validatedData.name,
        role: 'student'
      }
    })

    if (authError) {
      handleServerActionError(authError, 'createStudent - user creation')
    }

    // Create profile with error handling and rollback capability
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authUser.user.id,
        email: validatedData.email,
        full_name: validatedData.name,
        role: 'student'
      })
      .select()
      .single()

    if (profileError) {
      // If profile creation fails, clean up the created user account
      try {
        await supabase.auth.admin.deleteUser(authUser.user.id)
      } catch (cleanupError) {
        console.error('Failed to cleanup user after profile creation failure:', cleanupError)
      }
      handleServerActionError(profileError, 'createStudent - profile creation')
    }

    // Note: In this system, students are represented by accepted applications
    // This function creates the user account and profile, but the student
    // becomes "enrolled" when their application is accepted

    revalidatePath('/students')
    return profile
  } catch (error) {
    handleServerActionError(error, 'createStudent')
  }
}

export interface UpdateStudentDetailsData {
  fullName?: string;
  mobileNumber?: string;
  motherName?: string;
  fatherName?: string;
  dateOfBirth?: string;
  religion?: string;
}

export async function getStudentApplicationDetails(studentId: string, idToken: string) {
  // Check authentication and role
  const authenticatedUser = await requireAuth(idToken, ['admin', 'accountant', 'student'])
  
  // Use service client for admin/accountant, server client for students
  const supabase = authenticatedUser.role === 'student' 
    ? await createServerSupabaseClient()
    : createServiceSupabaseClient()
  
  // Get student details from applications table (accepted applications are students)
  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      courses(
        id,
        name,
        code,
        description,
        instructor,
        duration_months
      ),
      academic_years(
        id,
        name,
        start_date,
        end_date
      )
    `)
    .eq('user_id', studentId)
    .eq('status', 'Accepted')
    .order('created_at', { ascending: false })
    .limit(1)

  if (error) {
    throw new Error(`Failed to fetch student details: ${error.message}`)
  }

  if (!data || data.length === 0) {
    return null
  }

  // Use the most recent accepted application
  const applicationData = Array.isArray(data) ? data[0] : data

  // Map snake_case database fields to camelCase for frontend
  const mappedData = {
    id: applicationData.id,
    userId: applicationData.user_id,
    fullName: applicationData.full_name,
    email: applicationData.email,
    mobileNumber: applicationData.mobile_number,
    dateOfBirth: applicationData.date_of_birth,
    fatherName: applicationData.father_name,
    motherName: applicationData.mother_name,
    address: applicationData.address,
    desiredCourse: applicationData.desired_course,
    educationDetails: applicationData.education_details,
    status: applicationData.status,
    applicationDate: applicationData.application_date,
    createdAt: applicationData.created_at,
    updatedAt: applicationData.updated_at,
    courses: applicationData.courses,
    // Add any other fields that might be needed
    religion: applicationData.religion || null,
    reference: applicationData.reference || null,
    specialization: applicationData.specialization || null,
    previousEducation: applicationData.previous_education || [],
    academicYear: applicationData.academic_years?.name || 'Not assigned'
  }

  return mappedData
}

/**
 * Export students data to CSV format
 */
export async function exportStudentsToCSV() {
  try {
    // Check authentication and role using secure method
    await requireAuthSecure(['admin', 'accountant'])

    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()

    const { data: students, error } = await supabase
      .from('student_applications')
      .select(`
        id,
        full_name,
        email,
        mobile_number,
        desired_course,
        status,
        created_at
      `)
      .eq('status', 'Accepted')
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to fetch students: ${error.message}`)
    }

    // Convert to CSV format
    const csvHeaders = ['ID', 'Full Name', 'Email', 'Mobile Number', 'Course', 'Admission Date']
    const csvRows = students.map(student => [
      student.id,
      student.full_name,
      student.email,
      student.mobile_number || '',
      student.desired_course,
      student.created_at ? new Date(student.created_at).toLocaleDateString() : ''
    ])

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n')

    return {
      success: true,
      data: csvContent,
      filename: `students-export-${new Date().toISOString().split('T')[0]}.csv`
    }
  } catch (error) {
    handleServerActionError(error, 'exportStudentsToCSV')
  }
}

export async function updateStudentDetails(studentId: string, updateData: UpdateStudentDetailsData, idToken: string) {
  try {
    // Check authentication and role
    await requireAuth(idToken, ['admin', 'accountant'])
    
    // Validate input data
    const validatedData = updateStudentSchema.parse(updateData)
    
    // Use service client to bypass RLS for admin operations
    const supabase = createServiceSupabaseClient()
    
    // Map the form fields to database fields for applications table
    const dbUpdateData: Record<string, unknown> = {}
    if (validatedData.fullName) dbUpdateData.full_name = validatedData.fullName
    if (validatedData.mobileNumber) dbUpdateData.mobile_number = validatedData.mobileNumber
    if (validatedData.motherName) dbUpdateData.mother_name = validatedData.motherName
    if (validatedData.fatherName) dbUpdateData.father_name = validatedData.fatherName
    if (validatedData.dateOfBirth) dbUpdateData.date_of_birth = validatedData.dateOfBirth
    if (validatedData.religion) dbUpdateData.religion = validatedData.religion
    
    // Update the student's application record (since students are represented by accepted applications)
    const { data, error } = await supabase
      .from('applications')
      .update(dbUpdateData)
      .eq('user_id', studentId)
      .eq('status', 'Accepted')
      .select()
      .single()

    if (error) {
      handleServerActionError(error, 'updateStudentDetails - application update')
    }

    // Also update the profile table if full name is being updated
    if (validatedData.fullName) {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: validatedData.fullName })
        .eq('id', studentId)

      if (profileError) {
        console.warn('Failed to update profile name:', profileError.message)
      }
    }

    revalidatePath('/students')
    revalidatePath(`/students/${studentId}`)
    return data
  } catch (error) {
    handleServerActionError(error, 'updateStudentDetails')
  }
}

/**
 * Update student's academic year
 */
export async function updateStudentAcademicYear(
  studentId: string, 
  academicYearId: string, 
  idToken: string
) {
  try {
    // Check authentication and role - only admin/accountant can change academic year
    await requireAuth(idToken, ['admin', 'accountant'])
    
    // Validate that the academic year exists
    const supabase = createServiceSupabaseClient()
    
    const { data: academicYear, error: academicYearError } = await supabase
      .from('academic_years')
      .select('id, name')
      .eq('id', academicYearId)
      .single()
    
    if (academicYearError || !academicYear) {
      throw new Error('Invalid academic year selected')
    }
    
    // Update the student's application record
    const { data: _applicationData, error: applicationError } = await supabase
      .from('applications')
      .update({ academic_year_id: academicYearId })
      .eq('user_id', studentId)
      .eq('status', 'Accepted')
      .select()
      .single()
    
    if (applicationError) {
      throw new Error(`Failed to update student academic year: ${applicationError.message}`)
    }
    
    // Also update any existing student fees to maintain consistency
    const { error: feesError } = await supabase
      .from('student_fees')
      .update({ academic_year_id: academicYearId })
      .eq('student_id', studentId)
    
    if (feesError) {
      console.warn('Failed to update student fees academic year:', feesError.message)
      // Don't throw error here as the main update succeeded
    }
    
    // Revalidate relevant paths
    revalidatePath('/students')
    revalidatePath(`/students/${studentId}`)
    revalidatePath('/fee-management')
    
    return {
      success: true,
      academicYear: academicYear.name,
      message: `Academic year updated to ${academicYear.name}`
    }
  } catch (error) {
    handleServerActionError(error, 'updateStudentAcademicYear')
  }
}

export async function getEnrolledStudents(idToken: string) {
  // Check authentication and role
  await requireAuth(idToken, ['admin', 'accountant'])
  
  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient()
  
  // Get enrolled students from accepted applications
  const { data, error } = await supabase
    .from('applications')
    .select(`
      id,
      user_id,
      full_name,
      email,
      mobile_number,
      created_at,
      desired_course,
      academic_year_id,
      courses:desired_course(
        id,
        name,
        code
      ),
      academic_years:academic_year_id(
        id,
        name
      )
    `)
    .eq('status', 'Accepted')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch enrolled students: ${error.message}`)
  }

  // Transform the data to match the expected EnrolledStudent type using type-safe utilities
  const enrolledStudents = data?.map((student: any) => 
    transformToEnrolledStudent(student)
  ) || []

  return enrolledStudents
}
