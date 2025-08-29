# EduLite - Modern Student Management System

[![Next.js](https://img.shields.io/badge/Next.js-15.3.3-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.3.1-blue?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Latest-green?logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4.1-blue?logo=tailwindcss)](https://tailwindcss.com/)
[![Google Genkit](https://img.shields.io/badge/Genkit-1.8.0-red?logo=google)](https://genkit.google.dev/)

EduLite is a modern, AI-enhanced student management system designed for mid-size educational institutions. Built with Next.js and Supabase, it streamlines administrative tasks and provides comprehensive management capabilities for both staff and students.


## 🚀 Key Features

### 📊 **Admin Dashboard**
- **Real-time Analytics**: Live metrics for applications, enrollments, and revenue
- **Lead Management**: Track and nurture prospective student inquiries
- **Course Management**: Create, edit, and manage course offerings with detailed fee structures
- **Application Processing**: Streamlined workflow for reviewing and processing student applications
- **Financial Oversight**: Comprehensive fee management and payment tracking
- **User Management**: Role-based access control for staff and students

### 👨‍🎓 **Student Portal**
- **Personal Dashboard**: View enrolled courses, upcoming deadlines, and notifications
- **Application Tracking**: Real-time status updates on submitted applications
- **Fee Management**: View outstanding fees, payment history, and download invoices
- **Course Information**: Access detailed course materials and schedules
- **Profile Management**: Update personal information and preferences

### 📝 **Application System**
- **Online Applications**: Streamlined application process for prospective students
- **Document Upload**: Secure file handling for required documents
- **Status Tracking**: Automated email notifications for application updates
- **Lead Capture**: Integrated lead generation from application inquiries
- **Automated Workflows**: Smart routing based on course selection and eligibility

### 🤖 **AI Assistant**
- **Intelligent FAQ Support**: Powered by Google Genkit for natural language processing
- **Educational Assistance**: Context-aware help for students and staff
- **Automated Responses**: 24/7 support for common queries
- **Learning Capabilities**: Continuously improving responses based on interactions

### 💰 **Financial Management**
- **Fee Structure Management**: Flexible fee configurations per course
- **Automated Invoicing**: Generate and send invoices automatically
- **Payment Tracking**: Real-time payment status monitoring
- **Reminder System**: Automated email reminders for overdue payments
- **Financial Reporting**: Comprehensive revenue and payment analytics

### 🔐 **Security & Authentication**
- **Role-Based Access Control**: Admin, Accountant, and Student roles
- **Secure Authentication**: Supabase Auth with SSR support
- **Data Protection**: Row-level security policies
- **Audit Trails**: Comprehensive logging for all critical operations


## 🛠 Technology Stack

### **Core Framework**
- **Next.js 15.3.3** - React framework with App Router
- **React 18.3.1** - Modern React with concurrent features
- **TypeScript 5** - Type-safe development with strict mode

### **Database & Backend**
- **Supabase** - PostgreSQL database with real-time capabilities
- **Row Level Security (RLS)** - Database-level security policies
- **Server Actions** - Type-safe server-side operations
- **Real-time Subscriptions** - Live data updates

### **AI & Intelligence**
- **Google Genkit 1.8.0** - AI flows and intelligent assistance
- **Natural Language Processing** - Advanced query understanding
- **Context-Aware Responses** - Intelligent FAQ system

### **UI & Styling**
- **Radix UI primitives** - Accessible UI components
- **ShadCN/UI** - Modern component library built on Radix UI
- **Tailwind CSS 3.4.1** - Utility-first CSS framework
- **CSS Variables** - Dynamic theming support

### **Forms & Validation**
- **React Hook Form** - Performant form handling
- **Zod** - Runtime type validation
- **Type-safe Forms** - End-to-end type safety

### **Email & Communications**
- **React Email** - Modern email templates
- **Resend** - Reliable email delivery service
- **Automated Notifications** - Event-driven email system

### **Development Tools**
- **Jest** - Unit testing framework
- **React Testing Library** - Component testing utilities
- **ESLint** - Code quality and consistency
- **TypeScript Strict Mode** - Enhanced type checking
- **Next.js Bundle Analyzer** - Performance optimization


## 🚀 Getting Started

### Prerequisites

- **Node.js** (LTS version 18+ recommended)
- **npm** or **yarn** package manager
- **Supabase Account** for database and authentication
- **Google API Key** for AI features
- **Resend Account** for email services

### Environment Setup

Create a `.env.local` file in the project root with the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# AI Integration
GOOGLE_API_KEY=your_google_api_key

# Email Service
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com

# Application Configuration
NEXT_PUBLIC_BASE_URL=http://localhost:3000
ADMIN_EMAIL=admin@yourdomain.com
NODE_ENV=development
```

### Installation & Setup

1. **Clone and Install Dependencies**
   ```bash
   git clone <repository-url>
   cd edulite
   npm install
   ```

2. **Database Setup**
   ```bash
   # Apply database schema and RLS policies
   npm run db:setup
   
   # Generate TypeScript types from Supabase
   npm run db:types
   ```

3. **Create Test Users** (Development)
   ```bash
   # Create sample admin, accountant, and student accounts
   npm run db:setup
   ```

### Development Commands

#### **Application Development**
```bash
# Start Next.js development server
npm run dev              # Available at http://localhost:3000

# Start with Turbo mode for faster builds
npm run dev:turbo
```

#### **AI Development**
```bash
# Start Genkit development server
npm run genkit:dev       # Available at http://localhost:4000

# Start Genkit with auto-reload
npm run genkit:watch
```

#### **Database Operations**
```bash
# Generate Supabase TypeScript types
npm run db:types

# Reset database (development only)
npm run db:reset

# Setup test users and sample data
npm run db:setup
```

#### **Quality Assurance**
```bash
# Run ESLint for code quality
npm run lint
npm run lint:fix          # Auto-fix linting issues

# TypeScript type checking
npm run typecheck

# Run Jest tests
npm run test
npm run test:watch        # Watch mode for development
npm run test:coverage     # Generate coverage report
```

#### **Production Build**
```bash
# Create production build
npm run build

# Analyze bundle size
npm run build:analyze

# Start production server
npm run start

# Deploy to Vercel
npm run deploy:vercel
```

## 📁 Project Architecture

### **Directory Structure**
```
src/
├── app/                    # Next.js App Router
│   ├── (app)/             # Protected routes (authenticated)
│   │   ├── dashboard/     # Admin dashboard
│   │   ├── students/      # Student management
│   │   ├── courses/       # Course management
│   │   ├── applications/  # Application processing
│   │   ├── fee-management/# Financial operations
│   │   ├── ai-assistant/  # AI chat interface
│   │   └── settings/      # System configuration
│   ├── api/               # API routes (minimal, prefer Server Actions)
│   ├── login/             # Authentication pages
│   ├── apply/             # Public application form
│   └── capture-lead/      # Lead capture form
├── components/            # React components
│   ├── ui/               # ShadCN/UI base components
│   ├── [feature]/        # Feature-specific components
│   └── layout/           # Layout components
├── ai/                   # Genkit AI integration
│   ├── flows/            # AI flow definitions
│   └── tools/            # AI tool implementations
├── lib/                  # Utility functions & configurations
├── hooks/                # Custom React hooks
├── contexts/             # React context providers
├── types/                # TypeScript type definitions
└── middleware.ts         # Security & routing middleware
```

### **Key Design Patterns**

- **Feature-based Organization**: Components grouped by business domain
- **Server Actions**: Type-safe server operations instead of API routes
- **Row Level Security**: Database-level access control
- **Real-time Updates**: Supabase subscriptions for live data
- **Type Safety**: End-to-end TypeScript with strict mode
- **Component Composition**: Reusable UI components with ShadCN/UI

### **Architectural Patterns**

- **Feature-based grouping**: Components organized by business domain
- **UI components**: Reusable base components in `components/ui/`
- **Page components**: Feature-specific components in `components/[feature]/`
- **Layout components**: Navigation, headers, sidebars in `components/layout/`

### **Routing Strategy**
- **App Router**: Using Next.js App Router exclusively
- **Route groups**: `(app)` for authenticated routes
- **Server Actions**: Preferred over API routes for data mutations
- **Middleware**: Security and authentication checks at route level

### **State Management**
- **React Context**: For global state (auth, theme)
- **Server State**: Supabase real-time subscriptions
- **Form State**: React Hook Form for complex forms
- **Local State**: React useState/useReducer for component state

### **File Naming Conventions**
- **Components**: PascalCase (e.g., `StudentDialog.tsx`)
- **Pages**: lowercase with hyphens (e.g., `fee-management/`)
- **Utilities**: camelCase (e.g., `supabase-client.ts`)
- **Types**: PascalCase interfaces/types (e.g., `Student`, `Course`)

### **Import Aliases**
- `@/` maps to `src/` directory
- `@/components` for component imports
- `@/lib` for utility functions
- `@/hooks` for custom hooks
- `@/types` for type definitions

## 🔧 Configuration & Deployment

### **Environment Variables**

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | ✅ |
| `GOOGLE_API_KEY` | Google AI API key for Genkit | ✅ |
| `RESEND_API_KEY` | Resend email service API key | ✅ |
| `RESEND_FROM_EMAIL` | From email address | ✅ |
| `NEXT_PUBLIC_BASE_URL` | Application base URL | ✅ |
| `ADMIN_EMAIL` | Default admin email | ✅ |

### **Security Features**

- **Row Level Security (RLS)** policies on all tables
- **Role-based access control** (Admin, Accountant, Student roles)
- **Comprehensive security middleware** with CSP, HSTS, XSS protection
- **Rate limiting** for API routes
- **Input validation** with Zod schemas
- **Secure headers and CORS configuration**


## 🚀 Deployment

### **Vercel Deployment** (Recommended)

1. **Connect Repository**
   ```bash
   # Deploy to Vercel
   npm run deploy:vercel
   ```

2. **Environment Variables**
   - Add all required environment variables in Vercel dashboard
   - Ensure `NEXT_PUBLIC_BASE_URL` matches your domain

3. **Database Migration**
   - Apply schema and RLS policies to production Supabase instance
   - Update environment variables to point to production database

### **Manual Deployment**

1. **Build Application**
   ```bash
   npm run build
   ```

2. **Start Production Server**
   ```bash
   npm run start
   ```

## 👥 User Management

### **Default User Roles**

| Role | Permissions | Access Level |
|------|-------------|--------------|
| **Admin** | Full system access | All features and settings |
| **Accountant** | Financial operations | Fee management, reporting |
| **Student** | Personal portal | Own applications, courses, fees |

### **Creating Admin Users**

1. **Via Development Scripts**
   ```bash
   npm run db:setup
   ```

2. **Manual Creation**
   - Register user through application
   - Update role in Supabase `profiles` table
   - Set `role` field to `'admin'` or `'accountant'`

## 🧪 Testing

### **Test Coverage**
- **Unit Tests**: Component and utility function testing with Jest
- **Integration Tests**: Server Actions and database operations
- **E2E Tests**: Critical user workflows

### **Running Tests**
```bash
# Run all tests
npm run test

# Watch mode for development
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## 📊 Monitoring & Analytics

### **Built-in Analytics**
- **Application Metrics**: Real-time application statistics
- **Financial Reporting**: Revenue and payment tracking
- **User Activity**: Login patterns and feature usage
- **System Health**: Performance and error monitoring

### **Logging**
- **Error Tracking**: Comprehensive error logging
- **Audit Trails**: User action logging for compliance
- **Performance Monitoring**: Response time tracking

## 🤝 Contributing

### **Development Workflow**
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

### **Code Standards**
- **TypeScript**: Strict mode enabled
- **ESLint**: Enforced code quality rules
- **Prettier**: Consistent code formatting
- **Conventional Commits**: Standardized commit messages

### **Code Organization Principles**
- **Colocation**: Keep related files close together
- **Feature folders**: Group by business domain, not technical layer
- **Barrel exports**: Use index files for clean imports
- **Separation of concerns**: Business logic in lib/, UI in components/
- **Type safety**: Strict TypeScript configuration with proper typing

## 📚 Documentation

- **API Documentation**: Auto-generated from TypeScript types
- **Component Storybook**: Interactive component documentation
- **Database Schema**: Detailed table relationships
- **Deployment Guide**: Step-by-step deployment instructions

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- **Issues**: GitHub Issues for bug reports and feature requests
- **Discussions**: GitHub Discussions for general questions
- **Documentation**: Comprehensive guides in `/docs` folder

---

**EduLite** - Empowering Education