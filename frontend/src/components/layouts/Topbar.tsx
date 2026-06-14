import { Bell, Menu, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { useAuthStore } from '@/stores/authStore';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { authApi } from '@/lib/api/auth.api';
import { ROUTES } from '@/lib/routes';
import { getInitials } from '@/lib/utils';

const PAGE_TITLES: Record<string, string> = {
  [ROUTES.dashboard]: 'Dashboard',
  [ROUTES.profile]: 'Profile',
  [ROUTES.settings]: 'Settings',
  [ROUTES.activities]: 'Activities',
  [ROUTES.workouts]: 'Workouts',
  [ROUTES.nutrition]: 'Nutrition',
  [ROUTES.goals]: 'Goals',
  [ROUTES.achievements]: 'Achievements',
  [ROUTES.health]: 'Health',
  [ROUTES.feed]: 'Feed',
  [ROUTES.friends]: 'Friends',
  [ROUTES.challenges]: 'Challenges',
  [ROUTES.notifications]: 'Notifications',
  [ROUTES.trainerDashboard]: 'Trainer',
  [ROUTES.adminDashboard]: 'Admin',
};

export function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { data: unread = 0 } = useUnreadCount();

  const title = PAGE_TITLES[pathname] ?? 'Pulse';
  const displayName = profile?.name ?? user?.name ?? 'Pulse user';

  const handleSignOut = async () => {
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // ignore
      }
    }
    clearSession();
    navigate(ROUTES.login);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-md lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>

      <div className="ml-auto hidden max-w-xl flex-1 md:flex">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search activities, friends, foods..."
            className="h-10 bg-muted/50 pl-9"
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-1 md:ml-2">
        <ThemeToggle />

        <Button
          variant="ghost"
          size="icon"
          className="relative"
          onClick={() => navigate(ROUTES.notifications)}
          aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Avatar className="h-9 w-9">
                {profile?.profile_image ? (
                  <AvatarImage src={profile.profile_image} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-primary/20 text-primary">
                  {getInitials(displayName)}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{displayName}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate(ROUTES.profile)}>
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(ROUTES.settings)}>
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive focus:text-destructive"
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
