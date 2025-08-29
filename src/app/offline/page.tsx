'use client';

/**
 * Offline Page
 * Displayed when user is offline and page is not cached
 */

import { Wifi, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <Wifi className="h-8 w-8 text-muted-foreground" />
          </div>
          <CardTitle className="text-2xl">You're Offline</CardTitle>
          <CardDescription>
            It looks like you've lost your internet connection. Some features may not be available.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">While offline, you can still:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>View previously loaded pages</li>
              <li>Access cached student data</li>
              <li>Use basic navigation features</li>
            </ul>
          </div>
          
          <Button
            onClick={() => window.location.reload()}
            className="w-full"
            variant="default"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          
          <Button
            onClick={() => window.history.back()}
            className="w-full"
            variant="outline"
          >
            Go Back
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}