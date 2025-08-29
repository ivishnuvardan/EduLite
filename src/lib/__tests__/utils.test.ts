import { cn, formatCurrency, generateNumericId, generateStudentId } from '../utils';

describe('utils', () => {
  describe('cn', () => {
    it('should merge class names correctly', () => {
      const result = cn('class1', 'class2');
      expect(result).toContain('class1');
      expect(result).toContain('class2');
    });

    it('should handle conditional class names', () => {
      const result = cn('class1', false && 'class2', 'class3');
      expect(result).toContain('class1');
      expect(result).not.toContain('class2');
      expect(result).toContain('class3');
    });
  });

  describe('formatCurrency', () => {
    it('should format currency correctly for Indian Rupees', () => {
      const result = formatCurrency(1000);
      expect(result).toBe('₹1,000');
    });

    it('should format currency with decimal places', () => {
      const result = formatCurrency(1000.50);
      expect(result).toBe('₹1,000.5');
    });

    it('should format currency with two decimal places when needed', () => {
      const result = formatCurrency(1000.55);
      expect(result).toBe('₹1,000.55');
    });

    it('should format large currency amounts', () => {
      const result = formatCurrency(1000000);
      expect(result).toBe('₹10,00,000');
    });
  });

  describe('generateNumericId', () => {
    it('should generate a 10-digit numeric ID from a UUID', () => {
      const uuid = '123e4567-e89b-12d3-a456-426614174000';
      const result = generateNumericId(uuid);
      
      expect(result).toHaveLength(10);
      expect(result).toMatch(/^\d{10}$/);
    });

    it('should generate consistent IDs for the same input', () => {
      const uuid = '123e4567-e89b-12d3-a456-426614174000';
      const result1 = generateNumericId(uuid);
      const result2 = generateNumericId(uuid);
      
      expect(result1).toBe(result2);
    });

    it('should generate different IDs for different inputs', () => {
      const uuid1 = '123e4567-e89b-12d3-a456-426614174000';
      const uuid2 = '123e4567-e89b-12d3-a456-426614174001';
      const result1 = generateNumericId(uuid1);
      const result2 = generateNumericId(uuid2);
      
      expect(result1).not.toBe(result2);
    });
  });

  describe('generateStudentId', () => {
    it('should generate a student ID from a user ID', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const result = generateStudentId(userId);
      
      expect(result).toHaveLength(10);
      expect(result).toMatch(/^\d{10}$/);
    });

    it('should be an alias for generateNumericId', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const result1 = generateStudentId(userId);
      const result2 = generateNumericId(userId);
      
      expect(result1).toBe(result2);
    });
  });
});