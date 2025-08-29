# Testing Guide for EduLite

This document provides guidelines and best practices for writing tests in the EduLite project.

## Table of Contents

1. [Testing Framework](#testing-framework)
2. [Test Structure](#test-structure)
3. [Component Testing](#component-testing)
4. [Utility Function Testing](#utility-function-testing)
5. [Server Action Testing](#server-action-testing)
6. [Test Utilities](#test-utilities)
7. [Running Tests](#running-tests)
8. [Best Practices](#best-practices)

## Testing Framework

EduLite uses Jest as the testing framework with Testing Library for React component testing. The test environment is configured to use JSDOM.

Key dependencies:
- `jest` - Test runner
- `@testing-library/react` - React testing utilities
- `@testing-library/jest-dom` - Custom Jest matchers for DOM elements

## Test Structure

Tests should be colocated with the code they're testing:
- Component tests: `src/components/ComponentName/__tests__/ComponentName.test.tsx`
- Utility tests: `src/lib/__tests__/utils.test.ts`
- Action tests: `src/actions/__tests__/actionName.test.ts`

## Component Testing

### Basic Component Test Example

```tsx
import { render, screen } from './test-utils';
import { Logo } from '../Logo';
import React from 'react';

describe('Logo', () => {
  it('renders the logo with correct text', () => {
    render(<Logo />);
    
    // Check if the logo icon is rendered
    const icon = screen.getByTestId('graduation-cap-icon');
    expect(icon).toBeInTheDocument();
    
    // Check if the text is rendered
    const logoText = screen.getByText('EduLite');
    expect(logoText).toBeInTheDocument();
  });
});
```

### Best Practices for Component Testing

1. Test user-facing behavior rather than implementation details
2. Use Testing Library's queries that reflect how users interact with the component
3. Mock external dependencies like API calls or context providers
4. Test different states (loading, error, success)

## Utility Function Testing

Utility functions are pure functions that are easy to test since they have no side effects.

### Example Utility Test

```ts
import { formatCurrency } from '../utils';

describe('formatCurrency', () => {
  it('should format currency correctly for Indian Rupees', () => {
    const result = formatCurrency(1000);
    expect(result).toBe('₹1,000');
  });
});
```

### Best Practices for Utility Testing

1. Test all edge cases and different input types
2. Verify the output matches the expected format
3. Test error conditions if applicable
4. Use descriptive test names that explain what is being tested

## Server Action Testing

Testing server actions can be complex due to their dependency on Next.js runtime features. For now, we recommend focusing on testing pure functions and components, and testing server actions manually.

### Current Limitations

Our current test setup has limitations when testing Next.js server actions directly. The `academicYearActions.test.ts` file demonstrates this issue, where we get errors related to Next.js runtime features not being available in the test environment.

### Recommended Approaches

If you need to test server actions, consider these approaches:

1. **Extract business logic**: Move the core business logic into pure functions that can be tested separately from the server actions.

2. **Integration tests**: Use integration tests with a test database to verify the complete flow.

3. **Mocking**: Create comprehensive mocks for Supabase client and authentication functions.

4. **Manual testing**: For now, manual testing of server actions is acceptable for critical functionality.

### Example of Business Logic Extraction

Instead of testing the entire server action, extract the validation logic:

```ts
// In your action file
import { validateAcademicYear } from './validation';

export async function createAcademicYear(formData: FormData): Promise<AcademicYear> {
  try {
    // Extract raw data
    const rawData = {
      name: formData.get('name') as string,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
    };
    
    // Validate using extracted function
    const validatedData = validateAcademicYear(rawData);
    
    // Rest of the implementation...
  } catch (error) {
    // Error handling...
  }
}

// In a separate validation file that can be easily tested
export function validateAcademicYear(data: any) {
  // Validation logic that can be tested independently
  // This function can be easily tested without Next.js runtime
}
```

Then test the validation function separately:

```ts
import { validateAcademicYear } from '../validation';

describe('validateAcademicYear', () => {
  it('should validate correct academic year data', () => {
    const data = {
      name: '2022-2023',
      startDate: '2022-06-01',
      endDate: '2023-05-31',
    };
    
    expect(() => validateAcademicYear(data)).not.toThrow();
  });
});
```

## Test Utilities

We have a custom test utilities file at `src/components/navigation/__tests__/test-utils.tsx` that re-exports Testing Library functions and provides a custom render function.

### Custom Render Function

```tsx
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
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run specific test files
```bash
npm test path/to/test/file.test.ts
```

## Best Practices

1. **Write clear test names**: Test names should clearly describe what is being tested and what the expected outcome is.

2. **Follow the Arrange-Act-Assert pattern**:
   - Arrange: Set up the test data and conditions
   - Act: Execute the code being tested
   - Assert: Verify the results

3. **Use beforeEach/afterEach for setup and teardown** when needed.

4. **Mock external dependencies** to isolate the code being tested.

5. **Test one thing at a time**: Each test should focus on a single behavior or scenario.

6. **Keep tests independent**: Tests should not depend on the execution order or state from other tests.

7. **Use appropriate matchers**: Choose Jest matchers that best express your assertions.

8. **Test edge cases**: Include tests for boundary conditions, error states, and unexpected inputs.

9. **Maintain test coverage**: Aim for meaningful coverage, but prioritize testing critical functionality.

10. **Keep tests maintainable**: Avoid overly complex test setups that are hard to understand or modify.