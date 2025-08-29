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

  it('renders with correct default size', () => {
    render(<Logo />);
    
    const iconContainer = screen.getByTestId('graduation-cap-icon').parentElement;
    const logoText = screen.getByText('EduLite');
    
    expect(iconContainer).toHaveClass('h-7');
    expect(iconContainer).toHaveClass('w-7');
    expect(logoText).toHaveClass('text-2xl');
  });

  it('renders with small size when specified', () => {
    render(<Logo size="sm" />);
    
    const iconContainer = screen.getByTestId('graduation-cap-icon').parentElement;
    const logoText = screen.getByText('EduLite');
    
    expect(iconContainer).toHaveClass('h-6');
    expect(iconContainer).toHaveClass('w-6');
    expect(logoText).toHaveClass('text-xl');
  });

  it('renders with large size when specified', () => {
    render(<Logo size="lg" />);
    
    const iconContainer = screen.getByTestId('graduation-cap-icon').parentElement;
    const logoText = screen.getByText('EduLite');
    
    expect(iconContainer).toHaveClass('h-8');
    expect(iconContainer).toHaveClass('w-8');
    expect(logoText).toHaveClass('text-3xl');
  });

  it('has a link to the home page', () => {
    render(<Logo />);
    
    const link = screen.getByRole('link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/');
  });
});