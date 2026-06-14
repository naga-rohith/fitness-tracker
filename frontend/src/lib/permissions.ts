import type { UserRole } from '@/types/auth.types';

export const ROLES = {
  USER: 'USER',
  TRAINER: 'TRAINER',
  PROVIDER: 'PROVIDER',
  ADMIN: 'ADMIN',
} as const;

export function hasRole(role: UserRole | undefined, allow: UserRole[]) {
  if (!role) return false;
  return allow.includes(role);
}

export function canSeeAdmin(role: UserRole | undefined) {
  return role === 'ADMIN';
}

export function canSeeTrainer(role: UserRole | undefined) {
  return hasRole(role, ['TRAINER', 'PROVIDER', 'ADMIN']);
}

export function canAssignPlans(role: UserRole | undefined) {
  return hasRole(role, ['TRAINER', 'PROVIDER', 'ADMIN']);
}

export function isProfessional(role: UserRole | undefined) {
  return hasRole(role, ['TRAINER', 'PROVIDER']);
}
