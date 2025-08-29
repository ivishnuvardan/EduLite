'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Database, CheckCircle, AlertCircle, Link as LinkIcon } from 'lucide-react'
import { runAcademicYearsMigration, runAcademicIntegrationMigration } from '@/actions/migrationActions'

export default function MigrationsPage() {
  const [isRunning, setIsRunning] = useState<string | null>(null)
  const [results, setResults] = useState<Record<string, { success: boolean; message: string }>>({})

  const runMigration = async (type: 'phase1' | 'phase2') => {
    setIsRunning(type)
    setResults(prev => ({ ...prev, [type]: { success: false, message: '' } }))
    
    try {
      const migrationResult = type === 'phase1' 
        ? await runAcademicYearsMigration()
        : await runAcademicIntegrationMigration()
      
      setResults(prev => ({ ...prev, [type]: migrationResult }))
    } catch (error) {
      setResults(prev => ({ ...prev, [type]: {
        success: false,
        message: error instanceof Error ? error.message : 'Migration failed with unknown error'
      }}))
    } finally {
      setIsRunning(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Database Migrations</h1>
        <p className="text-muted-foreground">
          Run database migrations to add new features to EduLite.
        </p>
      </div>

      {/* Phase 1: Foundation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Phase 1: Academic Years Foundation
          </CardTitle>
          <CardDescription>
            This migration adds academic years and terms management to EduLite. 
            Run this first to enable the Academic Years feature.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">This migration will:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Check if academic_years and academic_terms tables exist</li>
              <li>Insert a default 2024-2025 academic year if tables are empty</li>
              <li>Create default semesters for the academic year</li>
            </ul>
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-blue-800 font-medium mb-2">Manual SQL Setup Required:</p>
              <p className="text-blue-700 text-xs">
                If tables don't exist, you'll need to run the SQL migration manually in your Supabase SQL editor first. 
                The SQL file is located at: <code className="bg-blue-100 px-1 rounded">src/lib/migrations/001_academic_years.sql</code>
              </p>
            </div>
          </div>

          {results.phase1 && (
            <Alert className={results.phase1.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
              {results.phase1.success ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <AlertDescription className={results.phase1.success ? 'text-green-800' : 'text-red-800'}>
                {results.phase1.message}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={() => runMigration('phase1')} 
            disabled={isRunning === 'phase1'}
            className="w-full"
          >
            {isRunning === 'phase1' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isRunning === 'phase1' ? 'Running Migration...' : 'Run Phase 1 Migration'}
          </Button>

          {results.phase1?.success && (
            <div className="text-center">
              <Button variant="outline" asChild>
                <a href="/academic-years">
                  Go to Academic Years
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Phase 2: Integration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LinkIcon className="h-5 w-5" />
            Phase 2: Academic Integration
          </CardTitle>
          <CardDescription>
            This migration links existing data (applications, fees, leads) with academic years. 
            Run this after Phase 1 is complete.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">This migration will:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Add academic year references to existing applications</li>
              <li>Add academic year references to existing student fees</li>
              <li>Add academic year references to existing leads</li>
              <li>Associate all existing data with the current academic year</li>
            </ul>
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <p className="text-amber-800 font-medium mb-2">Prerequisites:</p>
              <p className="text-amber-700 text-xs">
                Phase 1 must be completed first and you must have a current academic year set.
              </p>
            </div>
          </div>

          {results.phase2 && (
            <Alert className={results.phase2.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
              {results.phase2.success ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <AlertDescription className={results.phase2.success ? 'text-green-800' : 'text-red-800'}>
                {results.phase2.message}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={() => runMigration('phase2')} 
            disabled={isRunning === 'phase2'}
            className="w-full"
            variant="secondary"
          >
            {isRunning === 'phase2' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isRunning === 'phase2' ? 'Running Integration...' : 'Run Phase 2 Integration'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}