import React from 'react';
import {
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Folder,
  Lock,
  Share2,
  Trash2,
  Unlock,
  X,
} from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem } from '../types/media';
import { CATEGORY_META, formatBytes, formatShortDate } from '../utils/formatters';
import { MediaThumbnail } from './MediaThumbnail';

interface Props {
  visible: boolean;
  items: MediaItem[];
  index: number;
  isMultiSelect: boolean;
  selectedIds: string[];
  onClose: () => void;
  onChangeIndex: (newIndex: number) => void;
  onToggleSelect: (id: string) => void;
  onShare: (item: MediaItem) => void;
  onVaultToggle: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
}

export function PreviewModal({
  visible,
  items,
  index,
  isMultiSelect,
  selectedIds,
  onClose,
  onChangeIndex,
  onToggleSelect,
  onShare,
  onVaultToggle,
  onDelete,
}: Props) {
  const item = items[index];
  if (!visible || !item) return null;

  const isSelected = selectedIds.includes(item.id);
  const meta = CATEGORY_META[item.isVaulted ? 'vault' : item.category];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn} activeOpacity={0.75}>
            <X size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.topCenter}>
            <Text style={styles.counterText}>
              {index + 1} / {items.length}
            </Text>
            {isMultiSelect && (
              <Text style={styles.batchSubtext}>
                {selectedIds.length} selected in batch
              </Text>
            )}
          </View>

          {/* Toggle selection directly inside full-screen preview while keeping multiselect intact */}
          <TouchableOpacity
            onPress={() => onToggleSelect(item.id)}
            activeOpacity={0.8}
            style={[
              styles.selectToggleBtn,
              isSelected && styles.selectToggleBtnActive,
            ]}
          >
            <View
              style={[
                styles.miniCheck,
                isSelected && { backgroundColor: COLORS.bg, borderColor: COLORS.bg },
              ]}
            >
              {isSelected && <Check size={11} color={COLORS.emerald} strokeWidth={3} />}
            </View>
            <Text
              style={[
                styles.selectToggleText,
                isSelected && { color: COLORS.bg },
              ]}
            >
              {isSelected ? 'Selected' : 'Select'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Media Canvas + Prev/Next controls */}
        <View style={styles.canvasWrap}>
          <View style={styles.mediaCard}>
            <MediaThumbnail item={item} size="full" />
          </View>

          {hasPrev && (
            <TouchableOpacity
              onPress={() => onChangeIndex(index - 1)}
              style={[styles.navArrow, styles.navArrowLeft]}
              activeOpacity={0.75}
            >
              <ChevronLeft size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          )}
          {hasNext && (
            <TouchableOpacity
              onPress={() => onChangeIndex(index + 1)}
              style={[styles.navArrow, styles.navArrowRight]}
              activeOpacity={0.75}
            >
              <ChevronRight size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Metadata Info Card */}
        <View style={styles.metaCard}>
          <View style={styles.metaRowTop}>
            <Text style={styles.fileName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={[styles.catBadge, { backgroundColor: meta.dimColor }]}>
              <Text style={[styles.catBadgeText, { color: meta.color }]}>
                {meta.shortLabel}
              </Text>
            </View>
          </View>

          <View style={styles.metaDetails}>
            <Text style={styles.metaDetailText}>
              {formatBytes(item.sizeBytes)} · {formatShortDate(item.createdAt)}
            </Text>
            {item.width && item.height ? (
              <Text style={styles.metaDetailText}>
                {item.width}×{item.height}
              </Text>
            ) : null}
            <View style={styles.folderTag}>
              <Folder size={11} color={COLORS.textMuted} />
              <Text style={styles.metaDetailText}>{item.sourceFolder}</Text>
            </View>
          </View>
        </View>

        {/* Bottom Action Bar */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => onShare(item)}
            style={styles.actionBtn}
            activeOpacity={0.75}
          >
            <Share2 size={18} color={COLORS.cyan} />
            <Text style={styles.actionLabel}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onVaultToggle(item)}
            style={styles.actionBtn}
            activeOpacity={0.75}
          >
            {item.isVaulted ? (
              <>
                <Unlock size={18} color={COLORS.emerald} />
                <Text style={styles.actionLabel}>Unhide</Text>
              </>
            ) : (
              <>
                <Lock size={18} color={COLORS.indigo} />
                <Text style={styles.actionLabel}>Vault</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              onDelete(item);
              if (items.length <= 1) {
                onClose();
              } else if (index >= items.length - 1) {
                onChangeIndex(index - 1);
              }
            }}
            style={styles.actionBtn}
            activeOpacity={0.75}
          >
            <Trash2 size={18} color={COLORS.coral} />
            <Text style={[styles.actionLabel, { color: COLORS.coral }]}>Delete</Text>
          </TouchableOpacity>

          {isMultiSelect && (
            <TouchableOpacity
              onPress={onClose}
              style={styles.doneBatchBtn}
              activeOpacity={0.82}
            >
              <Text style={styles.doneBatchText}>Back to Batch</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: SPACING.md,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    alignItems: 'center',
  },
  counterText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  batchSubtext: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '600',
  },
  selectToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  selectToggleBtnActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  miniCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectToggleText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  canvasWrap: {
    flex: 1,
    marginVertical: SPACING.sm,
    position: 'relative',
    justifyContent: 'center',
  },
  mediaCard: {
    flex: 1,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  navArrow: {
    position: 'absolute',
    top: '46%',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(9, 10, 15, 0.72)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrowLeft: {
    left: 10,
  },
  navArrowRight: {
    right: 10,
  },
  metaCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: 6,
  },
  metaRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  fileName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  metaDetailText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  folderTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: SPACING.md,
    gap: 8,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 72,
  },
  actionLabel: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  doneBatchBtn: {
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  doneBatchText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
  },
});
