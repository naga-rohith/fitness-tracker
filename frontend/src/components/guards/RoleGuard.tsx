import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { ROUTES } from '@/lib/routes';
import type { UserRole } from '@/types/auth.types';

export function RoleGuard({ allow }: { allow: UserRole[] }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (!allow.includes(user.role)) return <Navigate to={ROUTES.forbidden} replace />;
  return <Outlet />;
}
