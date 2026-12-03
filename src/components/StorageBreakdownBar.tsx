import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { FileCategory, StorageSegment } from '../types/media';
import { formatBytes } from '../utils/formatters';

interface Props {
  segments: StorageSegment[];
  totalUsedBytes: number;
  clutterBytes: number;
  clutterCount: number;
  activeCategory: FileCategory | 'all';
  onSelectCategory: (cat: FileCategory | 'all') => void;
  onQuickCleanClutter: () => void;
}

export function StorageBreakdownBar({
  segments,
  totalUsedBytes,
  clutterBytes,
  clutterCount,
  activeCategory,
  onSelectCategory,
  onQuickCleanClutter,
}: Props) {
  const safeTotal = Math.max(totalUsedBytes, 1);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>STORAGE FOOTPRINT</Text>
          <View style={styles.totalRow}>
            <Text style={styles.totalValue}>{formatBytes(totalUsedBytes)}</Text>
            <Text style={styles.totalSub}> indexed across stacks</Text>
          </View>
        </View>

        {activeCategory !== 'all' && (
          <TouchableOpacity
            onPress={() => onSelectCategory('all')}
            style={styles.clearChip}
            activeOpacity={0.75}
          >
            <Text style={styles.clearChipText}>Show All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Horizontal Segmented Storage Bar */}
      <View style={styles.barTrack}>
        {segments.length === 0 ? (
          <View style={[styles.barSegment, { flex: 1, backgroundColor: COLORS.surfaceElevated }]} />
        ) : (
          segments.map((seg) => {
            const pct = Math.max((seg.bytes / safeTotal) * 100, 3.5);
            const isDimmed =
              activeCategory !== 'all' && seg.key !== activeCategory;
            return (
              <TouchableOpacity
                key={seg.key}
                activeOpacity={0.8}
                onPress={() => {
                  if (seg.key === 'vault') return;
                  onSelectCategory(activeCategory === seg.key ? 'all' : seg.key);
                }}
                style={[
                  styles.barSegment,
                  {
                    width: `${pct}%`,
                    backgroundColor: seg.color,
                    opacity: isDimmed ? 0.28 : 1,
                  },
                ]}
              />
            );
          })
        )}
      </View>

      {/* Category Legend Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.legendRow}
      >
        {segments.map((seg) => {
          const isSelected = activeCategory === seg.key;
          const pct = Math.round((seg.bytes / safeTotal) * 100);
          return (
            <TouchableOpacity
              key={seg.key}
              activeOpacity={0.75}
              disabled={seg.key === 'vault'}
              onPress={() => {
                if (seg.key === 'vault') return;
                onSelectCategory(isSelected ? 'all' : seg.key);
              }}
              style={[
                styles.legendPill,
                isSelected && {
                  borderColor: seg.color,
                  backgroundColor: seg.dimColor,
                },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: seg.color }]} />
              <Text style={styles.legendLabel}>{seg.label}</Text>
              <Text style={styles.legendSize}>
                {formatBytes(seg.bytes)} · {pct}%
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Clutter Insight Banner */}
      {clutterCount > 0 && (
        <TouchableOpacity
          onPress={onQuickCleanClutter}
          activeOpacity={0.82}
          style={styles.clutterBanner}
        >
          <View style={styles.clutterLeft}>
            <Sparkles size={14} color={COLORS.amber} />
            <Text style={styles.clutterText}>
              <Text style={styles.clutterBold}>{clutterCount} screenshots & ads</Text> using{' '}
              <Text style={styles.clutterBold}>{formatBytes(clutterBytes)}</Text>
            </Text>
          </View>
          <Text style={styles.clutterCta}>Swipe Clean →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  totalValue: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  totalSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  clearChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  clearChipText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  barTrack: {
    height: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
    padding: 1.5,
  },
  barSegment: {
    height: '100%',
    borderRadius: 4,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 99,
  },
  legendLabel: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  legendSize: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  clutterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.22)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  clutterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  clutterText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  clutterBold: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  clutterCta: {
    color: COLORS.amber,
    fontSize: 12,
    fontWeight: '700',
  },
});
