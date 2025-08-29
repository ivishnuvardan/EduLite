'use server';

import { sendEmail } from '@/lib/email';
import { requireAuth } from '@/lib/server-auth';
import React from 'react';

/**
 * Test email functionality - sends a test email to verify Resend configuration
 * Only admins can use this function
 */
export async function sendTestEmail(idToken: string, testEmailAddress: string): Promise<{ success: boolean; message: string }> {
  await requireAuth(idToken, ['admin']);

  if (!testEmailAddress || !testEmailAddress.includes('@')) {
    return { success: false, message: 'Please provide a valid email address.' };
  }

  try {
    const result = await sendEmail({
      to: testEmailAddress,
      subject: 'EduLite Email Test - Configuration Verification',
      reactElement: React.createElement('div', {}, [
        React.createElement('h1', { key: 'title' }, 'EduLite Email Test'),
        React.createElement('p', { key: 'message' }, 'This is a test email to verify that your Resend email configuration is working correctly.'),
        React.createElement('p', { key: 'details' }, 'If you received this email, your email system is properly configured!'),
        React.createElement('hr', { key: 'separator' }),
        React.createElement('p', { key: 'footer', style: { fontSize: '12px', color: '#666' } }, 'Sent from EduLite Student Management System')
      ])
    });

    if (result.success) {
      return { 
        success: true, 
        message: `Test email sent successfully to ${testEmailAddress}. Check your inbox!` 
      };
    } else {
      return { 
        success: false, 
        message: `Failed to send test email: ${result.error}` 
      };
    }
  } catch (error: unknown) {
    console.error('Error in sendTestEmail:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Error sending test email: ${errorMessage}`
    };
  }
}

/**
 * Test application status email functionality
 * Only admins can use this function
 */
export async function sendTestApplicationEmail(
  idToken: string,
  testEmailAddress: string,
  emailType: 'submitted' | 'accepted' | 'rejected'
): Promise<{ success: boolean; message: string }> {
  await requireAuth(idToken, ['admin']);

  if (!testEmailAddress || !testEmailAddress.includes('@')) {
    return { success: false, message: 'Please provide a valid email address.' };
  }

  try {
    let subject = '';
    let reactElement;

    if (emailType === 'submitted') {
      subject = 'Test: New Application Received';
      reactElement = React.createElement('div', {}, [
        React.createElement('h1', { key: 'title' }, 'New Application Received'),
        React.createElement('p', { key: 'message' }, 'This is a test of the new application notification email.'),
        React.createElement('p', { key: 'details' }, 'Applicant: Test User'),
        React.createElement('p', { key: 'course' }, 'Course: Test Course'),
        React.createElement('p', { key: 'date' }, `Application Date: ${new Date().toLocaleDateString()}`),
      ]);
    } else {
      subject = `Test: Application ${emailType === 'accepted' ? 'Accepted' : 'Rejected'}`;
      reactElement = React.createElement('div', {}, [
        React.createElement('h1', { key: 'title' }, `Application ${emailType === 'accepted' ? 'Accepted' : 'Rejected'}`),
        React.createElement('p', { key: 'message' }, `This is a test of the application ${emailType} notification email.`),
        React.createElement('p', { key: 'details' }, 'Dear Test User,'),
        React.createElement('p', { key: 'status' }, `Your application status is now: ${emailType === 'accepted' ? 'Accepted' : 'Rejected'}`),
      ]);
    }

    const result = await sendEmail({
      to: testEmailAddress,
      subject,
      reactElement
    });

    if (result.success) {
      return {
        success: true,
        message: `Test ${emailType} email sent successfully to ${testEmailAddress}. Check your inbox!`
      };
    } else {
      return {
        success: false,
        message: `Failed to send test ${emailType} email: ${result.error}`
      };
    }
  } catch (error: unknown) {
    console.error(`Error in sendTest${emailType}Email:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      message: `Error sending test ${emailType} email: ${errorMessage}`
    };
  }
}
