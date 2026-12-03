import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Eye } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { MediaItem } from '../types/media';
import { formatBytes } from '../utils/formatters';
import { MediaThumbnail } from './MediaThumbnail';

interface Props {
  item: MediaItem;
  width: number;
  isMultiSelect: boolean;
  isSelected: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onQuickPreview: () => void;
}

export function MediaTile({
  item,
  width,
  isMultiSelect,
  isSelected,
  onPress,
  onLongPress,
  onQuickPreview,
}: Props) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={240}
      style={[
        styles.tile,
        { width, height: width * 1.08 },
        isSelected && styles.tileSelected,
      ]}
    >
      <MediaThumbnail item={item} size="thumb" />

      {/* Bottom gradient-style metadata strip */}
      <View style={styles.bottomBar}>
        <Text style={styles.nameText} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.sizeText}>{formatBytes(item.sizeBytes)}</Text>
      </View>

      {/* Multiselect checkbox + inline Single-Photo Preview button */}
      {isMultiSelect && (
        <>
          <View
            style={[
              styles.checkCircle,
              isSelected ? styles.checkCircleSelected : styles.checkCircleUnselected,
            ]}
          >
            {isSelected && <Check size={12} color={COLORS.bg} strokeWidth={3} />}
          </View>

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation?.();
              onQuickPreview();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.8}
            style={styles.previewPill}
          >
            <Eye size={12} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    position: 'relative',
  },
  tileSelected: {
    borderColor: COLORS.emerald,
    borderWidth: 2,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 10, 15, 0.82)',
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  nameText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  sizeText: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  checkCircle: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  checkCircleSelected: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  checkCircleUnselected: {
    backgroundColor: 'rgba(9, 10, 15, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  previewPill: {
    position: 'absolute',
    top: 6,
    right: 33,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(9, 10, 15, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
