
'use server';

import { Resend } from 'resend';
import React from 'react';
import { env } from './env-validation';

export const sendEmail = async ({
  to,
  subject,
  reactElement,
}: {
  to: string | string[];
  subject: string;
  reactElement: React.ReactElement;
}) => {
  // Environment variables are already validated at startup
  
  try {
    const resend = new Resend((env as any).RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: (env as any).RESEND_FROM_EMAIL,
      to: to,
      subject: subject,
      react: reactElement,
    });

    if (error) {
      // Return a structured error response
      return { success: false, error: error.message || 'Unknown Resend error' };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Exception caught while sending email:', error);
    if (error instanceof Error) {
        return { success: false, error: error.message };
    }
    return { success: false, error: 'An unknown error occurred.' };
  }
};
