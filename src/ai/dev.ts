import { config } from 'dotenv';
import path from 'path';

// Load environment variables from .env.local first, then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

// Verify environment variables are loaded
console.log('🔧 Environment check for Genkit:');
console.log('  NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('  GOOGLE_API_KEY:', process.env.GOOGLE_API_KEY ? '✅ Set' : '❌ Missing');

// Import AI flows and tools after environment is loaded
import '@/ai/flows/answer-faq.ts';
import '@/ai/tools/course-info.ts';
import '@/ai/tools/fee-info.ts';
import '@/ai/tools/practice-questions.ts';
import '@/ai/tools/student-progress.ts';
