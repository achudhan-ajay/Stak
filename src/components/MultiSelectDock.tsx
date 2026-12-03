import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FolderInput, Lock, Share2, Trash2, X } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem } from '../types/media';
import { formatBytes } from '../utils/formatters';

interface Props {
  selectedItems: MediaItem[];
  onClear: () => void;
  onShare: () => void;
  onMoveToFolder: (folderName: string) => void;
  onVault: () => void;
  onDelete: () => void;
}

const PRESET_FOLDERS = ['Favorites', 'Travel', 'Work Docs', 'Receipts', 'Camera', 'Archive'];

export function MultiSelectDock({
  selectedItems,
  onClear,
  onShare,
  onMoveToFolder,
  onVault,
  onDelete,
}: Props) {
  const [moveOpen, setMoveOpen] = useState(false);
  const [customFolder, setCustomFolder] = useState('');

  if (selectedItems.length === 0) return null;

  const totalBytes = selectedItems.reduce((acc, i) => acc + i.sizeBytes, 0);

  return (
    <>
      <View style={styles.dockWrap}>
        <View style={styles.dockTop}>
          <Text style={styles.countText}>
            {selectedItems.length} selected · {formatBytes(totalBytes)}
          </Text>
          <TouchableOpacity onPress={onClear} style={styles.clearBtn} activeOpacity={0.75}>
            <X size={14} color={COLORS.textSecondary} />
            <Text style={styles.clearText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={onShare} style={styles.actionBtn} activeOpacity={0.8}>
            <Share2 size={17} color={COLORS.cyan} />
            <Text style={styles.actionText}>Quick Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMoveOpen(true)}
            style={styles.actionBtn}
            activeOpacity={0.8}
          >
            <FolderInput size={17} color={COLORS.emerald} />
            <Text style={styles.actionText}>Move</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onVault} style={styles.actionBtn} activeOpacity={0.8}>
            <Lock size={17} color={COLORS.indigo} />
            <Text style={styles.actionText}>Vault</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete} style={styles.actionBtn} activeOpacity={0.8}>
            <Trash2 size={17} color={COLORS.coral} />
            <Text style={[styles.actionText, { color: COLORS.coral }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={moveOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoveOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Move {selectedItems.length} items to stack</Text>
              <TouchableOpacity onPress={() => setMoveOpen(false)}>
                <X size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.presetGrid}>
              {PRESET_FOLDERS.map((folder) => (
                <TouchableOpacity
                  key={folder}
                  onPress={() => {
                    onMoveToFolder(folder);
                    setMoveOpen(false);
                  }}
                  style={styles.presetChip}
                  activeOpacity={0.78}
                >
                  <Text style={styles.presetText}>{folder}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.inputRow}>
              <TextInput
                value={customFolder}
                onChangeText={setCustomFolder}
                placeholder="Or create new folder name..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />
              <TouchableOpacity
                onPress={() => {
                  if (!customFolder.trim()) return;
                  onMoveToFolder(customFolder.trim());
                  setCustomFolder('');
                  setMoveOpen(false);
                }}
                style={styles.createBtn}
                activeOpacity={0.8}
              >
                <Text style={styles.createBtnText}>Move</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 84,
    backgroundColor: COLORS.surfaceGlass,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 12,
  },
  dockTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clearText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  presetText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  createBtn: {
    backgroundColor: COLORS.emerald,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  createBtnText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '800',
  },
});
