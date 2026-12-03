import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ArrowDownUp,
  CheckSquare,
  FilePlus2,
  FolderSearch,
  ImagePlus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native';
import { StackSection } from '../components/StackSection';
import { StorageBreakdownBar } from '../components/StorageBreakdownBar';
import { TimelineRail } from '../components/TimelineRail';
import { useMedia } from '../context/MediaContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem, MediaStack, StackGroupBy } from '../types/media';
import { buildMediaStacks, filterMediaItems, getTimelineNodes } from '../utils/grouping';

const GROUP_TABS: { key: StackGroupBy; label: string }[] = [
  { key: 'timeline', label: 'Dates' },
  { key: 'year', label: 'Year' },
  { key: 'size', label: 'Size' },
  { key: 'alphabet', label: 'A–Z' },
  { key: 'category', label: 'Type' },
];

export function LibraryScreen() {
  const { width } = useWindowDimensions();
  const {
    libraryItems,
    groupBy,
    setGroupBy,
    sortOrder,
    toggleSortOrder,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    timelineKey,
    setTimelineKey,
    isMultiSelect,
    selectedIds,
    enterMultiSelectWith,
    toggleSelect,
    selectBatch,
    clearSelection,
    openPreview,
    launchSwipeCleanForStack,
    setSwipeFilter,
    setActiveTab,
    importPhotosFromPicker,
    importDocumentsFromPicker,
    scanDeviceMediaLibrary,
    resetDemoLibrary,
    storageStats,
  } = useMedia();

  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const timelineNodes = useMemo(() => getTimelineNodes(libraryItems), [libraryItems]);

  const filteredItems = useMemo(
    () =>
      filterMediaItems(libraryItems, {
        query: searchQuery,
        categoryFilter,
        timelineKey,
      }),
    [libraryItems, searchQuery, categoryFilter, timelineKey]
  );

  const stacks = useMemo(
    () => buildMediaStacks(filteredItems, groupBy, sortOrder),
    [filteredItems, groupBy, sortOrder]
  );

  // Responsive 3-column grid inside stack card
  const horizontalPad = SPACING.md * 4;
  const cols = width >= 680 ? 5 : 3;
  const gapTotal = 8 * (cols - 1);
  const tileWidth = Math.floor((Math.min(width, 900) - horizontalPad - gapTotal) / cols);

  const showTempBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 2600);
  };

  const handleTapItem = (stack: MediaStack, item: MediaItem, idxInStack: number) => {
    if (isMultiSelect) {
      toggleSelect(item.id);
    } else {
      openPreview(stack.items, idxInStack);
    }
  };

  const handleQuickPreview = (stack: MediaStack, _item: MediaItem, idxInStack: number) => {
    openPreview(stack.items, idxInStack);
  };

  const sortLabel =
    groupBy === 'alphabet'
      ? sortOrder === 'asc'
        ? 'A → Z'
        : 'Z → A'
      : groupBy === 'size'
      ? sortOrder === 'desc'
        ? 'Largest'
        : 'Smallest'
      : sortOrder === 'desc'
      ? 'Newest'
      : 'Oldest';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Studio Header */}
      <View style={styles.topRow}>
        <View>
          <Text style={styles.brand}>STAK</Text>
          <Text style={styles.tagline}>
            {libraryItems.length} files · Smart Obsidian Index
          </Text>
        </View>

        <View style={styles.importRow}>
          <TouchableOpacity
            onPress={async () => {
              const count = await importPhotosFromPicker();
              if (count > 0) showTempBanner(`Imported ${count} media item${count > 1 ? 's' : ''}`);
            }}
            style={styles.importPill}
            activeOpacity={0.8}
          >
            <ImagePlus size={14} color={COLORS.emerald} />
            <Text style={styles.importPillText}>Photos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              const count = await importDocumentsFromPicker();
              if (count > 0) showTempBanner(`Added ${count} file${count > 1 ? 's' : ''}`);
            }}
            style={styles.importPill}
            activeOpacity={0.8}
          >
            <FilePlus2 size={14} color={COLORS.cyan} />
            <Text style={styles.importPillText}>Files</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              const count = await scanDeviceMediaLibrary();
              if (count > 0) showTempBanner(`Indexed ${count} items from device roll`);
            }}
            style={styles.iconActionBtn}
            activeOpacity={0.8}
          >
            <FolderSearch size={15} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {statusBanner && (
        <View style={styles.bannerToast}>
          <Text style={styles.bannerToastText}>{statusBanner}</Text>
        </View>
      )}

      {/* Horizontal Storage Breakdown Bar */}
      <StorageBreakdownBar
        segments={storageStats.segments}
        totalUsedBytes={storageStats.totalUsedBytes}
        clutterBytes={storageStats.clutterBytes}
        clutterCount={storageStats.clutterCount}
        activeCategory={categoryFilter}
        onSelectCategory={setCategoryFilter}
        onQuickCleanClutter={() => {
          setSwipeFilter('clutter');
          setActiveTab('clean');
        }}
      />

      {/* Search + Multiselect Mode Toggle */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={15} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Find by name, 2024, WhatsApp, PDF..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => {
            if (isMultiSelect) {
              clearSelection();
            } else if (filteredItems.length > 0) {
              enterMultiSelectWith(filteredItems[0].id);
            }
          }}
          style={[styles.selectModeBtn, isMultiSelect && styles.selectModeBtnActive]}
          activeOpacity={0.8}
        >
          <CheckSquare
            size={14}
            color={isMultiSelect ? COLORS.bg : COLORS.textPrimary}
          />
          <Text
            style={[
              styles.selectModeText,
              isMultiSelect && { color: COLORS.bg },
            ]}
          >
            {isMultiSelect ? 'Done' : 'Select'}
          </Text>
        </TouchableOpacity>
      </View>

      {isMultiSelect && (
        <View style={styles.multiHint}>
          <Text style={styles.multiHintText}>
            Tap tiles to select · Tap the{' '}
            <Text style={{ color: COLORS.emerald, fontWeight: '700' }}>Eye icon</Text> on any
            photo to inspect full-screen without losing your batch.
          </Text>
        </View>
      )}

      {/* Stack Grouping Controls: Timeline, Year, Size, A-Z, Type */}
      <View style={styles.controlsRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupTabs}
        >
          {GROUP_TABS.map((tab) => {
            const active = groupBy === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setGroupBy(tab.key)}
                style={[styles.groupChip, active && styles.groupChipActive]}
                activeOpacity={0.78}
              >
                <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          onPress={toggleSortOrder}
          style={styles.sortBtn}
          activeOpacity={0.78}
        >
          <ArrowDownUp size={13} color={COLORS.emerald} />
          <Text style={styles.sortText}>{sortLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Instant Timeline Scrubber */}
      <TimelineRail
        nodes={timelineNodes}
        activeKey={timelineKey}
        onSelect={setTimelineKey}
      />

      {/* Stacked Sections */}
      {stacks.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No matching files or stacks</Text>
          <Text style={styles.emptySub}>
            Clear your filters, import photos/files, or restore sample data.
          </Text>
          <View style={styles.emptyActions}>
            {(searchQuery || categoryFilter !== 'all' || timelineKey) && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setTimelineKey(null);
                }}
                style={styles.emptyBtn}
              >
                <Text style={styles.emptyBtnText}>Reset Filters</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={resetDemoLibrary} style={styles.emptyBtnSecondary}>
              <RotateCcw size={13} color={COLORS.textSecondary} />
              <Text style={styles.emptyBtnSecondaryText}>Restore Starter Library</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.stacksList}>
          {stacks.map((stack, idx) => (
            <StackSection
              key={stack.key}
              stack={stack}
              tileWidth={tileWidth}
              isMultiSelect={isMultiSelect}
              selectedSet={selectedSet}
              defaultExpanded={idx < 4}
              onTapItem={(item, idxInStack) => handleTapItem(stack, item, idxInStack)}
              onLongPressItem={(item) => enterMultiSelectWith(item.id)}
              onQuickPreviewItem={(item, idxInStack) =>
                handleQuickPreview(stack, item, idxInStack)
              }
              onSelectStack={(ids) => selectBatch(ids)}
              onSwipeStack={(s) =>
                launchSwipeCleanForStack(
                  s.title,
                  s.items.map((i) => i.id)
                )
              }
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 165,
    gap: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  tagline: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  importRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  importPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  importPillText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerToast: {
    backgroundColor: COLORS.emeraldDim,
    borderWidth: 1,
    borderColor: COLORS.emerald,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bannerToastText: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 11,
    height: 42,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  selectModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 13,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  selectModeBtnActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  selectModeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  multiHint: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  multiHintText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  groupTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  groupChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  groupChipActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  groupChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  groupChipTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  sortText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  stacksList: {
    gap: SPACING.md,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  emptyBtn: {
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  emptyBtnText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  emptyBtnSecondaryText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
});
