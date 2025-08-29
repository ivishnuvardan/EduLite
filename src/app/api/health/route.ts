import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Check environment variables
    const envCheck = {
      NODE_ENV: process.env.NODE_ENV,
      K_SERVICE: !!process.env.K_SERVICE,
      GOOGLE_CLOUD_PROJECT: !!process.env.GOOGLE_CLOUD_PROJECT,
      SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    };

    // Try to connect to Supabase
    let supabaseStatus = 'NOT_TESTED';
    try {
      const { supabaseAdmin } = await import('@/lib/supabase-admin');
      await supabaseAdmin.from('health-check').select('*').limit(1);
      supabaseStatus = 'SUCCESS';
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      supabaseStatus = `ERROR: ${errorMessage}`;
    }

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: envCheck,
      supabase: supabaseStatus,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({
      status: 'error',
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
}