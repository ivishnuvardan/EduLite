/**
 * Structured Data Components
 * Provides JSON-LD structured data for better SEO
 */

import { generateStructuredData } from '@/lib/seo/metadata';

interface OrganizationStructuredDataProps {
  name: string;
  description: string;
  url: string;
  logo?: string;
  contactPoint?: {
    telephone: string;
    contactType: string;
    email?: string;
  };
}

export function OrganizationStructuredData({
  name,
  description,
  url,
  logo,
  contactPoint,
}: OrganizationStructuredDataProps) {
  const structuredData = generateStructuredData('Organization', {
    name,
    description,
    url,
    logo: logo ? { '@type': 'ImageObject', url: logo } : undefined,
    contactPoint: contactPoint ? {
      '@type': 'ContactPoint',
      ...contactPoint,
    } : undefined,
    sameAs: [
      // Add social media links here
    ],
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={structuredData}
    />
  );
}

interface SoftwareApplicationStructuredDataProps {
  name: string;
  description: string;
  url: string;
  applicationCategory: string;
  operatingSystem: string;
  offers?: {
    price: string;
    priceCurrency: string;
  };
}

export function SoftwareApplicationStructuredData({
  name,
  description,
  url,
  applicationCategory,
  operatingSystem,
  offers,
}: SoftwareApplicationStructuredDataProps) {
  const structuredData = generateStructuredData('SoftwareApplication', {
    name,
    description,
    url,
    applicationCategory,
    operatingSystem,
    offers: offers ? {
      '@type': 'Offer',
      ...offers,
    } : undefined,
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={structuredData}
    />
  );
}

interface WebsiteStructuredDataProps {
  name: string;
  description: string;
  url: string;
  potentialAction?: {
    target: string;
    queryInput: string;
  };
}

export function WebsiteStructuredData({
  name,
  description,
  url,
  potentialAction,
}: WebsiteStructuredDataProps) {
  const structuredData = generateStructuredData('WebSite', {
    name,
    description,
    url,
    potentialAction: potentialAction ? {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: potentialAction.target,
      },
      'query-input': potentialAction.queryInput,
    } : undefined,
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={structuredData}
    />
  );
}

interface BreadcrumbStructuredDataProps {
  items: Array<{
    name: string;
    url: string;
  }>;
}

export function BreadcrumbStructuredData({ items }: BreadcrumbStructuredDataProps) {
  const structuredData = generateStructuredData('BreadcrumbList', {
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={structuredData}
    />
  );
}

interface FAQStructuredDataProps {
  questions: Array<{
    question: string;
    answer: string;
  }>;
}

export function FAQStructuredData({ questions }: FAQStructuredDataProps) {
  const structuredData = generateStructuredData('FAQPage', {
    mainEntity: questions.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    })),
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={structuredData}
    />
  );
}