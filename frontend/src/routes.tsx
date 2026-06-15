import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from '@/components/layouts/PublicLayout';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { AppLayout } from '@/components/layouts/AppLayout';
import { ProtectedRoute } from '@/components/guards/ProtectedRoute';
import { GuestRoute } from '@/components/guards/GuestRoute';
import { OnboardingGate } from '@/components/guards/OnboardingGate';
import { FullPageLoader } from '@/components/common/Loader';
import { ROUTES } from '@/lib/routes';

// Public
const LandingPage = lazy(() => import('@/pages/public/LandingPage'));

// Auth
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));

// Onboarding
const OnboardingFlow = lazy(() => import('@/pages/onboarding/OnboardingFlow'));

// App (authenticated)
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'));
const ProfilePage = lazy(() => import('@/pages/app/ProfilePage'));
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'));

// Sprint 3 — Activities + Health
const ActivitiesPage = lazy(() => import('@/pages/app/ActivitiesPage'));
const ActivityDetailPage = lazy(() => import('@/pages/app/ActivityDetailPage'));
const RecordActivityPage = lazy(() => import('@/pages/app/RecordActivityPage'));
const HealthPage = lazy(() => import('@/pages/app/HealthPage'));

// System
const NotFoundPage = lazy(() => import('@/pages/system/NotFoundPage'));
const ForbiddenPage = lazy(() => import('@/pages/system/ForbiddenPage'));

function lazyWrap(node: React.ReactNode) {
  return <Suspense fallback={<FullPageLoader />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  // Public marketing surface
  {
    element: <PublicLayout />,
    children: [{ path: ROUTES.landing, element: lazyWrap(<LandingPage />) }],
  },

  // Auth (guest-only)
  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.login, element: lazyWrap(<LoginPage />) },
          { path: ROUTES.register, element: lazyWrap(<RegisterPage />) },
          { path: ROUTES.forgotPassword, element: lazyWrap(<ForgotPasswordPage />) },
        ],
      },
    ],
  },

  // Authenticated app
  {
    element: <ProtectedRoute />,
    children: [
      {
        // OnboardingGate decides: force /onboarding if profile is incomplete,
        // or bounce away from /onboarding if it's complete.
        element: <OnboardingGate />,
        children: [
          { path: ROUTES.onboarding, element: lazyWrap(<OnboardingFlow />) },
          {
            element: <AppLayout />,
            children: [
              { path: ROUTES.app, element: <Navigate to={ROUTES.dashboard} replace /> },
              { path: ROUTES.dashboard, element: lazyWrap(<DashboardPage />) },
              { path: ROUTES.profile, element: lazyWrap(<ProfilePage />) },
              { path: ROUTES.settings, element: lazyWrap(<SettingsPage />) },

              // Sprint 3 — Activities + Health.
              // The static `record` segment must come before the dynamic
              // `:id` so React Router doesn't capture "record" as an id.
              { path: ROUTES.activityRecord, element: lazyWrap(<RecordActivityPage />) },
              { path: ROUTES.activities, element: lazyWrap(<ActivitiesPage />) },
              { path: '/app/activities/:id', element: lazyWrap(<ActivityDetailPage />) },
              { path: ROUTES.health, element: lazyWrap(<HealthPage />) },
            ],
          },
        ],
      },
    ],
  },

  // System pages
  { path: ROUTES.forbidden, element: lazyWrap(<ForbiddenPage />) },
  { path: ROUTES.notFound, element: lazyWrap(<NotFoundPage />) },
]);
