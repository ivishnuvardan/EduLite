'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Settings, 
  Mail, 
  Building, 
  Users, 
  DollarSign, 
  Loader2, 
  Save,
  TestTube,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ImageUpload } from '@/components/ui/image-upload';
import { EmailTestComponent } from './EmailTestComponent';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { getSystemSettings, updateSystemSettings } from '@/actions/settingsActions';
import type { SystemSettings } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

const systemSettingsSchema = z.object({
  institutionName: z.string().min(3, 'Institution name must be at least 3 characters.'),
  institutionAddress: z.string().min(10, 'Address must be at least 10 characters.'),
  institutionEmail: z.string().email('Please enter a valid email address.'),
  logoUrl: z.string().optional().or(z.literal('')),
  sendNewApplicationEmail: z.boolean(),
  applicationsOpen: z.boolean(),
  defaultDueDateDays: z.number().min(1, 'Due date days must be at least 1').max(365, 'Due date days cannot exceed 365'),
});

type SystemSettingsFormValues = z.infer<typeof systemSettingsSchema>;

interface SystemSettingsPageProps {
  className?: string;
}

export default function SystemSettingsPage({ className }: SystemSettingsPageProps) {
  const { user, getIdToken } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);

  const form = useForm<SystemSettingsFormValues>({
    resolver: zodResolver(systemSettingsSchema),
    defaultValues: {
      institutionName: '',
      institutionAddress: '',
      institutionEmail: '',
      logoUrl: '',
      sendNewApplicationEmail: true,
      applicationsOpen: true,
      defaultDueDateDays: 30,
    },
  });

  const fetchSettings = useCallback(async () => {
    if (user?.role !== 'admin') return;
    
    setIsLoading(true);
    try {
      const settings = await getSystemSettings();
      setSystemSettings(settings);
      form.reset({
        institutionName: settings.institutionName,
        institutionAddress: settings.institutionAddress,
        institutionEmail: settings.institutionEmail,
        logoUrl: settings.logoUrl || '',
        sendNewApplicationEmail: settings.sendNewApplicationEmail,
        applicationsOpen: settings.applicationsOpen,
        defaultDueDateDays: settings.defaultDueDateDays,
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Could not load system settings.", 
        variant: "destructive" 
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.role, toast, form]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const onSubmit = async (data: SystemSettingsFormValues) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      const idToken = await getIdToken();
      await updateSystemSettings(data, idToken);
      setSystemSettings(prev => prev ? { ...prev, ...data } : null);
      toast({ 
        title: "Settings Updated", 
        description: "System settings have been saved successfully." 
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Failed to update settings.";
      toast({ 
        title: "Error", 
        description: errorMessage, 
        variant: "destructive" 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickToggle = async (key: 'sendNewApplicationEmail' | 'applicationsOpen', checked: boolean) => {
    if (!user) return;
    
    // Optimistic update
    form.setValue(key, checked);
    
    try {
      const idToken = await getIdToken();
      await updateSystemSettings({ [key]: checked }, idToken);
      const settingName = key === 'sendNewApplicationEmail' ? 'New application emails' : 'Public applications';
      toast({
        title: "Setting Updated",
        description: `${settingName} have been ${checked ? 'enabled' : 'disabled'}.`,
      });
    } catch (error) {
      // Revert optimistic update
      form.setValue(key, !checked);
      toast({ 
        title: "Error", 
        description: `Failed to update ${key} setting.`, 
        variant: "destructive" 
      });
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Restricted</AlertTitle>
          <AlertDescription>
            Only administrators can access system settings.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary">System Settings</h1>
        <p className="text-muted-foreground">
          Configure system-wide settings and preferences for your institution.
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="enrollment">Enrollment</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Building className="h-6 w-6 text-primary" />
                <CardTitle>Institution Information</CardTitle>
              </div>
              <CardDescription>
                Configure your institution's basic information and branding.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="institutionName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution Name</FormLabel>
                        <FormControl>
                          <Input {...field} disabled={isSubmitting} />
                        </FormControl>
                        <FormDescription>
                          This name will appear on certificates, emails, and public pages.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="institutionAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution Address</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={3} disabled={isSubmitting} />
                        </FormControl>
                        <FormDescription>
                          Complete address including city, state, and postal code.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="institutionEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Public Contact Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} disabled={isSubmitting} />
                        </FormControl>
                        <FormDescription>
                          This email will be displayed on public pages and used for general inquiries.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <ImageUpload
                            value={field.value}
                            onChange={field.onChange}
                            disabled={isSubmitting}
                            label="Institution Logo"
                            description="Upload your institution's logo or paste a URL. Leave blank to use the default icon."
                            maxSize={2}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="bg-primary hover:bg-primary/90"
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Institution Details
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="enrollment" className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Users className="h-6 w-6 text-primary" />
                <CardTitle>Enrollment Settings</CardTitle>
              </div>
              <CardDescription>
                Control the application and enrollment process.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between rounded-lg border p-4 shadow-sm">
                <div className="space-y-0.5">
                  <Label htmlFor="applications-open" className="text-base font-medium">
                    Accept New Applications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Enable or disable the public application form for new students.
                  </p>
                </div>
                <Switch
                  id="applications-open"
                  checked={form.watch('applicationsOpen')}
                  onCheckedChange={(checked) => handleQuickToggle('applicationsOpen', checked)}
                />
              </div>

              <Form {...form}>
                <FormField
                  control={form.control}
                  name="defaultDueDateDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Fee Due Date (Days)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 30)}
                          disabled={isSubmitting}
                          min={1}
                          max={365}
                        />
                      </FormControl>
                      <FormDescription>
                        Number of days from acceptance to fee due date. Default is 30 days.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Form>

              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Application Status</AlertTitle>
                <AlertDescription>
                  Applications are currently{' '}
                  <Badge variant={form.watch('applicationsOpen') ? 'outline' : 'destructive'}>
                    {form.watch('applicationsOpen') ? 'Open' : 'Closed'}
                  </Badge>
                  {' '}for new students.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Mail className="h-6 w-6 text-primary" />
                <CardTitle>Notification Settings</CardTitle>
              </div>
              <CardDescription>
                Configure how and when notifications are sent.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between rounded-lg border p-4 shadow-sm">
                <div className="space-y-0.5">
                  <Label htmlFor="application-emails" className="text-base font-medium">
                    New Application Emails
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Receive an email notification for each new student application submitted.
                  </p>
                </div>
                <Switch
                  id="application-emails"
                  checked={form.watch('sendNewApplicationEmail')}
                  onCheckedChange={(checked) => handleQuickToggle('sendNewApplicationEmail', checked)}
                />
              </div>

              <Alert>
                <Mail className="h-4 w-4" />
                <AlertTitle>Email Notifications</AlertTitle>
                <AlertDescription>
                  New application emails are currently{' '}
                  <Badge variant={form.watch('sendNewApplicationEmail') ? 'outline' : 'secondary'}>
                    {form.watch('sendNewApplicationEmail') ? 'Enabled' : 'Disabled'}
                  </Badge>
                  . Additional notification controls are under development.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <TestTube className="h-6 w-6 text-primary" />
                <CardTitle>Email Configuration</CardTitle>
              </div>
              <CardDescription>
                Test and configure email delivery settings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EmailTestComponent />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}