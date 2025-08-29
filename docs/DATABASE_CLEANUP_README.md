# Database Cleanup and Restructure Guide

## Overview

This guide explains how to clean up old/misleading data from your Supabase database and set up proper course-specialization relationships that match your current EduLite application structure.

## Problem Statement

The current database contains old/inconsistent data from previous versions of the application, including:
- Inconsistent course-specialization relationships
- Mixed data between legacy array approach and new separate table approach
- Outdated course information that doesn't match current application logic

## Solution

We've created a comprehensive cleanup script that:
1. **Removes all old/inconsistent data**
2. **Creates fresh courses** with proper structure
3. **Sets up specializations** in the separate table
4. **Creates academic years and terms**
5. **Ensures data integrity** across all relationships

## Files Created

### 1. Migration Script
- **File**: `supabase/migrations/cleanup_and_restructure_data.sql`
- **Purpose**: SQL migration that can be run directly in Supabase dashboard
- **Use Case**: When you have direct database access

### 2. Node.js Cleanup Script
- **File**: `scripts/cleanup-database.js`
- **Purpose**: Programmatic cleanup using Supabase client
- **Use Case**: When you want to run cleanup via npm scripts

### 3. Package.json Script
- **Added**: `"db:cleanup": "node scripts/cleanup-database.js"`
- **Purpose**: Easy npm command to run the cleanup

## How to Run the Cleanup

### Method 1: Using npm script (Recommended)

```bash
# Make sure you have your environment variables set
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Run the cleanup
npm run db:cleanup
```

### Method 2: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy the contents of `supabase/migrations/cleanup_and_restructure_data.sql`
4. Paste and run the SQL commands

### Method 3: Direct Node.js execution

```bash
node scripts/cleanup-database.js
```

## What the Cleanup Does

### Step 1: Data Cleanup
- ✅ Deletes all existing specializations
- ✅ Deletes all existing courses
- ✅ Preserves other data (users, applications, etc.)

### Step 2: Fresh Course Creation
Creates 6 courses with proper structure:

| Course | Code | Duration | Specializations |
|--------|------|----------|----------------|
| Bachelor of Computer Applications | BCA | 36 months | Software Development, Web Development, Data Science |
| Master of Computer Applications | MCA | 24 months | Advanced Software Engineering, AI & ML, Cybersecurity |
| Bachelor of Business Administration | BBA | 36 months | Finance, Marketing, Human Resources |
| Master of Business Administration | MBA | 24 months | Strategic Management, International Business, Entrepreneurship |
| Bachelor of Commerce | BCOM | 36 months | Accounting, Finance, Business Analytics |
| Master of Commerce | MCOM | 24 months | Financial Management, Taxation, Auditing |

### Step 3: Specialization Setup
Creates detailed specializations for each course with:
- ✅ Proper course relationships
- ✅ Descriptive information
- ✅ Requirements and career prospects
- ✅ Unique codes for each specialization

### Step 4: Academic Structure
- ✅ Creates academic years (2024-2025, 2025-2026)
- ✅ Sets up academic terms (Semester 1, Semester 2)
- ✅ Marks current year and term appropriately

## Expected Results

After running the cleanup, your database will have:

### Courses Table
```sql
SELECT name, code, specializations FROM courses;
```
Expected: 6 courses with proper specialization arrays

### Specializations Table
```sql
SELECT c.name as course, s.name as specialization, s.code
FROM specializations s
JOIN courses c ON s.course_id = c.id
ORDER BY c.name, s.name;
```
Expected: 18 specializations properly linked to courses

### Data Integrity
- ✅ All courses have matching specializations in both approaches
- ✅ Foreign key relationships are maintained
- ✅ No orphaned records
- ✅ Consistent data structure

## Verification Queries

After cleanup, you can verify the results:

```sql
-- Check courses with specialization counts
SELECT
  c.name,
  c.code,
  c.specializations,
  COUNT(s.id) as specialization_count
FROM courses c
LEFT JOIN specializations s ON c.id = s.course_id
GROUP BY c.id, c.name, c.code, c.specializations
ORDER BY c.name;

-- Check all specializations with course info
SELECT
  s.name as specialization_name,
  s.code as specialization_code,
  c.name as course_name,
  s.description,
  s.requirements,
  s.career_prospects
FROM specializations s
JOIN courses c ON s.course_id = c.id
ORDER BY c.name, s.name;
```

## Application Testing

After cleanup, test these features:

### ✅ Course Management
- Create new courses
- Edit existing courses
- Delete courses (should handle dependencies)

### ✅ Application Forms
- Course selection dropdown
- Specialization selection (when re-enabled)
- Form validation

### ✅ Admin Panels
- Course listing with specializations
- Student management
- Reports and analytics

## Rollback (If Needed)

If you need to rollback:

```bash
# Reset the entire database (⚠️ DESTRUCTIVE)
npm run db:reset

# Or manually restore from backup if available
```

## Troubleshooting

### Common Issues

1. **Permission Denied**
   - Ensure `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
   - Check Supabase project permissions

2. **Script Fails**
   - Verify Node.js version (18+ recommended)
   - Check network connectivity to Supabase

3. **Data Not Appearing**
   - Clear application cache
   - Restart development server
   - Check browser network tab for API errors

### Getting Help

If you encounter issues:
1. Check the console output for detailed error messages
2. Verify your Supabase credentials
3. Ensure the database schema matches expectations
4. Check the Supabase dashboard for any constraint violations

## Next Steps

After successful cleanup:

1. **Test the Application**: Run through all features to ensure everything works
2. **Update Documentation**: Reflect the new data structure
3. **Create Backups**: Regular database backups going forward
4. **Monitor Performance**: Check query performance with new data structure

## Summary

This cleanup process transforms your database from an inconsistent state with old data to a clean, well-structured system that properly supports your EduLite application's course-specialization relationships.

The new structure provides:
- **Consistency**: Data matches between courses and specializations
- **Maintainability**: Clear separation of concerns
- **Scalability**: Proper relational structure for future growth
- **Reliability**: Foreign key constraints and data integrity

Run the cleanup and enjoy your properly structured EduLite database! 🎉