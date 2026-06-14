import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useProfile } from '@/hooks/useProfile';
import { FullPageLoader } from '@/components/common/Loader';
import { isOnboardingComplete } from '@/types/user.types';
import { ROUTES } from '@/lib/routes';

/**
 * Wraps every authenticated route. Decides between three states:
 *
 *  1. Profile still loading      → spinner
 *  2. Profile incomplete         → push to /onboarding
 *     (but allow them to STAY on /onboarding once they're there)
 *  3. Profile complete & on /onboarding → push to /app/dashboard
 *  4. Otherwise                  → render the child route
 */
export function OnboardingGate() {
    const accessToken = useAuthStore((s) => s.accessToken);
    const { profile, isLoading } = useProfile({ enabled: Boolean(accessToken) });
    const location = useLocation();

    if (isLoading && !profile) {
        return <FullPageLoader label="Loading your profile..." />;
    }

    if (!profile) {
        // Should not happen (ProtectedRoute should have already kicked us out),
        // but be defensive.
        return <Navigate to={ROUTES.login} replace />;
    }

    const complete = isOnboardingComplete(profile);
    const onOnboarding = location.pathname.startsWith(ROUTES.onboarding);

    if (!complete && !onOnboarding) {
        return <Navigate to={ROUTES.onboarding} replace />;
    }
    if (complete && onOnboarding) {
        return <Navigate to={ROUTES.dashboard} replace />;
    }

    return <Outlet />;
}
