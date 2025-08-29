'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Search,
  Filter,
  Download,
  Users,
  GraduationCap,
  AlertCircle,
  RefreshCw,
  Eye,
  Edit,
  MoreHorizontal
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useStudents } from '@/hooks/useStudents';
import { useCourses } from '@/hooks/useCourses';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { exportStudentsToCSV } from '@/actions/studentActions';
import { queryKeys } from '@/lib/react-query';
import { format } from 'date-fns';
import Link from 'next/link';
import type { EnrolledStudent } from '@/types';

// Helper function to generate student ID
function generateStudentId(userId: string): string {
  // Extract numeric part from UUID and create a 10-digit ID
  const numericPart = userId.replace(/\D/g, '').slice(0, 8);
  return `24${numericPart.padStart(8, '0')}`;
}

function StudentsTableSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-[180px]" />
          <Skeleton className="h-4 w-[250px]" />
        </div>
        <div className="flex space-x-3">
          <Skeleton className="h-10 w-[120px] rounded-xl" />
          <Skeleton className="h-10 w-[120px] rounded-xl" />
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
        <div className="bg-slate-50/80 dark:bg-slate-800/80 p-4">
          <div className="flex gap-4 mb-4">
            <Skeleton className="h-12 flex-1 rounded-xl" />
            <Skeleton className="h-12 w-[220px] rounded-xl" />
            <Skeleton className="h-12 w-[180px] rounded-xl" />
          </div>
        </div>

        <Table>
          <TableHeader className="bg-slate-50/80 dark:bg-slate-800/80">
            <TableRow>
              <TableHead className="py-4"><Skeleton className="h-5 w-[100px]" /></TableHead>
              <TableHead className="py-4"><Skeleton className="h-5 w-[80px]" /></TableHead>
              <TableHead className="py-4"><Skeleton className="h-5 w-[120px]" /></TableHead>
              <TableHead className="py-4"><Skeleton className="h-5 w-[100px]" /></TableHead>
              <TableHead className="py-4"><Skeleton className="h-5 w-[80px]" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                <TableCell className="py-4">
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-[120px]" />
                      <Skeleton className="h-3 w-[80px]" />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-[140px]" />
                    <Skeleton className="h-3 w-[100px]" />
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <Skeleton className="h-6 w-[100px] rounded-full" />
                </TableCell>
                <TableCell className="py-4">
                  <Skeleton className="h-4 w-[90px]" />
                </TableCell>
                <TableCell className="py-4">
                  <Skeleton className="h-8 w-8 rounded-md" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

interface SecureStudentsPageProps {
  className?: string;
}

export function SecureStudentsPage({ className }: SecureStudentsPageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // State for filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'course' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Fetch data
  const { data: students = [], isLoading: isLoadingStudents, error: studentsError } = useStudents();
  const { data: courses = [], isLoading: isLoadingCourses } = useCourses();

  // Mutations for actions
  const refreshMutation = useMutation({
    mutationFn: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.students.all() });
      return true;
    },
    onSuccess: () => {
      toast({
        title: 'Data Refreshed',
        description: 'Student data has been refreshed successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Refresh Failed',
        description: 'Failed to refresh student data. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const result = await exportStudentsToCSV();
      if (result?.data) {
        // Create and download CSV file
        const blob = new Blob([result.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename || 'students-export.csv';
        a.click();
        window.URL.revokeObjectURL(url);
      }
      return result;
    },
    onSuccess: () => {
      toast({
        title: 'Export Successful',
        description: 'Student data has been exported to CSV.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Export Failed',
        description: error instanceof Error ? error.message : 'Failed to export data.',
        variant: 'destructive',
      });
    },
  });

  // Filter and sort students
  const filteredAndSortedStudents = React.useMemo(() => {
    const filtered = students.filter((student: EnrolledStudent) => {
      const matchesSearch = (student.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                            (student.email || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCourse = selectedCourse === 'all' || student.courseName === selectedCourse;
      return matchesSearch && matchesCourse;
    });

    // Sort students
    filtered.sort((a: EnrolledStudent, b: EnrolledStudent) => {
      let aValue: string | Date;
      let bValue: string | Date;

      switch (sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'course':
          aValue = a.courseName;
          bValue = b.courseName;
          break;
        case 'date':
          aValue = new Date(a.admissionDate);
          bValue = new Date(b.admissionDate);
          break;
        default:
          aValue = a.name;
          bValue = b.name;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [students, searchTerm, selectedCourse, sortBy, sortOrder]);

  // Handle sort change
  const handleSort = useCallback((newSortBy: 'name' | 'course' | 'date') => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  }, [sortBy, sortOrder]);

  // Check authentication
  React.useEffect(() => {
    if (user && !['admin', 'accountant'].includes(user.role)) {
      router.push('/dashboard');
    }
  }, [user, router]);

  if (!user || !['admin', 'accountant'].includes(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
          <p className="text-muted-foreground">You don't have permission to view this page.</p>
        </div>
      </div>
    );
  }

  if (studentsError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-destructive">Error Loading Students</h3>
          <p className="text-muted-foreground mb-4">{studentsError?.toString() || 'An error occurred'}</p>
          <Button onClick={() => refreshMutation.mutate()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-foreground">
            Students
          </h1>
          <p className="text-muted-foreground text-base lg:text-lg">
            Manage enrolled students and their academic progress
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
            className="hover:bg-blue-50 hover:border-blue-200 transition-colors duration-200"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending}
            className="hover:bg-green-50 hover:border-green-200 transition-colors duration-200"
          >
            <Download className="h-4 w-4 mr-2" />
            {exportMutation.isPending ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </div>


      {/* Filters and Search */}
      <Card className="shadow-sm border-0 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950/50 dark:to-slate-900/50">
        <CardHeader className="pb-6">
          <CardTitle className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
            <div className="p-2 bg-slate-500/10 rounded-full">
              <Users className="h-5 w-5 text-slate-600 dark:text-slate-400" />
            </div>
            Students Management
          </CardTitle>
          <CardDescription className="text-slate-600/70 dark:text-slate-400/70">Search, filter, and manage your enrolled students</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input
                  placeholder="Search students by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 border-slate-200 focus:border-slate-300 bg-white/80 dark:bg-slate-800/80 dark:border-slate-700 dark:focus:border-slate-600 rounded-xl"
                />
              </div>
            </div>
            <Select value={selectedCourse} onValueChange={setSelectedCourse}>
              <SelectTrigger className="w-full lg:w-[220px] h-12 border-slate-200 focus:border-slate-300 bg-white/80 dark:bg-slate-800/80 dark:border-slate-700 dark:focus:border-slate-600 rounded-xl">
                <SelectValue placeholder="All Courses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.name}>
                    {course.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={`${sortBy}-${sortOrder}`} onValueChange={(value) => {
              const [newSortBy, newSortOrder] = value.split('-') as ['name' | 'course' | 'date', 'asc' | 'desc'];
              setSortBy(newSortBy);
              setSortOrder(newSortOrder);
            }}>
              <SelectTrigger className="w-full lg:w-[180px] h-12 border-slate-200 focus:border-slate-300 bg-white/80 dark:bg-slate-800/80 dark:border-slate-700 dark:focus:border-slate-600 rounded-xl">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name A-Z</SelectItem>
                <SelectItem value="name-desc">Name Z-A</SelectItem>
                <SelectItem value="course-asc">Course A-Z</SelectItem>
                <SelectItem value="course-desc">Course Z-A</SelectItem>
                <SelectItem value="date-desc">Newest First</SelectItem>
                <SelectItem value="date-asc">Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Students Table */}
          {isLoadingStudents ? (
            <StudentsTableSkeleton />
          ) : students.length === 0 ? (
            <div className="text-center py-16 px-8">
              <div className="mx-auto w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 rounded-full flex items-center justify-center mb-6">
                <Users className="h-12 w-12 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-3">
                {searchTerm || selectedCourse !== 'all' ? 'No students found' : 'No students enrolled yet'}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto leading-relaxed">
                {searchTerm || selectedCourse !== 'all'
                  ? 'No students match your current search criteria. Try adjusting your filters.'
                  : 'Students will appear here once applications are accepted and enrollment is complete.'}
              </p>
              {(searchTerm || selectedCourse !== 'all') && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCourse('all');
                  }}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
              <Table>
                <TableHeader className="bg-slate-50/80 dark:bg-slate-800/80">
                  <TableRow className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors duration-200 font-semibold text-slate-700 dark:text-slate-300 py-4"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-2">
                        Student
                        {sortBy === 'name' && (
                          <span className="text-slate-500">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300 py-4">Contact</TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors duration-200 font-semibold text-slate-700 dark:text-slate-300 py-4"
                      onClick={() => handleSort('course')}
                    >
                      <div className="flex items-center gap-2">
                        Course
                        {sortBy === 'course' && (
                          <span className="text-slate-500">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors duration-200 font-semibold text-slate-700 dark:text-slate-300 py-4"
                      onClick={() => handleSort('date')}
                    >
                      <div className="flex items-center gap-2">
                        Admission Date
                        {sortBy === 'date' && (
                          <span className="text-slate-500">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="font-semibold text-slate-700 dark:text-slate-300 py-4">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedStudents.map((student: EnrolledStudent) => (
                    <TableRow key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors duration-200">
                      <TableCell className="py-4">
                        <div className="flex items-center space-x-4">
                          <Avatar className="h-10 w-10 ring-2 ring-slate-100 dark:ring-slate-700">
                            <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600">
                              {(student.name || 'N A').split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{student.name || 'N/A'}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                              ID: {student.userId ? generateStudentId(student.userId) : 'N/A'}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{student.email}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">{student.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300">
                          {student.courseName}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {student.admissionDate ?
                            format(new Date(student.admissionDate), 'MMM dd, yyyy') :
                            'N/A'
                          }
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-9 w-9 p-0 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors duration-200">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel className="font-semibold">Actions</DropdownMenuLabel>
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link href={`/students/${student.id}`} className="flex items-center">
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </Link>
                            </DropdownMenuItem>
                            {user?.role === 'admin' && (
                              <DropdownMenuItem asChild className="cursor-pointer">
                                <Link href={`/students/${student.id}`} className="flex items-center">
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit Student
                                </Link>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => navigator.clipboard.writeText(student.email)}
                              className="cursor-pointer"
                            >
                              Copy Email
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

