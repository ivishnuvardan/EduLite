'use client'

import { AcademicYearCard } from './AcademicYearCard'
import type { AcademicYear } from '@/types'

interface AcademicYearsListProps {
  academicYears: AcademicYear[]
}

export function AcademicYearsList({ academicYears }: AcademicYearsListProps) {
  if (!academicYears.length) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground">
          <p className="text-lg mb-2">No academic years found</p>
          <p className="text-sm">Create your first academic year to get started.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {academicYears.map((academicYear) => (
        <AcademicYearCard key={academicYear.id} academicYear={academicYear} />
      ))}
    </div>
  )
}