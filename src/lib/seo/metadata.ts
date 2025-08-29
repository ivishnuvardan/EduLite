/**
 * SEO Metadata Management
 * Centralized SEO configuration and dynamic metadata generation
 */

import { Metadata } from 'next';

export interface SEOConfig {
    title: string;
    description: string;
    keywords?: string[];
    canonical?: string;
    openGraph?: {
        title?: string;
        description?: string;
        image?: string;
        type?: 'website' | 'article';
    };
    twitter?: {
        card?: 'summary' | 'summary_large_image';
        title?: string;
        description?: string;
        image?: string;
    };
    structuredData?: Record<string, any>;
}

const DEFAULT_SEO: SEOConfig = {
    title: 'EduLite - Modern Student Management System',
    description: 'Comprehensive student management platform for mid-size educational institutions. Manage applications, enrollments, fees, and more with AI-powered assistance.',
    keywords: [
        'student management system',
        'education software',
        'school administration',
        'student enrollment',
        'fee management',
        'educational technology',
        'student portal',
        'academic management'
    ],
    openGraph: {
        title: 'EduLite - Modern Student Management System',
        description: 'Streamline your educational institution with our comprehensive student management platform.',
        image: '/og-image.png',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'EduLite - Modern Student Management System',
        description: 'Streamline your educational institution with our comprehensive student management platform.',
        image: '/twitter-image.png',
    },
};

export function generateMetadata(config: Partial<SEOConfig> = {}): Metadata {
    const seoConfig = { ...DEFAULT_SEO, ...config };
    
    // Get the base URL from environment variables or use a default
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                   process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 
                   'https://edulite.example.com';

    return {
        metadataBase: new URL(baseUrl),
        title: seoConfig.title,
        description: seoConfig.description,
        keywords: seoConfig.keywords?.join(', '),
        alternates: {
            canonical: seoConfig.canonical,
        },
        openGraph: {
            title: seoConfig.openGraph?.title || seoConfig.title,
            description: seoConfig.openGraph?.description || seoConfig.description,
            images: seoConfig.openGraph?.image ? [seoConfig.openGraph.image] : undefined,
            type: seoConfig.openGraph?.type || 'website',
            siteName: 'EduLite',
        },
        twitter: {
            card: seoConfig.twitter?.card || 'summary_large_image',
            title: seoConfig.twitter?.title || seoConfig.title,
            description: seoConfig.twitter?.description || seoConfig.description,
            images: seoConfig.twitter?.image ? [seoConfig.twitter.image] : undefined,
        },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                'max-video-preview': -1,
                'max-image-preview': 'large',
                'max-snippet': -1,
            },
        },
        verification: {
            google: process.env.GOOGLE_SITE_VERIFICATION,
        },
    };
}

export function generateStructuredData(type: string, data: Record<string, any>) {
    const baseStructuredData = {
        '@context': 'https://schema.org',
        '@type': type,
        ...data,
    };

    return {
        __html: JSON.stringify(baseStructuredData),
    };
}

// Page-specific SEO configurations
export const PAGE_SEO_CONFIG = {
    dashboard: {
        title: 'Dashboard - EduLite',
        description: 'View comprehensive analytics and manage your educational institution from the EduLite dashboard.',
        keywords: ['dashboard', 'analytics', 'student metrics', 'education dashboard'],
    },
    students: {
        title: 'Student Management - EduLite',
        description: 'Manage enrolled students, view profiles, track academic progress, and handle student records efficiently.',
        keywords: ['student management', 'student records', 'academic tracking', 'enrollment'],
    },
    applications: {
        title: 'Application Management - EduLite',
        description: 'Process student applications, review submissions, and manage the admission workflow.',
        keywords: ['student applications', 'admissions', 'application processing', 'enrollment management'],
    },
    courses: {
        title: 'Course Management - EduLite',
        description: 'Create and manage courses, set schedules, assign instructors, and track course enrollment.',
        keywords: ['course management', 'curriculum', 'class scheduling', 'academic programs'],
    },
    'fee-management': {
        title: 'Fee Management - EduLite',
        description: 'Handle student fees, generate invoices, track payments, and manage financial records.',
        keywords: ['fee management', 'student billing', 'payment tracking', 'financial management'],
    },
    'ai-assistant': {
        title: 'AI Assistant - EduLite',
        description: 'Get instant help with student queries, administrative tasks, and system guidance through our AI assistant.',
        keywords: ['AI assistant', 'student support', 'automated help', 'educational AI'],
    },
    apply: {
        title: 'Apply Now - EduLite',
        description: 'Submit your application to join our educational institution. Easy online application process.',
        keywords: ['apply', 'student application', 'admission', 'enrollment application'],
    },
    login: {
        title: 'Login - EduLite',
        description: 'Access your EduLite account to manage students, courses, and administrative tasks.',
        keywords: ['login', 'sign in', 'access', 'authentication'],
    },
};

export function getPageSEO(page: keyof typeof PAGE_SEO_CONFIG): SEOConfig {
    return PAGE_SEO_CONFIG[page] || DEFAULT_SEO;
}