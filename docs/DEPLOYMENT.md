# 🚀 EduLite Vercel Deployment Guide

This guide provides step-by-step instructions for deploying EduLite to Vercel, including all necessary setup for database, authentication, and third-party services.

## 📋 Prerequisites

Before deploying, ensure you have:

1. **Vercel Account** - [vercel.com](https://vercel.com)
2. **Supabase Account** - [supabase.com](https://supabase.com)
3. **Google Cloud Account** - For Genkit AI features
4. **Resend Account** - For email functionality

## 🏗️ Step 1: Supabase Setup

### 1.1 Create Supabase Project
1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Click "New Project"
3. Enter project details:
   - Name: `edulite-production`
   - Database password: Secure password
   - Region: Closest to your users
4. Click "Create Project"

### 1.2 Configure Authentication
1. In Supabase Dashboard, go to "Authentication" → "Providers"
2. Enable "Email" provider
3. Configure email templates as needed

### 1.3 Set Up Database Schema
1. In Supabase Dashboard, go to "SQL Editor"
2. Run the migration files in order:
   - `src/lib/migrations/001_academic_years.sql`
   - `src/lib/migrations/002_academic_integration.sql`
3. Verify tables are created successfully

### 1.4 Configure Row Level Security (RLS)
The migration files include RLS policies, but verify they're enabled:
1. Go to "Table Editor"
2. For each table, ensure RLS is enabled
3. Verify policies are applied correctly

## 🔐 Step 2: Environment Variables

### 2.1 Supabase Variables
Get these from your Supabase project settings:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 2.2 Google AI Integration
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Create an API key
3. Add to environment variables:
```
GOOGLE_API_KEY=your_google_api_key
```

### 2.3 Email Service (Resend)
1. Sign up at [Resend](https://resend.com)
2. Get your API key
3. Add to environment variables:
```
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

### 2.4 Application Configuration
```
NEXT_PUBLIC_BASE_URL=https://your-app.vercel.app
ADMIN_EMAIL=admin@yourdomain.com
NODE_ENV=production
```

## ☁️ Step 3: Vercel Deployment

### 3.1 Connect Repository
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your EduLite Git repository
4. Configure project settings:
   - Framework: Next.js
   - Root Directory: `/`
   - Build Command: `npm run build`
   - Output Directory: `.next`

### 3.2 Configure Environment Variables
In Vercel project settings:
1. Go to "Settings" → "Environment Variables"
2. Add all variables from Step 2:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GOOGLE_API_KEY`
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `NEXT_PUBLIC_BASE_URL`
   - `ADMIN_EMAIL`
   - `NODE_ENV=production`

### 3.3 Configure Build Settings
1. In project settings, go to "General" → "Build & Development Settings"
2. Ensure:
   - Build Command: `npm run build`
   - Development Command: `npm run dev`
   - Install Command: `npm install`
   - Output Directory: `.next`

## 🛠️ Step 4: Post-Deployment Setup

### 4.1 Run Database Migrations
After deployment:
1. Go to your deployed application
2. Navigate to `/admin/migrations`
3. Run Phase 1 migration (Academic Years Foundation)
4. Run Phase 2 migration (Academic Integration)

### 4.2 Create Admin User
1. Register a new user with your admin email
2. In Supabase Dashboard:
   - Go to "Table Editor" → "profiles"
   - Find your user profile
   - Set role to "admin"

### 4.3 Configure Academic Years
1. Navigate to `/academic-years`
2. Set current academic year
3. Configure terms/semesters as needed

## 🔧 Step 5: Monitoring & Maintenance

### 5.1 Health Checks
- Monitor `/api/health` endpoint
- Set up uptime monitoring
- Configure error tracking

### 5.2 Performance Monitoring
- Enable Vercel Analytics
- Set up Web Vitals reporting
- Monitor Core Web Vitals scores

### 5.3 Security
- Regularly rotate API keys
- Monitor authentication logs
- Update dependencies regularly

## 🔄 Step 6: Updates & Redeployment

### 6.1 Code Updates
1. Push changes to your Git repository
2. Vercel will automatically deploy
3. Monitor deployment logs

### 6.2 Database Migrations
For future schema changes:
1. Create new migration SQL files
2. Apply to production database via Supabase SQL Editor
3. Update application code as needed

## 📊 Monitoring Endpoints

Your deployed application includes monitoring endpoints:
- `/_next/data/BUILD_ID/dashboard.json` - Dashboard data
- `/api/health` - Application health check
- `/api/analytics/performance` - Performance metrics
- `/api/alerts/performance` - Performance alerts

## 🚨 Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Verify Supabase URL and keys
   - Check RLS policies
   - Ensure user profiles exist

2. **Database Connection**
   - Verify database credentials
   - Check Supabase project status
   - Ensure DB is not paused

3. **Email Delivery**
   - Verify Resend API key
   - Check domain verification
   - Review email logs

4. **AI Features**
   - Verify Google API key
   - Check quota limits
   - Review Genkit configuration

### Support Resources
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel Documentation](https://vercel.com/docs)

## ✅ Production Checklist

Before going live, ensure:

- [ ] All environment variables configured
- [ ] Database migrations completed
- [ ] Admin user created and configured
- [ ] Academic years set up
- [ ] Email service verified
- [ ] SSL certificate active
- [ ] Custom domain configured
- [ ] Monitoring enabled
- [ ] Backup strategy in place
- [ ] Security audit completed

## 🎉 Deployment Success

Once deployed successfully, your EduLite application will be available at your configured domain with:

- Full authentication system
- Academic year management
- Student portal
- Admin dashboard
- AI-powered assistant
- Email notifications
- Performance monitoring
- Mobile-responsive design
- PWA capabilities

The application is now ready to serve your educational institution with enterprise-grade features and reliability.