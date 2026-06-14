import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Calendar,
  Dumbbell,
  Footprints,
  HeartPulse,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  User,
  UserCog,
  Users,
  Utensils,
} from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import type { UserRole } from '@/types/auth.types';

export interface NavItem {
  label: string;
  to: string;
  Icon: LucideIcon;
  roles?: UserRole[]; // undefined = all roles
  badge?: 'soon';
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const SIDEBAR_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: ROUTES.dashboard, Icon: LayoutDashboard }],
  },
  {
    label: 'Activity',
    items: [
      { label: 'Activities', to: ROUTES.activities, Icon: Footprints, badge: 'soon' },
      { label: 'Workouts', to: ROUTES.workouts, Icon: Dumbbell, badge: 'soon' },
      { label: 'Nutrition', to: ROUTES.nutrition, Icon: Utensils, badge: 'soon' },
    ],
  },
  {
    label: 'Progress',
    items: [
      { label: 'Goals', to: ROUTES.goals, Icon: Sparkles, badge: 'soon' },
      { label: 'Achievements', to: ROUTES.achievements, Icon: Award, badge: 'soon' },
      { label: 'Health', to: ROUTES.health, Icon: HeartPulse, badge: 'soon' },
    ],
  },
  {
    label: 'Social',
    items: [
      { label: 'Feed', to: ROUTES.feed, Icon: Activity, badge: 'soon' },
      { label: 'Friends', to: ROUTES.friends, Icon: Users, badge: 'soon' },
      { label: 'Challenges', to: ROUTES.challenges, Icon: Trophy, badge: 'soon' },
    ],
  },
  {
    label: 'Coach',
    items: [
      {
        label: 'Trainer dashboard',
        to: ROUTES.trainerDashboard,
        Icon: BarChart3,
        roles: ['TRAINER', 'PROVIDER', 'ADMIN'],
        badge: 'soon',
      },
      {
        label: 'Clients',
        to: ROUTES.trainerClients,
        Icon: UserCog,
        roles: ['TRAINER', 'PROVIDER', 'ADMIN'],
        badge: 'soon',
      },
    ],
  },
  {
    label: 'Admin',
    items: [
      {
        label: 'Admin dashboard',
        to: ROUTES.adminDashboard,
        Icon: Shield,
        roles: ['ADMIN'],
        badge: 'soon',
      },
      {
        label: 'Users',
        to: ROUTES.adminUsers,
        Icon: Users,
        roles: ['ADMIN'],
        badge: 'soon',
      },
      {
        label: 'Audit logs',
        to: ROUTES.adminAuditLogs,
        Icon: Calendar,
        roles: ['ADMIN'],
        badge: 'soon',
      },
    ],
  },
  {
    label: 'You',
    items: [
      { label: 'Notifications', to: ROUTES.notifications, Icon: Bell, badge: 'soon' },
      { label: 'Profile', to: ROUTES.profile, Icon: User },
      { label: 'Settings', to: ROUTES.settings, Icon: Settings },
    ],
  },
];

export function visibleSections(role: UserRole | undefined): NavSection[] {
  return SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.roles || (role && item.roles.includes(role))),
  })).filter((section) => section.items.length > 0);
}
