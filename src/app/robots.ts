/**
 * Robots.txt Configuration
 * Controls search engine crawling behavior
 */

import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://edulite.co';
  
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/apply',
          '/login',
        ],
        disallow: [
          '/dashboard',
          '/students',
          '/applications',
          '/courses',
          '/fee-management',
          '/ai-assistant',
          '/settings',
          '/api/',
          '/_next/',
          '/admin/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/apply',
          '/login',
        ],
        disallow: [
          '/dashboard',
          '/students',
          '/applications',
          '/courses',
          '/fee-management',
          '/ai-assistant',
          '/settings',
          '/api/',
          '/_next/',
          '/admin/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}