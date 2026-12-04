import type { Href } from 'expo-router';

/** Social notification types created by the database triggers (message + 20261204000001). */
export const SOCIAL_TYPES = ['message', 'comment', 'reply', 'reaction', 'follow', 'follow_request', 'follow_accepted', 'group_post', 'group_request'] as const;

/** Screen opened when a notification (in-app list or push) is tapped; null = stay. */
export function notificationHref(data: Record<string, unknown> | null | undefined): Href | null {
  if (!data) return null;
  const str = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : null);
  const type = str('type');
  if (type === 'message' && str('conversation_id')) return `/messages/${str('conversation_id')}`;
  if ((type === 'follow' || type === 'follow_request' || type === 'follow_accepted') && str('user_id')) return `/user/${str('user_id')}`;
  if (type === 'group_request' && str('group_id')) return `/group/${str('group_id')}`;
  const post = str('postId') ?? str('post_id');
  if (post) return `/post/${post}`;
  return null;
}

/** i18n key for the badge of a social notification, or null for other kinds. */
export function socialLabelKey(data: Record<string, unknown> | null | undefined): string | null {
  const type = data && typeof data.type === 'string' ? data.type : null;
  return type && (SOCIAL_TYPES as readonly string[]).includes(type) ? `notif.${type}` : null;
}
