/**
 * Single source of truth for every URL path in the app.
 * Always use these constants — never hard-code a string in a `<Link to=...>` or
 * `navigate(...)` call. That way a path rename is a single change.
 */
export const ROUTES = {
  // Public
  landing: '/',
  forbidden: '/forbidden',
  notFound: '*',

  // Auth (guest-only)
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',

  // Onboarding (authenticated, but pre-profile)
  onboarding: '/onboarding',

  // Authenticated app
  app: '/app',
  dashboard: '/app/dashboard',
  profile: '/app/profile',
  settings: '/app/settings',

  // Sprint 3 — Activities + Health
  activities: '/app/activities',
  activityRecord: '/app/activities/record',
  activityDetail: (id: string) => `/app/activities/${id}`,
  health: '/app/health',

  // Sprint 4 — Workouts + Nutrition + Goals + Achievements + Notifications
  workouts: '/app/workouts',
  workoutSession: (id: string) => `/app/workouts/sessions/${id}`,
  nutrition: '/app/nutrition',
  goals: '/app/goals',
  achievements: '/app/achievements',
  notifications: '/app/notifications',

  // Sprint 5 — Social + Trainer + Admin
  feed: '/app/social/feed',
  postDetail: (id: string) => `/app/social/feed/${id}`,
  friends: '/app/social/friends',
  challenges: '/app/social/challenges',
  challengeDetail: (id: string) => `/app/social/challenges/${id}`,

  trainerDashboard: '/app/trainer',
  trainerClients: '/app/trainer/clients',
  trainerClientDetail: (id: string) => `/app/trainer/clients/${id}`,

  adminDashboard: '/app/admin',
  adminUsers: '/app/admin/users',
  adminAuditLogs: '/app/admin/audit-logs',
  adminSystem: '/app/admin/system',
} as const;

export type RouteKey = keyof typeof ROUTES;
