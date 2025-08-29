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

async function createTestUsers() {
  console.log('Creating test users...')
  
  for (const userData of testUsers) {
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true
      })

      if (authError) {
        console.error(`Error creating auth user ${userData.email}:`, authError.message)
        continue
      }

      console.log(`✓ Created auth user: ${userData.email}`)

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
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

  console.log('\nTest users setup complete!')
  console.log('\nYou can now log in with:')
  testUsers.forEach(user => {
    console.log(`- ${user.email} / ${user.password} (${user.role})`)
  })
}

createTestUsers().catch(console.error)