'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { 
  Calendar, 
  MoreHorizontal, 
  Star, 
  StarOff, 
  Trash2, 
  Edit,
  Plus,
  Clock
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { toggleAcademicYearStatus, deleteAcademicYear } from '@/actions/academicYearActions'
import { CreateAcademicTermDialog } from './CreateAcademicTermDialog'
import { EditAcademicYearDialog } from './EditAcademicYearDialog'
import { AcademicTermsList } from './AcademicTermsList'
import type { AcademicYear } from '@/types'

interface AcademicYearCardProps {
  academicYear: AcademicYear
}

export function AcademicYearCard({ academicYear }: AcademicYearCardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)

  const handleToggleStatus = async () => {
    setIsLoading(true)
    try {
      const newStatus = !academicYear.isActive
      await toggleAcademicYearStatus(academicYear.id, newStatus)
      toast.success(`${academicYear.name} is now ${newStatus ? 'active' : 'inactive'}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update academic year status')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${academicYear.name}? This action cannot be undone.`)) {
      return
    }

    setIsLoading(true)
    try {
      await deleteAcademicYear(academicYear.id)
      toast.success('Academic year deleted successfully')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete academic year')
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy')
    } catch {
      return dateString
    }
  }

  const isActive = () => {
    const now = new Date()
    const start = new Date(academicYear.startDate)
    const end = new Date(academicYear.endDate)
    return now >= start && now <= end
  }

  return (
    <Card className={`transition-all duration-200 ${!academicYear.isActive ? 'opacity-60' : ''}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {academicYear.name}
          <Badge variant={academicYear.isActive ? "default" : "secondary"} className="ml-2">
            {academicYear.isActive ? "Active" : "Inactive"}
          </Badge>
        </CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setShowEditDialog(true)} disabled={isLoading}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleToggleStatus} disabled={isLoading}>
              {academicYear.isActive ? (
                <>
                  <StarOff className="h-4 w-4 mr-2" />
                  Mark as Inactive
                </>
              ) : (
                <>
                  <Star className="h-4 w-4 mr-2" />
                  Mark as Active
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowTerms(!showTerms)}>
              <Calendar className="h-4 w-4 mr-2" />
              {showTerms ? 'Hide Terms' : 'Show Terms'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDelete} disabled={isLoading}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Start: {formatDate(academicYear.startDate)}</span>
            <span>End: {formatDate(academicYear.endDate)}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {academicYear.terms?.length || 0} term(s)
            </div>
            <CreateAcademicTermDialog 
              academicYearId={academicYear.id}
              academicYearName={academicYear.name}
            />
          </div>

          {showTerms && academicYear.terms && (
            <div className="mt-4 pt-4 border-t">
              <AcademicTermsList terms={academicYear.terms} />
            </div>
          )}
        </div>
      </CardContent>

      {/* Edit Academic Year Dialog */}
      <EditAcademicYearDialog
        academicYear={academicYear}
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
      />
    </Card>
  )
}