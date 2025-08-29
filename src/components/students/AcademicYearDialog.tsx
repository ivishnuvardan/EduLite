'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useAcademicYears } from '@/hooks/useAcademicYears';
import { updateStudentAcademicYear } from '@/actions/studentActions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, GraduationCap } from 'lucide-react';
import { queryClient } from '@/lib/react-query';

interface AcademicYearDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  studentName: string;
  currentAcademicYear?: string;
  onSuccess?: (newAcademicYear: string) => void;
}

export function AcademicYearDialog({
  open,
  onOpenChange,
  studentId,
  studentName,
  currentAcademicYear,
  onSuccess,
}: AcademicYearDialogProps) {
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);
  
  const { getIdToken } = useAuth();
  const { toast } = useToast();
  const { data: academicYears = [], isLoading: isLoadingAcademicYears } = useAcademicYears();

  const handleSubmit = async () => {
    if (!selectedAcademicYearId) {
      toast({
        title: 'Selection Required',
        description: 'Please select an academic year.',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdating(true);
    try {
      const idToken = await getIdToken();
      const result = await updateStudentAcademicYear(studentId, selectedAcademicYearId, idToken);
      
      if (result?.success) {
        toast({
          title: 'Academic Year Updated',
          description: result.message,
        });
        
        // Invalidate relevant queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['students'] });
        queryClient.invalidateQueries({ queryKey: ['students', studentId] });
        queryClient.invalidateQueries({ queryKey: ['fees'] });
        
        onSuccess?.(result.academicYear);
        onOpenChange(false);
        setSelectedAcademicYearId('');
      }
    } catch (error) {
      toast({
        title: 'Update Failed',
        description: error instanceof Error ? error.message : 'Failed to update academic year.',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancel = () => {
    setSelectedAcademicYearId('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            Change Academic Year
          </DialogTitle>
          <DialogDescription>
            Update the academic year for <strong>{studentName}</strong>.
            This will also update any associated fee records.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {currentAcademicYear && (
            <div className="rounded-lg bg-muted p-3">
              <Label className="text-sm font-medium text-muted-foreground">
                Current Academic Year
              </Label>
              <p className="text-sm font-semibold">{currentAcademicYear}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="academic-year">New Academic Year</Label>
            {isLoadingAcademicYears ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="ml-2 text-sm text-muted-foreground">Loading academic years...</span>
              </div>
            ) : (
              <Select
                value={selectedAcademicYearId}
                onValueChange={setSelectedAcademicYearId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{year.name}</span>
                        {year.isCurrent && (
                          <span className="ml-2 text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                            Current
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={isUpdating}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isUpdating || !selectedAcademicYearId || isLoadingAcademicYears}
          >
            {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Update Academic Year
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}