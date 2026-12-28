export const TAP_HIT_SLOP = {
  top: 10,
  bottom: 10,
  left: 10,
  right: 10,
} as const;

export function toFriendlyError(error: unknown, fallback: string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  const lower = raw.toLowerCase();

  if (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('offline')
  ) {
    return 'No stable internet connection. Check your Wi-Fi or mobile data and try again.';
  }

  if (
    lower.includes('jwt') ||
    lower.includes('refresh token') ||
    lower.includes('not authenticated') ||
    lower.includes('auth session missing')
  ) {
    return 'Your session expired. Please sign in again.';
  }

  if (
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    lower.includes('42501')
  ) {
    return 'Your current campus role does not have permission for this action.';
  }

  if (lower.includes('23505') || lower.includes('duplicate key')) {
    return 'This entry was already submitted.';
  }

  if (
    lower.includes('22p02') ||
    lower.includes('invalid input syntax') ||
    lower.includes('pgrst') ||
    lower.includes('postgres') ||
    lower.includes('relation "') ||
    lower.includes('violates')
  ) {
    return fallback;
  }

  return raw.trim() ? raw.trim() : fallback;
}