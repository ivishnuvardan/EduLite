'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { 
  PlusCircle, 
  Save, 
  ArrowLeft, 
  Trash2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCourseSecure } from '@/actions/courseActions';
import { createLeadSecure } from '@/actions/leadActions';
import type { Course, Lead } from '@/types';

// Form schemas
const courseFormSchema = z.object({
  name: z.string().min(2, 'Course name must be at least 2 characters').max(100, 'Course name must be less than 100 characters'),
  code: z.string().min(2, 'Course code must be at least 2 characters').max(20, 'Course code must be less than 20 characters'),
  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),
  instructor: z.string().min(2, 'Instructor name must be at least 2 characters').max(100, 'Instructor name must be less than 100 characters'),
  duration_months: z.number().min(1, 'Duration must be at least 1 month').max(60, 'Duration must be less than 60 months').optional(),
  specializations: z.array(z.string()).default([]),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

const leadFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[\+]?[\d\s\-\(\)]{10,15}$/, 'Invalid phone number format'),
  source: z.string().min(1, 'Source is required').max(50, 'Source must be less than 50 characters'),
  desiredCourse: z.string().optional(),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').optional(),
});

type CourseFormData = z.infer<typeof courseFormSchema>;
type LeadFormData = z.infer<typeof leadFormSchema>;

// Course Form Component
interface SecureCourseFormProps {
  initialData?: Partial<Course>;
  mode: 'create' | 'edit';
}

export function SecureCourseForm({ initialData, mode }: SecureCourseFormProps) {
  const [specializations, setSpecializations] = useState<string[]>(initialData?.specializations || []);
  const [newSpecialization, setNewSpecialization] = useState('');
  
  const { toast } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: {
      name: initialData?.name || '',
      code: initialData?.code || '',
      description: initialData?.description || '',
      instructor: initialData?.instructor || '',
      duration_months: initialData?.duration_months || undefined,
      specializations: initialData?.specializations || [],
      start_date: initialData?.start_date || '',
      end_date: initialData?.end_date || '',
    },
  });

  // Create/Update course mutation
  const courseMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      const courseData = {
        ...data,
        specializations,
        semesters: [], // Default empty semesters
      };
      
      if (mode === 'create') {
        return await createCourseSecure(courseData);
      } else {
        // Will implement updateCourseSecure later
        throw new Error('Update functionality coming soon');
      }
    },
    onSuccess: (data) => {
      toast({
        title: mode === 'create' ? 'Course Created' : 'Course Updated',
        description: `Course "${data.name}" has been ${mode === 'create' ? 'created' : 'updated'} successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['courses-secure'] });
      router.push('/courses');
    },
    onError: (error: any) => {
      toast({
        title: mode === 'create' ? 'Creation Failed' : 'Update Failed',
        description: error.message || `Failed to ${mode} course. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: CourseFormData) => {
    courseMutation.mutate(data);
  };

  const addSpecialization = () => {
    if (newSpecialization.trim() && !specializations.includes(newSpecialization.trim())) {
      setSpecializations([...specializations, newSpecialization.trim()]);
      setNewSpecialization('');
    }
  };

  const removeSpecialization = (index: number) => {
    setSpecializations(specializations.filter((_, i) => i !== index));
  };

  // Role-based access control
  if (user?.role !== 'admin') {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          You don't have permission to {mode} courses. Only administrators can perform this action.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {mode === 'create' ? 'Create Course' : 'Edit Course'}
          </h1>
          <p className="text-muted-foreground">
            {mode === 'create' 
              ? 'Add a new course to your institution\'s catalog' 
              : 'Update course information and settings'}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Course Information</CardTitle>
          <CardDescription>
            Enter the course details and configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Computer Science" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Code *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., CS101" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Course description and overview..."
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="instructor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instructor *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Dr. John Smith" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="duration_months"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (months)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="e.g., 12"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Specializations */}
              <div className="space-y-4">
                <Label>Specializations</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add specialization..."
                    value={newSpecialization}
                    onChange={(e) => setNewSpecialization(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecialization())}
                  />
                  <Button type="button" onClick={addSpecialization}>
                    <PlusCircle className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {specializations.map((spec, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      {spec}
                      <button
                        type="button"
                        onClick={() => removeSpecialization(index)}
                        className="ml-1 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancel
                </Button>
                <Button type="submit" disabled={courseMutation.isPending}>
                  {courseMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <Save className="h-4 w-4 mr-2" />
                  {mode === 'create' ? 'Create Course' : 'Update Course'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

// Lead Form Component
interface SecureLeadFormProps {
  initialData?: Partial<Lead>;
  mode: 'create' | 'edit';
}

export function SecureLeadForm({ initialData, mode }: SecureLeadFormProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      name: initialData?.name || '',
      email: initialData?.email || '',
      phone: initialData?.phone || '',
      source: initialData?.source || '',
      desiredCourse: initialData?.desiredCourse || '',
      notes: initialData?.notes || '',
    },
  });

  // Create/Update lead mutation
  const leadMutation = useMutation({
    mutationFn: async (data: LeadFormData) => {
      if (mode === 'create') {
        return await createLeadSecure(data);
      } else {
        // Will implement updateLeadSecure later
        throw new Error('Update functionality coming soon');
      }
    },
    onSuccess: (data) => {
      toast({
        title: mode === 'create' ? 'Lead Created' : 'Lead Updated',
        description: `Lead for "${data.name}" has been ${mode === 'create' ? 'created' : 'updated'} successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['leads-secure'] });
      router.push('/dashboard');
    },
    onError: (error: any) => {
      toast({
        title: mode === 'create' ? 'Creation Failed' : 'Update Failed',
        description: error.message || `Failed to ${mode} lead. Please try again.`,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: LeadFormData) => {
    leadMutation.mutate(data);
  };

  // Role-based access control
  if (user?.role !== 'admin' && user?.role !== 'accountant') {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          You don't have permission to {mode} leads. Only administrators and accountants can perform this action.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {mode === 'create' ? 'Create Lead' : 'Edit Lead'}
          </h1>
          <p className="text-muted-foreground">
            {mode === 'create' 
              ? 'Add a new prospective student lead' 
              : 'Update lead information and status'}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Lead Information</CardTitle>
          <CardDescription>
            Enter the prospective student's contact details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address *</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="e.g., john@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., +1 (555) 123-4567" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lead Source *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select lead source" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Website">Website</SelectItem>
                          <SelectItem value="Referral">Referral</SelectItem>
                          <SelectItem value="Social Media">Social Media</SelectItem>
                          <SelectItem value="Advertisement">Advertisement</SelectItem>
                          <SelectItem value="Walk-in">Walk-in</SelectItem>
                          <SelectItem value="Phone Call">Phone Call</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="desiredCourse"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Desired Course</FormLabel>
                    <FormControl>
                      <Input placeholder="Course they're interested in..." {...field} />
                    </FormControl>
                    <FormDescription>
                      Optional: The course or program they inquired about
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional notes about this lead..."
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancel
                </Button>
                <Button type="submit" disabled={leadMutation.isPending}>
                  {leadMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <Save className="h-4 w-4 mr-2" />
                  {mode === 'create' ? 'Create Lead' : 'Update Lead'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}