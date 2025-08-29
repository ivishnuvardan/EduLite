/**
 * Academic Years Migration Runner
 * 
 * This script helps set up the academic years feature by running the SQL migration.
 * Run this with: node run-migration.js
 */

const fs = require('fs');
const path = require('path');

console.log('🎓 Academic Years Migration Setup');
console.log('==================================');
console.log('');

// Read the SQL migration file
const migrationPath = path.join(__dirname, 'src/lib/migrations/001_academic_years.sql');

try {
  const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
  
  console.log('📄 SQL Migration File Found');
  console.log('');
  console.log('To set up the Academic Years feature:');
  console.log('');
  console.log('1. Open your Supabase Dashboard');
  console.log('2. Go to the SQL Editor');
  console.log('3. Copy and paste the following SQL:');
  console.log('');
  console.log('=' .repeat(80));
  console.log(migrationSQL);
  console.log('=' .repeat(80));
  console.log('');
  console.log('4. Click "Run" to execute the SQL');
  console.log('5. Go to EduLite Admin > Migrations and run the Academic Years Migration');
  console.log('6. Navigate to Academic Years to start using the feature');
  console.log('');
  console.log('✅ After running this SQL, the Academic Years feature will be ready to use!');
  
} catch (error) {
  console.error('❌ Error reading migration file:', error.message);
  console.log('');
  console.log('Please ensure the migration file exists at:');
  console.log(migrationPath);
}