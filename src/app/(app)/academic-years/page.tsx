'use client'

import { AcademicYearsList } from '@/components/academic-years/AcademicYearsList'
import { CreateAcademicYearDialog } from '@/components/academic-years/CreateAcademicYearDialog'
import { Calendar, GraduationCap, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useAcademicYears } from '@/hooks/useAcademicYears'
import type { AcademicYear } from '@/types'

export default function AcademicYearsPage() {
  const { data: academicYears = [], isLoading, error } = useAcademicYears(true)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Academic Years</h1>
          </div>
          <p className="text-muted-foreground">
            Manage academic years and terms for your institution.
          </p>
        </div>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    )
  }

  if (error || academicYears.length === 0) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Academic Years</h1>
          </div>
          <p className="text-muted-foreground">
            Manage academic years and terms for your institution.
          </p>
        </div>

        <Alert className="border-orange-200 bg-orange-50">
          <AlertCircle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <div className="space-y-3">
              <p>
                The Academic Years feature needs to be set up first. This will create the necessary 
                database tables and insert default data.
              </p>
              <Button asChild>
                <Link href="/admin/migrations">
                  Run Academic Years Setup
                </Link>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Academic Years</h1>
          </div>
          <p className="text-muted-foreground">
            Manage academic years and terms for your institution.
          </p>
        </div>
        <CreateAcademicYearDialog />
      </div>

      {/* Academic Years Summary */}
      {academicYears.length > 0 && (
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-primary">Academic Years Overview</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Total Programs:</span>
              <div className="font-medium">{academicYears.length}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Active Programs:</span>
              <div className="font-medium">{academicYears.filter((year: AcademicYear) => year.isActive).length}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Total Semesters:</span>
              <div className="font-medium">{academicYears.reduce((sum: number, year: AcademicYear) => sum + (year.terms?.length || 0), 0)}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Running Concurrently:</span>
              <div className="font-medium">Yes</div>
            </div>
          </div>
        </div>
      )}
      
      <AcademicYearsList academicYears={academicYears} />
    </div>
  )
}
