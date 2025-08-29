
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, Users, Bot, FileText, Settings, DollarSign, AreaChart, UserCheck, GraduationCap, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Array<'admin' | 'student' | 'accountant' | 'staff'>;
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin'] },
  { href: '/leads', label: 'Leads', icon: UserCheck, roles: ['admin', 'staff'] },
  { href: '/applications', label: 'Applications', icon: FileText, roles: ['admin', 'accountant', 'staff'] },
  { href: '/students', label: 'Students', icon: Users, roles: ['admin', 'accountant']},
  { href: '/academic-years', label: 'Academic Years', icon: GraduationCap, roles: ['admin'] },

  { href: '/fee-management', label: 'Fee Management', icon: DollarSign, roles: ['admin', 'accountant'] },
  { href: '/financial-reports', label: 'Financial Reports', icon: AreaChart, roles: ['admin', 'accountant'] },
  { href: '/courses', label: 'Manage Courses', icon: BookOpen, roles: ['admin'] },
  { href: '/my-courses', label: 'My Courses', icon: BookOpen, roles: ['student'] },
  { href: '/my-fees', label: 'My Fees', icon: DollarSign, roles: ['student'] },
  { href: '/ai-assistant', label: 'AI Assistant', icon: Bot, roles: ['student'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'student', 'accountant', 'staff'] },
];

export function NavLinks() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (!user) return null;

  const filteredNavItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <SidebarMenu className="space-y-1">
      {filteredNavItems.map((item) => {
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        return (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href}>
              <SidebarMenuButton
                isActive={isActive}
                className={cn(
                  'w-full justify-start h-11 px-3 rounded-lg transition-all duration-200 group',
                  isActive
                    ? 'bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-md shadow-primary/20'
                    : 'hover:bg-sidebar-accent/50 text-sidebar-foreground hover:text-sidebar-accent-foreground',
                )}
                tooltip={item.label}
              >
                <item.icon className={cn(
                  "h-5 w-5 transition-colors duration-200",
                  isActive
                    ? "text-primary-foreground"
                    : "text-sidebar-foreground/70 group-hover:text-sidebar-accent-foreground"
                )} />
                <span className={cn(
                  "truncate font-medium transition-colors duration-200",
                  isActive
                    ? "text-primary-foreground"
                    : "text-sidebar-foreground group-hover:text-sidebar-accent-foreground"
                )}>
                  {item.label}
                </span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 bg-primary-foreground rounded-full" />
                )}
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
