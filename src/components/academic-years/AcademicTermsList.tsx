'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Star, Trash2, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { setCurrentAcademicTerm, deleteAcademicTerm } from '@/actions/academicYearActions'
import type { AcademicTerm } from '@/types'

interface AcademicTermsListProps {
  terms: AcademicTerm[]
}

export function AcademicTermsList({ terms }: AcademicTermsListProps) {
  const [isLoading, setIsLoading] = useState<string | null>(null)

  const handleSetCurrent = async (termId: string, termName: string) => {
    setIsLoading(termId)
    try {
      await setCurrentAcademicTerm(termId)
      toast.success(`${termName} is now the current term`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to set current term')
    } finally {
      setIsLoading(null)
    }
  }

  const handleDelete = async (termId: string, termName: string) => {
    if (!confirm(`Are you sure you want to delete ${termName}? This action cannot be undone.`)) {
      return
    }

    setIsLoading(termId)
    try {
      await deleteAcademicTerm(termId)
      toast.success('Academic term deleted successfully')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete academic term')
    } finally {
      setIsLoading(null)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd')
    } catch {
      return dateString
    }
  }

  const isActive = (term: AcademicTerm) => {
    const now = new Date()
    const start = new Date(term.startDate)
    const end = new Date(term.endDate)
    return now >= start && now <= end
  }

  if (!terms.length) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No terms created yet
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-muted-foreground mb-3">Academic Terms</h4>
      {terms.map((term) => (
        <div
          key={term.id}
          className={`flex items-center justify-between p-3 rounded-lg border ${
            term.isCurrent ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium">{term.name}</span>
                <Badge variant="outline" className="text-xs">
                  Term {term.termNumber}
                </Badge>
                {term.isCurrent && (
                  <Badge variant="default" className="text-xs">
                    <Star className="h-3 w-3 mr-1" />
                    Current
                  </Badge>
                )}
                {isActive(term) && !term.isCurrent && (
                  <Badge variant="secondary" className="text-xs">
                    <Clock className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {formatDate(term.startDate)} - {formatDate(term.endDate)}
              </div>
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!term.isCurrent && (
                <DropdownMenuItem 
                  onClick={() => handleSetCurrent(term.id, term.name)}
                  disabled={isLoading === term.id}
                >
                  <Star className="h-4 w-4 mr-2" />
                  Set as Current
                </DropdownMenuItem>
              )}
              <DropdownMenuItem 
                onClick={() => handleDelete(term.id, term.name)}
                disabled={isLoading === term.id}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ))}
    </div>
  )
}