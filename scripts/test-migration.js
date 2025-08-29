// Simple test script to run the academic years migration
const { runAcademicYearsMigration } = require('./src/actions/migrationActions.ts')

async function testMigration() {
  try {
    console.log('Testing academic years migration...')
    const result = await runAcademicYearsMigration()
    console.log('Migration result:', result)
  } catch (error) {
    console.error('Migration test failed:', error)
  }
}

testMigration()