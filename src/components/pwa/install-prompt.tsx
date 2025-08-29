'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePWA } from '@/hooks/use-pwa';
import { Download, X, Smartphone, Monitor, Share } from 'lucide-react';

export function InstallPrompt() {
  const { isInstallable, isInstalled, installApp, shareApp } = usePWA();
  const [isVisible, setIsVisible] = useState(true);
  const [isInstalling, setIsInstalling] = useState(false);

  if (!isInstallable || isInstalled || !isVisible) {
    return null;
  }

  const handleInstall = async () => {
    setIsInstalling(true);
    const success = await installApp();
    if (success) {
      setIsVisible(false);
    }
    setIsInstalling(false);
  };

  const handleShare = async () => {
    await shareApp();
  };

  return (
    <Card className="fixed bottom-4 right-4 w-80 z-50 shadow-lg border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" />
            <CardTitle className="text-sm">Install EduLite</CardTitle>
            <Badge variant="secondary" className="text-xs">PWA</Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-6 w-6 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription className="text-xs">
          Install EduLite for a better experience with offline access and faster loading.
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Monitor className="h-3 w-3" />
            <span>Works offline</span>
            <span>•</span>
            <span>Faster loading</span>
            <span>•</span>
            <span>Native feel</span>
          </div>
          
          <div className="flex gap-2">
            <Button
              onClick={handleInstall}
              disabled={isInstalling}
              className="flex-1 h-8 text-xs"
            >
              <Download className="h-3 w-3 mr-1" />
              {isInstalling ? 'Installing...' : 'Install App'}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleShare}
              className="h-8 px-2"
            >
              <Share className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Update notification component
export function UpdateNotification() {
  const { updateAvailable, isUpdating, applyUpdate } = useAppUpdate();
  const [isVisible, setIsVisible] = useState(true);

  if (!updateAvailable || !isVisible) {
    return null;
  }

  return (
    <Card className="fixed top-4 right-4 w-80 z-50 shadow-lg border-blue-200 bg-blue-50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium">Update Available</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-6 w-6 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <p className="text-xs text-muted-foreground mt-1 mb-3">
          A new version of EduLite is available with improvements and bug fixes.
        </p>
        
        <Button
          onClick={applyUpdate}
          disabled={isUpdating}
          size="sm"
          className="w-full h-8 text-xs"
        >
          {isUpdating ? 'Updating...' : 'Update Now'}
        </Button>
      </CardContent>
    </Card>
  );
}

// Import the hook at the top
import { useAppUpdate } from '@/hooks/use-pwa';