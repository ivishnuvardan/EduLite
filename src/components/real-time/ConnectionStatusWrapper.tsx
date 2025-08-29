import React from 'react';
import { ConnectionStatus } from './ConnectionStatus';

interface ConnectionStatusWrapperProps {
  showDetails?: boolean;
  compact?: boolean;
  className?: string;
}

export function ConnectionStatusWrapper({ showDetails, compact, className }: ConnectionStatusWrapperProps): JSX.Element {
  return <ConnectionStatus showDetails={showDetails} compact={compact} className={className} />;
}