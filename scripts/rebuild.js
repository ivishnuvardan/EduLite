/**
 * Rebuild script to clean cache and rebuild the project
 */
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🧹 Cleaning build cache...');

// Clean .next directory
try {
  execSync('npm run clean', { stdio: 'inherit' });
  console.log('✅ Cleaned build cache');
} catch (error) {
  console.error('❌ Failed to clean build cache:', error);
}

// Clean TypeScript cache
try {
  if (fs.existsSync('tsconfig.tsbuildinfo')) {
    fs.unlinkSync('tsconfig.tsbuildinfo');
    console.log('✅ Cleaned TypeScript cache');
  }
} catch (error) {
  console.error('❌ Failed to clean TypeScript cache:', error);
}

// Rebuild the project
console.log('🔨 Rebuilding project...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Project rebuilt successfully');
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}