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

async function createMissingProfiles() {
  console.log('Fetching existing auth users...')
  
  // Get all auth users
  const { data: users, error: usersError } = await supabase.auth.admin.listUsers()
  
  if (usersError) {
    console.error('Error fetching users:', usersError.message)
    return
  }

  console.log(`Found ${users.users.length} auth users`)

  // Define role mapping based on email
  const roleMapping = {
    'admin@edulite.co': { role: 'admin', full_name: 'Admin User' },
    'accountant@edulite.co': { role: 'accountant', full_name: 'Accountant User' },
    'student@edulite.co': { role: 'student', full_name: 'Student User' }
  }

  for (const user of users.users) {
    const userInfo = roleMapping[user.email]
    if (!userInfo) {
      console.log(`Skipping user ${user.email} - no role mapping defined`)
      continue
    }

    try {
      // Check if profile already exists
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (existingProfile) {
        console.log(`✓ Profile already exists for: ${user.email}`)
        continue
      }

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email,
          full_name: userInfo.full_name,
          role: userInfo.role
        })

      if (profileError) {
        console.error(`Error creating profile for ${user.email}:`, profileError.message)
        continue
      }

      console.log(`✓ Created profile: ${user.email} (${userInfo.role})`)

      // Create a welcome notification
      const { error: notificationError } = await supabase
        .from('notifications')
        .insert({
          user_id: user.id,
          title: 'Welcome to EduLite',
          message: `Welcome to EduLite! You have been assigned the ${userInfo.role} role.`,
          type: 'info'
        })

      if (notificationError) {
        console.error(`Error creating notification for ${user.email}:`, notificationError.message)
      } else {
        console.log(`✓ Created welcome notification for: ${user.email}`)
      }

    } catch (error) {
      console.error(`Unexpected error for ${user.email}:`, error.message)
    }
  }

  console.log('\nProfile creation complete!')
}

createMissingProfiles().catch(console.error)