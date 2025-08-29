#!/usr/bin/env node

/**
 * Script to create a test admin user for development
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createTestUser() {
  try {
    console.log('Creating test admin user...');
    
    // Create user with admin email
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@edulite.co',
      password: 'admin123',
      email_confirm: true,
      user_metadata: {
        full_name: 'Admin User'
      }
    });
    
    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('Admin user already exists');
        
        // Try to get the existing user
        const { data: users, error: listError } = await supabase.auth.admin.listUsers();
        if (listError) {
          console.error('Error listing users:', listError);
          return;
        }
        
        const adminUser = users.users.find(u => u.email === 'admin@edulite.co');
        if (adminUser) {
          console.log('Found existing admin user:', adminUser.id);
          
          // Ensure profile exists
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', adminUser.id)
            .single();
          
          if (profileError && profileError.code === 'PGRST116') {
            // Profile doesn't exist, create it
            const { error: insertError } = await supabase
              .from('profiles')
              .insert({
                id: adminUser.id,
                email: adminUser.email,
                full_name: 'Admin User',
                role: 'admin'
              });
            
            if (insertError) {
              console.error('Error creating profile:', insertError);
            } else {
              console.log('Created admin profile');
            }
          } else if (profile) {
            console.log('Admin profile already exists:', profile);
          }
        }
        return;
      }
      
      console.error('Error creating user:', authError);
      return;
    }
    
    console.log('Created user:', authData.user.id);
    
    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: authData.user.email,
        full_name: 'Admin User',
        role: 'admin'
      });
    
    if (profileError) {
      console.error('Error creating profile:', profileError);
    } else {
      console.log('Created admin profile');
    }
    
    console.log('\n✅ Test admin user created successfully!');
    console.log('Email: admin@edulite.co');
    console.log('Password: admin123');
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

createTestUser();