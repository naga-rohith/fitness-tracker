import { NavLink } from 'react-router-dom';
import { LogOut, Settings as SettingsIcon } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { PulseHeartIcon } from './BrandMark';
import { visibleSections } from './sidebar-config';
import { useAuthStore } from '@/stores/authStore';
import { authApi } from '@/lib/api/auth.api';
import { ROUTES } from '@/lib/routes';
import { cn, getInitials } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();
  const sections = visibleSections(user?.role);

  const handleSignOut = async () => {
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // ignore — we clear locally regardless
      }
    }
    clearSession();
    navigate(ROUTES.login);
  };

  const displayName = profile?.name ?? user?.name ?? 'Pulse user';
  const displayEmail = profile?.email ?? user?.email ?? '';

  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 px-5">
        <PulseHeartIcon className="h-6 w-6 text-primary" />
        <span className="text-lg font-bold tracking-tight text-sidebar-foreground">
          Pulse
        </span>
      </div>

      {/* Nav */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-6 pb-4">
          {sections.map((section) => (
            <div key={section.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    end={item.to === ROUTES.dashboard}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/15 text-primary'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-primary" />
                        )}
                        <item.Icon className="h-4 w-4" />
                        <span className="flex-1">{item.label}</span>
                        {item.badge === 'soon' && (
                          <Badge variant="outline" className="border-sidebar-border bg-transparent px-1.5 text-[10px] text-sidebar-foreground/60">
                            Soon
                          </Badge>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Profile widget */}
      <div className="border-t border-sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-sidebar-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Avatar className="h-9 w-9">
              {profile?.profile_image ? (
                <AvatarImage src={profile.profile_image} alt={displayName} />
              ) : null}
              <AvatarFallback className="bg-primary/20 text-primary">
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {displayName}
              </p>
              {displayEmail && (
                <p className="truncate text-xs text-sidebar-foreground/60">
                  {displayEmail}
                </p>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-56">
            <DropdownMenuItem onClick={() => navigate(ROUTES.settings)}>
              <SettingsIcon className="h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
