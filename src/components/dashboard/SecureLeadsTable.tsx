'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SecureLeadsTableProps {
  className?: string;
}

export function SecureLeadsTable({ 
  // Add any props if needed
}: SecureLeadsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads</CardTitle>
        <CardDescription>
          Leads table is temporarily unavailable during build optimization.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          This feature will be restored once the build issues are resolved.
        </p>
      </CardContent>
    </Card>
  );
}