'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Mail, 
  Users, 
  Send, 
  FileText, 
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  X,
  Plus,
  Trash2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: 'welcome' | 'reminder' | 'notification' | 'marketing' | 'custom';
}

interface BulkEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipients: Array<{
    id: string;
    name: string;
    email: string;
    type?: 'student' | 'lead' | 'applicant';
  }>;
  onSend: (emailData: {
    subject: string;
    body: string;
    recipients: string[];
    template?: string;
    scheduledFor?: Date;
  }) => Promise<void>;
}

const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'welcome',
    name: 'Welcome Message',
    subject: 'Welcome to {{institutionName}}!',
    body: 'Dear {{name}},\n\nWelcome to our institution! We are excited to have you join our community.\n\nBest regards,\n{{institutionName}} Team',
    category: 'welcome'
  },
  {
    id: 'fee-reminder',
    name: 'Fee Payment Reminder',
    subject: 'Fee Payment Reminder - {{courseName}}',
    body: 'Dear {{name}},\n\nThis is a friendly reminder that your fee payment for {{courseName}} is due on {{dueDate}}.\n\nAmount Due: ₹{{amount}}\n\nPlease make the payment at your earliest convenience.\n\nThank you,\n{{institutionName}}',
    category: 'reminder'
  },
  {
    id: 'application-update',
    name: 'Application Status Update',
    subject: 'Application Status Update',
    body: 'Dear {{name}},\n\nWe wanted to update you on the status of your application for {{courseName}}.\n\nStatus: {{status}}\n\nWe will keep you informed of any further updates.\n\nBest regards,\nAdmissions Team',
    category: 'notification'
  },
  {
    id: 'course-announcement',
    name: 'Course Announcement',
    subject: 'Important Course Announcement - {{courseName}}',
    body: 'Dear Students,\n\nWe have an important announcement regarding {{courseName}}.\n\n{{announcement}}\n\nIf you have any questions, please don\'t hesitate to contact us.\n\nBest regards,\nAcademic Team',
    category: 'notification'
  }
];

export function BulkEmailDialog({ open, onOpenChange, recipients, onSend }: BulkEmailDialogProps) {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>(
    recipients.map(r => r.id)
  );
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Handle template selection
  const handleTemplateSelect = (templateId: string) => {
    const template = EMAIL_TEMPLATES.find(t => t.id === templateId);
    if (template) {
      setSelectedTemplate(templateId);
      setSubject(template.subject);
      setBody(template.body);
    }
  };

  // Handle recipient selection
  const handleRecipientToggle = (recipientId: string) => {
    setSelectedRecipients(prev => 
      prev.includes(recipientId)
        ? prev.filter(id => id !== recipientId)
        : [...prev, recipientId]
    );
  };

  // Select all recipients
  const handleSelectAll = () => {
    setSelectedRecipients(recipients.map(r => r.id));
  };

  // Deselect all recipients
  const handleDeselectAll = () => {
    setSelectedRecipients([]);
  };

  // Preview email with sample data
  const getPreviewContent = () => {
    const sampleData = {
      name: 'John Doe',
      institutionName: 'EduLite Academy',
      courseName: 'Computer Science',
      dueDate: '2024-02-15',
      amount: '25,000',
      status: 'Under Review',
      announcement: 'Classes will resume on Monday, February 12th.'
    };

    let previewSubject = subject;
    let previewBody = body;

    // Replace placeholders with sample data
    Object.entries(sampleData).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      previewSubject = previewSubject.replace(new RegExp(placeholder, 'g'), value);
      previewBody = previewBody.replace(new RegExp(placeholder, 'g'), value);
    });

    return { subject: previewSubject, body: previewBody };
  };

  // Handle send email
  const handleSend = async () => {
    if (!subject.trim() || !body.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please provide both subject and body for the email.',
        variant: 'destructive',
      });
      return;
    }

    if (selectedRecipients.length === 0) {
      toast({
        title: 'No Recipients',
        description: 'Please select at least one recipient.',
        variant: 'destructive',
      });
      return;
    }

    setIsSending(true);

    try {
      const scheduledFor = isScheduled && scheduledDate && scheduledTime
        ? new Date(`${scheduledDate}T${scheduledTime}`)
        : undefined;

      await onSend({
        subject,
        body,
        recipients: selectedRecipients,
        template: selectedTemplate || undefined,
        scheduledFor,
      });

      toast({
        title: 'Email Sent Successfully',
        description: `Email ${isScheduled ? 'scheduled' : 'sent'} to ${selectedRecipients.length} recipient(s).`,
      });

      onOpenChange(false);
      
      // Reset form
      setSubject('');
      setBody('');
      setSelectedTemplate('');
      setSelectedRecipients(recipients.map(r => r.id));
      setIsScheduled(false);
      setScheduledDate('');
      setScheduledTime('');
    } catch (error) {
      toast({
        title: 'Send Failed',
        description: 'Failed to send email. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  const selectedRecipientsData = recipients.filter(r => selectedRecipients.includes(r.id));
  const preview = getPreviewContent();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Bulk Email
          </DialogTitle>
          <DialogDescription>
            Send emails to multiple recipients at once
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Template Selection */}
          <div className="space-y-2">
            <Label>Email Template (Optional)</Label>
            <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a template or create custom email" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Custom Email</SelectItem>
                {EMAIL_TEMPLATES.map((template) => (
                  <SelectItem key={template.id} value={template.id}>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {template.name}
                      <Badge variant="outline" className="text-xs">
                        {template.category}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Email Composition */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter email subject"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="body">Message Body</Label>
                <Textarea
                  id="body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Enter your message..."
                  rows={8}
                />
                <div className="text-xs text-muted-foreground">
                  Use placeholders like {'{'}{'{'} name {'}'}{'}'}, {'{'}{'{'} institutionName {'}'}{'}'}, {'{'}{'{'} courseName {'}'}{'}'}
                </div>
              </div>

              {/* Scheduling */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="schedule"
                    checked={isScheduled}
                    onCheckedChange={(checked) => setIsScheduled(checked === true)}
                  />
                  <Label htmlFor="schedule" className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Schedule for later
                  </Label>
                </div>

                {isScheduled && (
                  <div className="grid gap-2 sm:grid-cols-2 pl-6">
                    <div>
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div>
                      <Label htmlFor="time">Time</Label>
                      <Input
                        id="time"
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recipients & Preview */}
            <div className="space-y-4">
              {/* Recipients */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Recipients ({selectedRecipients.length}/{recipients.length})</Label>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAll}
                      disabled={selectedRecipients.length === recipients.length}
                    >
                      Select All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeselectAll}
                      disabled={selectedRecipients.length === 0}
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <ScrollArea className="h-32 border rounded-md p-2">
                  <div className="space-y-2">
                    {recipients.map((recipient) => (
                      <div key={recipient.id} className="flex items-center space-x-2">
                        <Checkbox
                          checked={selectedRecipients.includes(recipient.id)}
                          onCheckedChange={() => handleRecipientToggle(recipient.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">
                            {recipient.name}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {recipient.email}
                          </div>
                        </div>
                        {recipient.type && (
                          <Badge variant="outline" className="text-xs">
                            {recipient.type}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Preview</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewMode(!previewMode)}
                  >
                    {previewMode ? 'Hide' : 'Show'} Preview
                  </Button>
                </div>

                {previewMode && (
                  <div className="border rounded-md p-3 bg-muted/50">
                    <div className="space-y-2">
                      <div>
                        <div className="text-xs text-muted-foreground">Subject:</div>
                        <div className="text-sm font-medium">{preview.subject}</div>
                      </div>
                      <Separator />
                      <div>
                        <div className="text-xs text-muted-foreground">Body:</div>
                        <div className="text-sm whitespace-pre-wrap">{preview.body}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary */}
          {selectedRecipients.length > 0 && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Ready to {isScheduled ? 'schedule' : 'send'} email to {selectedRecipients.length} recipient(s)
                {isScheduled && scheduledDate && scheduledTime && (
                  <span> on {scheduledDate} at {scheduledTime}</span>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={isSending || selectedRecipients.length === 0}
          >
            {isSending ? (
              <>
                <Clock className="h-4 w-4 mr-2 animate-spin" />
                {isScheduled ? 'Scheduling...' : 'Sending...'}
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                {isScheduled ? 'Schedule Email' : 'Send Email'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}