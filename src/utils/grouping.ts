import {
  FileCategory,
  MediaItem,
  MediaStack,
  SortOrder,
  StackGroupBy,
  StorageSegment,
  SwipeFilter,
} from '../types/media';
import { CATEGORY_META, formatBytes, formatMonthTag, formatMonthYear } from './formatters';

const SIZE_TIERS = [
  { key: 'huge', title: 'Huge · 50 MB+', min: 50 * 1024 * 1024, rank: 5 },
  { key: 'large', title: 'Large · 10 – 50 MB', min: 10 * 1024 * 1024, rank: 4 },
  { key: 'medium', title: 'Medium · 1 – 10 MB', min: 1 * 1024 * 1024, rank: 3 },
  { key: 'compact', title: 'Compact · 100 KB – 1 MB', min: 100 * 1024, rank: 2 },
  { key: 'tiny', title: 'Tiny · Under 100 KB', min: 0, rank: 1 },
] as const;

export function filterMediaItems(
  items: MediaItem[],
  options: {
    query?: string;
    categoryFilter?: FileCategory | 'all';
    timelineKey?: string | null; // e.g. '2025' or '2025-11'
  }
): MediaItem[] {
  const q = (options.query || '').trim().toLowerCase();
  return items.filter((item) => {
    if (options.categoryFilter && options.categoryFilter !== 'all') {
      if (item.category !== options.categoryFilter) return false;
    }

    if (options.timelineKey) {
      const d = new Date(item.createdAt);
      const yr = String(d.getFullYear());
      const ym = `${yr}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (options.timelineKey.length === 4) {
        if (yr !== options.timelineKey) return false;
      } else if (ym !== options.timelineKey) {
        return false;
      }
    }

    if (q) {
      const d = new Date(item.createdAt);
      const monthYear = formatMonthYear(item.createdAt).toLowerCase();
      const haystack = [
        item.name,
        item.sourceFolder,
        item.category,
        item.stackLabel || '',
        String(d.getFullYear()),
        monthYear,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function buildMediaStacks(
  items: MediaItem[],
  groupBy: StackGroupBy,
  sortOrder: SortOrder
): MediaStack[] {
  const map = new Map<string, { title: string; sortValue: number | string; items: MediaItem[] }>();

  for (const item of items) {
    const d = new Date(item.createdAt);
    let key = '';
    let title = '';
    let sortValue: number | string = 0;

    if (groupBy === 'year') {
      const yr = d.getFullYear();
      key = `year-${yr}`;
      title = `${yr}`;
      sortValue = yr;
    } else if (groupBy === 'timeline') {
      const yr = d.getFullYear();
      const mo = d.getMonth();
      key = `ym-${yr}-${String(mo + 1).padStart(2, '0')}`;
      title = formatMonthYear(item.createdAt);
      sortValue = yr * 100 + mo;
    } else if (groupBy === 'size') {
      const tier = SIZE_TIERS.find((t) => item.sizeBytes >= t.min) || SIZE_TIERS[SIZE_TIERS.length - 1];
      key = `size-${tier.key}`;
      title = tier.title;
      sortValue = tier.rank;
    } else if (groupBy === 'alphabet') {
      const first = item.name.trim().charAt(0).toUpperCase();
      const isAlpha = /^[A-Z]$/.test(first);
      const bucket = isAlpha ? first : '#';
      key = `alpha-${bucket}`;
      title = bucket === '#' ? '0–9 & Symbols' : `Starts with "${bucket}"`;
      sortValue = bucket === '#' ? 'ZZZ' : bucket;
    } else {
      const meta = CATEGORY_META[item.category];
      key = `cat-${item.category}`;
      title = meta.label;
      sortValue = meta.label;
    }

    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(key, { title, sortValue, items: [item] });
    }
  }

  const stacks: MediaStack[] = Array.from(map.entries()).map(([key, bucket]) => {
    const sortedItems = [...bucket.items].sort((a, b) => {
      if (groupBy === 'size') {
        return sortOrder === 'desc' ? b.sizeBytes - a.sizeBytes : a.sizeBytes - b.sizeBytes;
      }
      if (groupBy === 'alphabet') {
        return sortOrder === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      return sortOrder === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
    });

    const totalBytes = sortedItems.reduce((acc, it) => acc + it.sizeBytes, 0);
    return {
      key,
      title: bucket.title,
      subtitle: `${sortedItems.length} ${sortedItems.length === 1 ? 'item' : 'items'} · ${formatBytes(totalBytes)}`,
      items: sortedItems,
      totalBytes,
      sortValue: bucket.sortValue,
    };
  });

  stacks.sort((a, b) => {
    if (typeof a.sortValue === 'number' && typeof b.sortValue === 'number') {
      return sortOrder === 'desc' ? b.sortValue - a.sortValue : a.sortValue - b.sortValue;
    }
    const cmp = String(a.sortValue).localeCompare(String(b.sortValue));
    // For alphabet, default 'asc' shows A -> Z, 'desc' shows Z -> A
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  return stacks;
}

export interface TimelineNode {
  key: string; // '2026' or '2026-11'
  label: string;
  count: number;
  isYear: boolean;
}

export function getTimelineNodes(items: MediaItem[]): TimelineNode[] {
  const yearMap = new Map<string, number>();
  const monthMap = new Map<string, { label: string; count: number; epoch: number }>();

  for (const item of items) {
    const d = new Date(item.createdAt);
    const yr = String(d.getFullYear());
    yearMap.set(yr, (yearMap.get(yr) || 0) + 1);

    const ym = `${yr}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const existing = monthMap.get(ym);
    if (existing) {
      existing.count += 1;
    } else {
      monthMap.set(ym, {
        label: formatMonthTag(item.createdAt),
        count: 1,
        epoch: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
      });
    }
  }

  const years = Array.from(yearMap.entries())
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([yr, count]) => ({
      key: yr,
      label: yr,
      count,
      isYear: true,
    }));

  const months = Array.from(monthMap.entries())
    .sort((a, b) => b[1].epoch - a[1].epoch)
    .map(([ym, info]) => ({
      key: ym,
      label: info.label,
      count: info.count,
      isYear: false,
    }));

  return [...years, ...months];
}

export function computeStorageBreakdown(allItems: MediaItem[]): {
  segments: StorageSegment[];
  totalUsedBytes: number;
  clutterBytes: number;
  clutterCount: number;
} {
  const active = allItems.filter((i) => !i.isDeleted);
  const buckets: Record<FileCategory | 'vault', { bytes: number; count: number }> = {
    photo: { bytes: 0, count: 0 },
    video: { bytes: 0, count: 0 },
    screenshot: { bytes: 0, count: 0 },
    ad_social: { bytes: 0, count: 0 },
    document: { bytes: 0, count: 0 },
    audio: { bytes: 0, count: 0 },
    vault: { bytes: 0, count: 0 },
  };

  for (const item of active) {
    const key = item.isVaulted ? 'vault' : item.category;
    buckets[key].bytes += item.sizeBytes;
    buckets[key].count += 1;
  }

  const order: (FileCategory | 'vault')[] = [
    'video',
    'photo',
    'screenshot',
    'ad_social',
    'document',
    'audio',
    'vault',
  ];

  const segments: StorageSegment[] = order
    .map((key) => ({
      key,
      label: CATEGORY_META[key].label,
      bytes: buckets[key].bytes,
      count: buckets[key].count,
      color: CATEGORY_META[key].color,
      dimColor: CATEGORY_META[key].dimColor,
    }))
    .filter((s) => s.bytes > 0);

  const totalUsedBytes = active.reduce((acc, i) => acc + i.sizeBytes, 0);
  const clutterItems = active.filter(
    (i) => !i.isVaulted && (i.category === 'screenshot' || i.category === 'ad_social')
  );
  const clutterBytes = clutterItems.reduce((acc, i) => acc + i.sizeBytes, 0);

  return {
    segments,
    totalUsedBytes,
    clutterBytes,
    clutterCount: clutterItems.length,
  };
}

export function filterSwipeDeck(
  items: MediaItem[],
  swipeFilter: SwipeFilter,
  scopedStackIds?: string[] | null
): MediaItem[] {
  const base = items.filter((i) => !i.isVaulted && !i.isDeleted);
  if (scopedStackIds && scopedStackIds.length > 0) {
    const idSet = new Set(scopedStackIds);
    return base.filter((i) => idSet.has(i.id));
  }

  switch (swipeFilter) {
    case 'clutter':
      return base.filter((i) => i.category === 'screenshot' || i.category === 'ad_social');
    case 'screenshot':
      return base.filter((i) => i.category === 'screenshot');
    case 'ad_social':
      return base.filter((i) => i.category === 'ad_social');
    case 'large':
      return [...base]
        .filter((i) => i.sizeBytes >= 5 * 1024 * 1024)
        .sort((a, b) => b.sizeBytes - a.sizeBytes);
    case 'photo':
      return base.filter((i) => i.category === 'photo');
    case 'video':
      return base.filter((i) => i.category === 'video');
    case 'document':
      return base.filter((i) => i.category === 'document');
    case 'all':
    default:
      return base;
  }
}
