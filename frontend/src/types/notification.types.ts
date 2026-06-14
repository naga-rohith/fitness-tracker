export type NotificationType =
  | 'ACHIEVEMENT_UNLOCKED'
  | 'GOAL_REACHED'
  | 'FRIEND_REQUEST'
  | 'FRIEND_ACCEPTED'
  | 'SOCIAL_REACTION'
  | 'CHALLENGE_UPDATE'
  | 'SYSTEM';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

/** Display metadata for the Settings → Notifications tab. */
export const NOTIFICATION_TYPE_META: Array<{
  type: NotificationType;
  label: string;
  description: string;
}> = [
  {
    type: 'ACHIEVEMENT_UNLOCKED',
    label: 'Achievements unlocked',
    description: 'When you earn a new badge.',
  },
  {
    type: 'GOAL_REACHED',
    label: 'Goal reached',
    description: 'When you hit a daily, weekly, or monthly goal.',
  },
  {
    type: 'FRIEND_REQUEST',
    label: 'Friend requests',
    description: 'Someone wants to connect with you.',
  },
  {
    type: 'FRIEND_ACCEPTED',
    label: 'Friend accepted',
    description: 'Your friend request was accepted.',
  },
  {
    type: 'SOCIAL_REACTION',
    label: 'Reactions & comments',
    description: 'Likes, claps, and comments on your posts.',
  },
  {
    type: 'CHALLENGE_UPDATE',
    label: 'Challenge updates',
    description: 'When a challenge you joined gets a new participant.',
  },
  {
    type: 'SYSTEM',
    label: 'System messages',
    description: "Important account notices. We recommend keeping these on.",
  },
];
