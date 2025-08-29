import { render, RenderOptions } from '@testing-library/react';
import React, { ReactElement } from 'react';

// Custom render function that can be used to wrap components with providers
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'queries'>
) => render(ui, { ...options });

// Re-export everything from testing-library
export * from '@testing-library/react';

// Override render method
export { customRender as render };