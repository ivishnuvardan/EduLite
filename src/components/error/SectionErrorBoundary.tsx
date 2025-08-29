'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  children: ReactNode;
  section: string;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo, section: string) => void;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Section-specific error boundary for isolating errors to specific UI sections
 */
export class SectionErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log error with section context
    console.error(`Error in ${this.props.section} section:`, error, errorInfo);
    
    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo, this.props.section);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default section error UI (more compact than full page error)
      return (
        <Card className="my-4 border-red-200">
          <CardHeader className="pb-2">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
              <CardTitle className="text-base">
                Error in {this.props.section} section
              </CardTitle>
            </div>
            <CardDescription>
              This section encountered an error but the rest of the page is still functional.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button onClick={this.handleRetry} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reload Section
            </Button>
            
            {this.props.showDetails && this.state.error && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  Error Details
                </summary>
                <div className="mt-2 p-2 bg-muted rounded-md text-xs font-mono">
                  <div className="text-red-600 font-semibold">
                    {this.state.error.name}: {this.state.error.message}
                  </div>
                </div>
              </details>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

// Pre-configured section error boundaries
export const DashboardErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="dashboard" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const ApplicationsErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="applications" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const StudentsErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="students" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const CoursesErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="courses" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const FinancialErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="financial" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const AIAssistantErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="ai-assistant" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);

export const SettingsErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <SectionErrorBoundary section="settings" showDetails={false}>
    {children}
  </SectionErrorBoundary>
);