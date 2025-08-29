/**
 * Homepage - Landing page for EduLite
 * Enhanced with SEO and structured data
 */

import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { generateMetadata } from '@/lib/seo/metadata';
import { 
  OrganizationStructuredData, 
  SoftwareApplicationStructuredData,
  WebsiteStructuredData 
} from '@/components/seo/StructuredData';

export const metadata: Metadata = generateMetadata({
  title: 'EduLite - Modern Student Management System for Educational Institutions',
  description: 'Streamline your educational institution with EduLite\'s comprehensive student management platform. Manage applications, enrollments, fees, and more with AI-powered assistance.',
  keywords: [
    'student management system',
    'education software',
    'school administration',
    'student enrollment',
    'fee management',
    'educational technology',
    'student portal',
    'academic management',
    'AI-powered education',
    'institutional software'
  ],
  canonical: process.env.NEXT_PUBLIC_BASE_URL,
});

export default function HomePage() {
  // Redirect to login for now, but keep SEO structure
  redirect('/login');

  // This component would contain the actual landing page content
  // For now, we redirect but maintain SEO structure
  return (
    <>
      {/* Structured Data for SEO */}
      <OrganizationStructuredData
        name="EduLite"
        description="Modern student management system for mid-size educational institutions"
        url={process.env.NEXT_PUBLIC_BASE_URL || 'https://edulite.co'}
        logo={`${process.env.NEXT_PUBLIC_BASE_URL}/icons/icon-512x512.png`}
        contactPoint={{
          telephone: '+1-555-0123',
          contactType: 'Customer Service',
          email: 'support@edulite.co',
        }}
      />
      
      <SoftwareApplicationStructuredData
        name="EduLite"
        description="Comprehensive student management platform for educational institutions"
        url={process.env.NEXT_PUBLIC_BASE_URL || 'https://edulite.co'}
        applicationCategory="BusinessApplication"
        operatingSystem="Web Browser"
        offers={{
          price: '0',
          priceCurrency: 'USD',
        }}
      />
      
      <WebsiteStructuredData
        name="EduLite"
        description="Modern student management system for educational institutions"
        url={process.env.NEXT_PUBLIC_BASE_URL || 'https://edulite.co'}
        potentialAction={{
          target: `${process.env.NEXT_PUBLIC_BASE_URL}/search?q={search_term_string}`,
          queryInput: 'required name=search_term_string',
        }}
      />
    </>
  );
}