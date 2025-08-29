
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { createLead } from '@/actions/leadActions';
import type { Course, Lead } from '@/types';
import { Send, Loader2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';

const leadCaptureFormSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  desiredCourse: z.string({ required_error: 'Please select a course.' }).min(1, { message: 'Please select a course.' }),
  specialization: z.string().optional(),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  phone: z.string().regex(/^[6-9]\d{9}$/, { message: 'Please enter a valid 10-digit Indian mobile number.' }),
});

type LeadCaptureFormValues = z.infer<typeof leadCaptureFormSchema>;

export function LeadCaptureForm({ courses: availableCourses }: { courses: Course[] }) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<LeadCaptureFormValues>({
    resolver: zodResolver(leadCaptureFormSchema),
    defaultValues: {
      name: '',
      desiredCourse: '',
      specialization: '',
      email: '',
      phone: '',
    },
  });
  
  // Group courses by base course code
  const baseCourses = useMemo(() => {
    const courseMap = new Map<string, Course>();

    availableCourses
      .filter(course => course.is_active !== false)
      .forEach(course => {
        // Use base_course_code if available, otherwise extract from name
        const baseCode = (course as any).base_course_code || course.code.split('-')[0];
        const baseName = course.name.split(' in ')[0];

        if (!courseMap.has(baseCode)) {
          courseMap.set(baseCode, {
            ...course,
            name: baseName,
            code: baseCode,
          });
        }
      });

    return Array.from(courseMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [availableCourses]);

  // Get specializations for selected course
  const availableSpecializations = useMemo(() => {
    const selectedCourseCode = form.watch('desiredCourse');
    if (!selectedCourseCode) return [];

    const selectedBaseCourse = baseCourses.find(c => c.id === selectedCourseCode);
    if (!selectedBaseCourse) return [];

    // Check if the selected course has specializations in its array
    if (selectedBaseCourse.specializations && selectedBaseCourse.specializations.length > 0) {
      return selectedBaseCourse.specializations;
    }

    // Also check for courses with the same base name that have " in " pattern
    const specializations = availableCourses
      .filter(course => {
        // Look for courses that start with the same base name and contain " in "
        return course.name.startsWith(selectedBaseCourse.name) && course.name.includes(' in ');
      })
      .map(course => course.name.split(' in ')[1])
      .filter(Boolean);

    return [...new Set(specializations)]; // Remove duplicates
  }, [baseCourses, availableCourses, form.watch('desiredCourse')]);

  async function onSubmit(data: LeadCaptureFormValues) {
    setIsSubmitting(true);
    try {
      // Find the actual course ID based on course and specialization selection
      let actualCourseId = data.desiredCourse;

      if (data.specialization) {
        const selectedBaseCourse = baseCourses.find(c => c.id === data.desiredCourse);
        if (selectedBaseCourse) {
          // Find the specialized course
          const specializedCourse = availableCourses.find(course => {
            const courseBaseCode = (course as any).base_course_code || course.code.split('-')[0];
            return courseBaseCode === selectedBaseCourse.code &&
                   course.name === `${selectedBaseCourse.name} in ${data.specialization}`;
          });
          if (specializedCourse) {
            actualCourseId = specializedCourse.id;
          }
        }
      }

      const leadPayload: Omit<Lead, 'id' | 'inquiryDate' | 'status'> = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        source: 'QR Code Scan', // Automatically set source
        desiredCourse: actualCourseId,
        notes: data.specialization ? `Specialization: ${data.specialization}` : '', // Include specialization in notes
      };
      
      await createLead(leadPayload);

      toast({
        title: 'Inquiry Submitted!',
        description: `Thank you, ${data.name}. We have received your inquiry and will be in touch soon.`,
        variant: "default"
      });
      form.reset();

    } catch (error: unknown) {
      console.error("Error during lead submission:", error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
      toast({
        title: 'Submission Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="Your Name" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="desiredCourse"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Desired Course</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={"Select a course"} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {baseCourses.length > 0 ? (
                    baseCourses.map(course => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.name}
                      </SelectItem>
                    ))
                  ) : (
                     <SelectItem value="no-courses" disabled>No courses available</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Specialization Field */}
        {availableSpecializations.length > 0 && (
          <FormField
            control={form.control}
            name="specialization"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Specialization</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a specialization" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {availableSpecializations.map((spec, index) => (
                      <SelectItem key={`${spec}-${index}`} value={spec}>
                        {spec}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email Address</FormLabel>
              <FormControl>
                <Input type="email" placeholder="you@example.com" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile Number</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="Your Mobile Number" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={isSubmitting || availableCourses.length === 0}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Submit Inquiry
        </Button>
      </form>
    </Form>
  );
}
