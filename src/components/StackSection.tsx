import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckSquare, ChevronDown, ChevronRight, Flame } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem, MediaStack } from '../types/media';
import { MediaThumbnail } from './MediaThumbnail';
import { MediaTile } from './MediaTile';

interface Props {
  stack: MediaStack;
  tileWidth: number;
  isMultiSelect: boolean;
  selectedSet: Set<string>;
  defaultExpanded?: boolean;
  onTapItem: (item: MediaItem, indexInStack: number) => void;
  onLongPressItem: (item: MediaItem) => void;
  onQuickPreviewItem: (item: MediaItem, indexInStack: number) => void;
  onSelectStack: (ids: string[]) => void;
  onSwipeStack: (stack: MediaStack) => void;
}

export function StackSection({
  stack,
  tileWidth,
  isMultiSelect,
  selectedSet,
  defaultExpanded = true,
  onTapItem,
  onLongPressItem,
  onQuickPreviewItem,
  onSelectStack,
  onSwipeStack,
}: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const stackIds = stack.items.map((i) => i.id);
  const allSelected = stackIds.length > 0 && stackIds.every((id) => selectedSet.has(id));
  const coverItem = stack.items[0];

  return (
    <View style={styles.section}>
      {/* Stack Header */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setExpanded((e) => !e)}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <View style={styles.miniStackThumb}>
            {coverItem && <MediaThumbnail item={coverItem} size="thumb" showBadge={false} />}
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {stack.title}
            </Text>
            <Text style={styles.subtitle}>{stack.subtitle}</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          {isMultiSelect ? (
            <TouchableOpacity
              onPress={() => onSelectStack(stackIds)}
              style={[styles.actionPill, allSelected && styles.actionPillActive]}
              activeOpacity={0.75}
            >
              <CheckSquare
                size={12}
                color={allSelected ? COLORS.emerald : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.actionPillText,
                  allSelected && { color: COLORS.emerald },
                ]}
              >
                {allSelected ? 'Selected' : 'Select Stack'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => onSwipeStack(stack)}
              style={styles.swipePill}
              activeOpacity={0.75}
            >
              <Flame size={12} color={COLORS.emerald} />
              <Text style={styles.swipePillText}>Swipe</Text>
            </TouchableOpacity>
          )}

          {expanded ? (
            <ChevronDown size={18} color={COLORS.textSecondary} />
          ) : (
            <ChevronRight size={18} color={COLORS.textSecondary} />
          )}
        </View>
      </TouchableOpacity>

      {/* Grid of stacked items */}
      {expanded && (
        <View style={styles.grid}>
          {stack.items.map((item, idx) => (
            <MediaTile
              key={item.id}
              item={item}
              width={tileWidth}
              isMultiSelect={isMultiSelect}
              isSelected={selectedSet.has(item.id)}
              onPress={() => onTapItem(item, idx)}
              onLongPress={() => onLongPressItem(item)}
              onQuickPreview={() => onQuickPreviewItem(item, idx)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  miniStackThumb: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swipePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.emeraldDim,
    borderWidth: 1,
    borderColor: 'rgba(16, 245, 160, 0.35)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  swipePillText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '700',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  actionPillActive: {
    backgroundColor: COLORS.emeraldDim,
    borderColor: COLORS.emerald,
  },
  actionPillText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
