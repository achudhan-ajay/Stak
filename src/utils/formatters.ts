import { COLORS } from '../theme/tokens';
import { FileCategory } from '../types/media';

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const dm = Math.max(0, decimals);
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i === 0 ? 0 : dm)} ${sizes[i]}`;
}

export function formatShortDate(epochMs: number): string {
  const d = new Date(epochMs);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(epochMs: number): string {
  const d = new Date(epochMs);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMonthTag(epochMs: number): string {
  const d = new Date(epochMs);
  const month = d.toLocaleDateString('en-US', { month: 'short' });
  const yr = String(d.getFullYear()).slice(-2);
  return `${month} '${yr}`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  color: string;
  dimColor: string;
}

export const CATEGORY_META: Record<FileCategory | 'vault', CategoryMeta> = {
  photo: {
    label: 'Photos',
    shortLabel: 'Photos',
    color: COLORS.emerald,
    dimColor: COLORS.emeraldDim,
  },
  video: {
    label: 'Videos',
    shortLabel: 'Videos',
    color: COLORS.violet,
    dimColor: COLORS.violetDim,
  },
  screenshot: {
    label: 'Screenshots',
    shortLabel: 'Screens',
    color: COLORS.amber,
    dimColor: COLORS.amberDim,
  },
  ad_social: {
    label: 'Social & Ads',
    shortLabel: 'Ads/Social',
    color: COLORS.coral,
    dimColor: COLORS.coralDim,
  },
  document: {
    label: 'Documents',
    shortLabel: 'Docs',
    color: COLORS.cyan,
    dimColor: COLORS.cyanDim,
  },
  audio: {
    label: 'Audio',
    shortLabel: 'Audio',
    color: COLORS.pink,
    dimColor: COLORS.pinkDim,
  },
  vault: {
    label: 'Private Vault',
    shortLabel: 'Vault',
    color: COLORS.indigo,
    dimColor: COLORS.indigoDim,
  },
};

export function inferCategoryFromMimeAndName(
  mimeType: string,
  fileName: string,
  sourceFolder = ''
): FileCategory {
  const lowerName = fileName.toLowerCase();
  const lowerFolder = sourceFolder.toLowerCase();
  const lowerMime = mimeType.toLowerCase();

  if (
    lowerName.includes('screenshot') ||
    lowerName.startsWith('screen') ||
    lowerFolder.includes('screenshot')
  ) {
    return 'screenshot';
  }
  if (
    lowerName.includes('whatsapp') ||
    lowerName.includes('fb_img') ||
    lowerName.includes('ig_') ||
    lowerName.includes('promo') ||
    lowerName.includes('ad_') ||
    lowerFolder.includes('whatsapp') ||
    lowerFolder.includes('instagram') ||
    lowerFolder.includes('telegram')
  ) {
    return 'ad_social';
  }
  if (lowerMime.startsWith('video/')) return 'video';
  if (lowerMime.startsWith('audio/')) return 'audio';
  if (lowerMime.startsWith('image/')) return 'photo';
  return 'document';
}
