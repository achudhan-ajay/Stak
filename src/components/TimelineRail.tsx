import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarClock } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { TimelineNode } from '../utils/grouping';

interface Props {
  nodes: TimelineNode[];
  activeKey: string | null;
  onSelect: (key: string | null) => void;
}

export function TimelineRail({ nodes, activeKey, onSelect }: Props) {
  if (nodes.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <CalendarClock size={12} color={COLORS.textMuted} />
        <Text style={styles.label}>TIMELINE JUMP</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TouchableOpacity
          onPress={() => onSelect(null)}
          style={[styles.pill, activeKey === null && styles.pillActive]}
          activeOpacity={0.75}
        >
          <Text style={[styles.pillText, activeKey === null && styles.pillTextActive]}>
            All Time
          </Text>
        </TouchableOpacity>

        {nodes.map((node) => {
          const isActive = activeKey === node.key;
          return (
            <TouchableOpacity
              key={node.key}
              onPress={() => onSelect(isActive ? null : node.key)}
              activeOpacity={0.75}
              style={[
                styles.pill,
                node.isYear && styles.yearPill,
                isActive && styles.pillActive,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  node.isYear && styles.yearText,
                  isActive && styles.pillTextActive,
                ]}
              >
                {node.label}
              </Text>
              <Text style={[styles.countText, isActive && styles.countTextActive]}>
                {node.count}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 2,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 7,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  yearPill: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.borderStrong,
  },
  pillActive: {
    backgroundColor: COLORS.emeraldDim,
    borderColor: COLORS.emerald,
  },
  pillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  yearText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  pillTextActive: {
    color: COLORS.emerald,
  },
  countText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  countTextActive: {
    color: COLORS.emerald,
  },
});
