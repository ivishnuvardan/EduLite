'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SecureCoursesPageProps {
  className?: string;
}

export default function SecureCoursesPage({ 
  // Add any props if needed
}: SecureCoursesPageProps) {
  return (
    <div className="container mx-auto py-6">
      <Card>
        <CardHeader>
          <CardTitle>Courses</CardTitle>
          <CardDescription>
            Course management is temporarily unavailable during build optimization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This feature will be restored once the build issues are resolved.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}