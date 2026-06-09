import { formatDistanceToNow, format } from 'date-fns';
import { vi } from 'date-fns/locale';

// ─── Shared constants ───────────────────────────────────────────────────────

/** React Query stale time: 5 minutes */
export const STALE_TIME_MEDIUM = 5 * 60 * 1000;

/** Period options used in Studio analytics/dashboard selects */
export const PERIOD_OPTIONS = [
  { value: 7,  label: '7 ngày' },
  { value: 14, label: '14 ngày' },
  { value: 28, label: '28 ngày' },
  { value: 90, label: '90 ngày' },
];

/** Visibility options shared across Upload, Studio ContentTab, PlaylistSaveModal */
export const VISIBILITY_OPTIONS = [
  { value: 'PUBLIC',   label: 'Công khai' },
  { value: 'UNLISTED', label: 'Không công khai' },
  { value: 'PRIVATE',  label: 'Riêng tư' },
];

// ─── Number / duration formatters ───────────────────────────────────────────

export function formatViews(count) {
  if (!count && count !== 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toString();
}

export function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Date helpers ────────────────────────────────────────────────────────────

export function parseUTC(dateString) {
  if (!dateString) return null;
  if (dateString instanceof Date) return dateString;
  try {
    let cleanDateString = dateString;
    if (
      typeof dateString === 'string' &&
      !dateString.includes('Z') &&
      !dateString.includes('+') &&
      !dateString.includes('-')
    ) {
      cleanDateString = dateString + 'Z';
    }
    return new Date(cleanDateString);
  } catch {
    return new Date(dateString);
  }
}

export function timeAgo(dateString) {
  const parsed = parseUTC(dateString);
  if (!parsed) return '';
  try {
    return formatDistanceToNow(parsed, { addSuffix: true, locale: vi });
  } catch {
    return '';
  }
}

export function formatDate(dateString) {
  const parsed = parseUTC(dateString);
  if (!parsed) return '';
  try {
    return format(parsed, 'dd/MM/yyyy');
  } catch {
    return '';
  }
}

// ─── Avatar helpers ──────────────────────────────────────────────────────────

export function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getAvatarColor(seed) {
  const colors = [
    '#E63946', // Stream Red
    '#2A9D8F', // Teal
    '#E9C46A', // Yellow
    '#F4A261', // Orange
    '#264653', // Dark Blue
    '#8E44AD', // Purple
    '#2980B9', // Blue
    '#27AE60', // Green
    '#D35400', // Pumpkin
    '#C0392B', // Pomegranate
    '#16A085', // Dark Teal
    '#2C3E50', // Midnight Blue
  ];

  const safeSeed = String(seed || 'default').trim();

  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = safeSeed.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash % colors.length);
  return colors[index];
}

export function truncate(str, maxLen = 100) {
  if (!str || str.length <= maxLen) return str;
  return str.slice(0, maxLen) + '...';
}

export function getAvatar(name) {
  const seed = String(name || 'U').trim();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(seed)}&background=E63946&color=fff&size=128`;
}

// ─── Media helpers ───────────────────────────────────────────────────────────

/**
 * Convert MinIO presigned URLs to clean public URLs.
 * video-hls and video-thumbnails buckets are set to public download,
 * so presigned query params are not needed and can cause issues.
 */
export function resolveMediaUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    // Strip AWS presigned query params — bucket is public so no auth needed
    if (u.searchParams.has('X-Amz-Signature')) {
      return `${u.origin}${u.pathname}`;
    }
  } catch {
    // Relative URL — return as-is
  }
  return url;
}
