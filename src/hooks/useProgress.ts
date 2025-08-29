import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { queryKeys } from '@/lib/react-query';
import { useToast } from '@/hooks/use-toast';
import { 
  getStudentProgressForAllCourses,
  updateStudentProgress
} from '@/actions/progressActions';
import type { StudentCourseProgress } from '@/types';

// Hook to fetch student progress for all courses
export function useStudentProgress(studentId: string) {
  const { user, getIdToken } = useAuth();
  
  return useQuery<StudentCourseProgress[]>({
    queryKey: queryKeys.progress.byStudentId(studentId),
    queryFn: async () => {
      if (!user || !studentId) return [];
      const idToken = await getIdToken();
      return getStudentProgressForAllCourses(studentId, idToken);
    },
    enabled: !!user && !!studentId,
    staleTime: 5 * 60 * 1000, // 5 minutes for progress data
  });
}

// Hook to update student progress
export function useUpdateStudentProgress() {
  const { toast } = useToast();
  const { getIdToken } = useAuth();
  
  return useMutation({
    mutationFn: async ({ studentId, progressData }: { studentId: string; progressData: any }) => {
      const idToken = await getIdToken();
      return updateStudentProgress(studentId, progressData, [], idToken);
    },
    onSuccess: () => {
      toast({
        title: "Progress Updated",
        description: "Student progress has been updated successfully.",
      });
    },
    onError: (error) => {
      console.error("Failed to update student progress:", error);
      toast({
        title: "Error",
        description: "Could not update student progress. Please try again.",
        variant: "destructive",
      });
    },
  });
}