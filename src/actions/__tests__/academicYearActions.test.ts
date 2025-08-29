import { getAcademicYears } from '../academicYearActions';
import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuthSecure } from '@/lib/server-auth';
import { handleServerActionError } from '@/lib/errors';

// Mock the dependencies
jest.mock('@/lib/supabase', () => ({
  createServiceSupabaseClient: jest.fn(),
}));

jest.mock('@/lib/server-auth', () => ({
  requireAuthSecure: jest.fn(),
}));

jest.mock('@/lib/errors', () => ({
  handleServerActionError: jest.fn(),
}));

describe('academicYearActions', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('getAcademicYears', () => {
    it('should fetch academic years successfully', async () => {
      // Mock the authentication
      (requireAuthSecure as jest.Mock).mockResolvedValueOnce(undefined)
      
      // Mock the Supabase client and query
      const mockData = [
        {
          id: '1',
          name: '2022-2023',
          start_date: '2022-06-01',
          end_date: '2023-05-31',
          is_current: false,
          is_active: true,
          created_at: '2022-01-01T00:00:00Z',
          updated_at: '2022-01-01T00:00:00Z',
        },
      ];
      
      const mockSelect = jest.fn().mockResolvedValue({
        data: mockData,
        error: null,
      });
      
      const mockOrder = jest.fn().mockReturnValue({
        select: mockSelect,
      });
      
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: mockOrder,
        }),
      });
      
      (createServiceSupabaseClient as jest.Mock).mockReturnValue({
        from: mockFrom,
      });
      
      // Call the function
      const result = await getAcademicYears();
      
      // Verify the authentication was called
      expect(requireAuthSecure).toHaveBeenCalledWith(['admin', 'accountant']);
      
      // Verify the Supabase client was created
      expect(createServiceSupabaseClient).toHaveBeenCalled();
      
      // Verify the query was executed
      expect(mockFrom).toHaveBeenCalledWith('academic_years');
      expect(mockSelect).toHaveBeenCalled();
      expect(mockOrder).toHaveBeenCalledWith('start_date', { ascending: false });
      
      // Verify the result
      expect(result).toEqual([
        {
          id: '1',
          name: '2022-2023',
          startDate: '2022-06-01',
          endDate: '2023-05-31',
          isCurrent: false,
          isActive: true,
          createdAt: '2022-01-01T00:00:00Z',
          updatedAt: '2022-01-01T00:00:00Z',
        },
      ]);
    });

    it('should handle Supabase errors', async () => {
      // Mock the authentication
      (requireAuthSecure as jest.Mock).mockResolvedValueOnce(undefined)
      
      // Mock the Supabase client and query with an error
      const mockError = new Error('Database error')
      
      const mockSelect = jest.fn().mockResolvedValue({
        data: null,
        error: mockError,
      })
      
      const mockOrder = jest.fn().mockReturnValue({
        select: mockSelect,
      });
      
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: mockOrder,
        }),
      });
      
      (createServiceSupabaseClient as jest.Mock).mockReturnValue({
        from: mockFrom,
      });
      
      // Mock the error handler to throw the error
      (handleServerActionError as unknown as jest.Mock).mockImplementationOnce((error: unknown, context: string) => {
        throw error;
      });
      
      // Call the function and expect it to throw
      await expect(getAcademicYears()).rejects.toThrow('Database error');
      
      // Verify the error handler was called
      expect(handleServerActionError).toHaveBeenCalledWith(mockError, 'getAcademicYears');
    });

    it('should return empty array when tables do not exist', async () => {
      // Mock the authentication
      (requireAuthSecure as jest.Mock).mockResolvedValueOnce(undefined)
      
      // Mock the Supabase client and query with a table not found error
      const mockError = {
        code: 'PGRST200',
        message: 'Could not find a relationship',
      }
      
      const mockSelect = jest.fn().mockResolvedValue({
        data: null,
        error: mockError,
      })
      
      const mockOrder = jest.fn().mockReturnValue({
        select: mockSelect,
      })
      
      const mockFrom = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          order: mockOrder,
        }),
      });
      
      (createServiceSupabaseClient as jest.Mock).mockReturnValue({
        from: mockFrom,
      });
      
      // Mock console.log to verify it's called
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      
      // Call the function
      const result = await getAcademicYears();
      
      // Verify the result is an empty array
      expect(result).toEqual([]);
      
      // Verify the console.log was called
      expect(consoleLogSpy).toHaveBeenCalledWith('Academic years tables not found. Please run the setup first.');
      
      // Restore console.log
      consoleLogSpy.mockRestore()
    });
  });
});