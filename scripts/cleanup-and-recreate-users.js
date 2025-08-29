const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Load environment variables from .env.local
const envPath = path.join(__dirname, '..', '.env.local')
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8')
  const envLines = envContent.split('\n')
  
  envLines.forEach(line => {
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=')
      if (key && valueParts.length > 0) {
        process.env[key] = valueParts.join('=')
      }
    }
  })
}

// Initialize Supabase client with service role key for admin operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:')
  console.error('- NEXT_PUBLIC_SUPABASE_URL')
  console.error('- SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

const testUsers = [
  {
    email: 'admin@edulite.co',
    password: 'admin123',
    full_name: 'Admin User',
    role: 'admin'
  },
  {
    email: 'accountant@edulite.co',
    password: 'accountant123',
    full_name: 'Accountant User',
    role: 'accountant'
  },
  {
    email: 'student@edulite.co',
    password: 'student123',
    full_name: 'Student User',
    role: 'student'
  }
]

async function cleanupAndRecreateUsers() {
  console.log('🧹 Starting cleanup and recreation of users...')
  
  try {
    // Step 1: Get all existing users
    console.log('\n1. Fetching existing users...')
    const { data: existingUsers, error: fetchError } = await supabase.auth.admin.listUsers()
    
    if (fetchError) {
      console.error('Error fetching users:', fetchError.message)
      return
    }
    
    console.log(`Found ${existingUsers.users.length} existing users`)
    
    // Step 2: Delete all existing users
    console.log('\n2. Deleting existing users...')
    for (const user of existingUsers.users) {
      try {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
        if (deleteError) {
          console.error(`Error deleting user ${user.email}:`, deleteError.message)
        } else {
          console.log(`✓ Deleted user: ${user.email}`)
        }
      } catch (error) {
        console.error(`Unexpected error deleting user ${user.email}:`, error.message)
      }
    }
    
    // Step 3: Clear profiles table
    console.log('\n3. Clearing profiles table...')
    const { error: clearProfilesError } = await supabase
      .from('profiles')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all records
    
    if (clearProfilesError) {
      console.error('Error clearing profiles:', clearProfilesError.message)
    } else {
      console.log('✓ Cleared profiles table')
    }
    
    // Step 4: Clear notifications table
    console.log('\n4. Clearing notifications table...')
    const { error: clearNotificationsError } = await supabase
      .from('notifications')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all records
    
    if (clearNotificationsError) {
      console.error('Error clearing notifications:', clearNotificationsError.message)
    } else {
      console.log('✓ Cleared notifications table')
    }
    
    // Wait a moment for cleanup to complete
    console.log('\n⏳ Waiting for cleanup to complete...')
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Step 5: Create new users
    console.log('\n5. Creating fresh users...')
    for (const userData of testUsers) {
      try {
        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true,
          user_metadata: {
            full_name: userData.full_name,
            role: userData.role
          }
        })

        if (authError) {
          console.error(`Error creating auth user ${userData.email}:`, authError.message)
          continue
        }

        console.log(`✓ Created auth user: ${userData.email}`)

        // Create profile
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            email: userData.email,
            full_name: userData.full_name,
            role: userData.role
          })

        if (profileError) {
          console.error(`Error creating profile for ${userData.email}:`, profileError.message)
          continue
        }

        console.log(`✓ Created profile: ${userData.email} (${userData.role})`)

        // Create a welcome notification
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert({
            user_id: authData.user.id,
            title: 'Welcome to EduLite',
            message: `Welcome to EduLite! You have been assigned the ${userData.role} role.`,
            type: 'info'
          })

        if (notificationError) {
          console.error(`Error creating notification for ${userData.email}:`, notificationError.message)
        } else {
          console.log(`✓ Created welcome notification for: ${userData.email}`)
        }

      } catch (error) {
        console.error(`Unexpected error for ${userData.email}:`, error.message)
      }
    }

    console.log('\n🎉 Cleanup and recreation complete!')
    console.log('\nYou can now log in with:')
    testUsers.forEach(user => {
      console.log(`- ${user.email} / ${user.password} (${user.role})`)
    })
    
    // Step 6: Test the new setup
    console.log('\n6. Testing new setup...')
    const { data: newUsers, error: testError } = await supabase.auth.admin.listUsers()
    
    if (testError) {
      console.error('Error testing new setup:', testError.message)
      return
    }
    
    console.log(`✓ ${newUsers.users.length} users created successfully`)
    
    // Test profile access
    for (const user of newUsers.users) {
      const { data: profile, error: profileTestError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      
      if (profileTestError) {
        console.error(`❌ Profile test failed for ${user.email}:`, profileTestError.message)
      } else {
        console.log(`✓ Profile accessible for ${user.email} (${profile.role})`)
      }
    }

  } catch (error) {
    console.error('Unexpected error during cleanup:', error.message)
  }
}

cleanupAndRecreateUsers().catch(console.error)