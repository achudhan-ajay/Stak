export type FileCategory =
  | 'photo'
  | 'video'
  | 'screenshot'
  | 'ad_social'
  | 'document'
  | 'audio';

export type StackGroupBy = 'year' | 'timeline' | 'size' | 'alphabet' | 'category';

export type SortOrder = 'desc' | 'asc';

export type AppTab = 'library' | 'clean' | 'share' | 'vault';

export type SwipeFilter =
  | 'all'
  | 'clutter'
  | 'screenshot'
  | 'ad_social'
  | 'large'
  | 'photo'
  | 'video'
  | 'document';

export interface MediaItem {
  id: string;
  name: string;
  category: FileCategory;
  mimeType: string;
  sizeBytes: number;
  createdAt: number; // epoch ms
  width?: number;
  height?: number;
  durationSec?: number;
  sourceFolder: string; // e.g., 'Camera', 'Screenshots', 'WhatsApp Images', 'Instagram', 'Downloads'
  uri?: string; // real local file URI when imported
  assetId?: string; // expo-media-library asset ID if imported from camera roll
  previewVariant?: 'sunset' | 'city' | 'portrait' | 'receipt' | 'promo' | 'chat' | 'waveform' | 'pdf' | 'mountain' | 'night';
  accentColor?: string;
  isVaulted: boolean;
  isDeleted?: boolean; // pending 5s undo or soft-deleted
  stackLabel?: string; // optional user-assigned folder/stack name
  isDemo?: boolean;
}

export interface MediaStack {
  key: string;
  title: string;
  subtitle: string;
  items: MediaItem[];
  totalBytes: number;
  sortValue: number | string;
}

export interface PendingDelete {
  item: MediaItem;
  deletedAt: number;
  expiresAt: number; // deletedAt + 5000
}

export interface StorageSegment {
  key: FileCategory | 'vault';
  label: string;
  bytes: number;
  count: number;
  color: string;
  dimColor: string;
}

export interface NearbyPeer {
  id: string;
  name: string;
  deviceType: 'android' | 'ios' | 'desktop';
  distanceLabel: string;
  speedMbps: number;
}
