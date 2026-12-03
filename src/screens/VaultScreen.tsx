import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Delete,
  Eye,
  Fingerprint,
  Lock,
  Plus,
  ShieldCheck,
  Unlock,
} from 'lucide-react-native';
import { MediaThumbnail } from '../components/MediaThumbnail';
import { useMedia } from '../context/MediaContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { formatBytes, formatShortDate } from '../utils/formatters';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'] as const;

export function VaultScreen() {
  const { width } = useWindowDimensions();
  const {
    vaultItems,
    libraryItems,
    hasVaultPin,
    isVaultUnlocked,
    biometricsAvailable,
    setupVaultPin,
    unlockVaultWithPin,
    unlockVaultWithBiometrics,
    lockVault,
    moveToVault,
    restoreFromVault,
    openPreview,
  } = useMedia();

  const [pinEntry, setPinEntry] = useState('');
  const [confirmStep, setConfirmStep] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hidePickerOpen, setHidePickerOpen] = useState(false);

  const vaultBytes = useMemo(
    () => vaultItems.reduce((acc, i) => acc + i.sizeBytes, 0),
    [vaultItems]
  );

  const cols = width >= 680 ? 4 : 2;
  const tileWidth = Math.floor(
    (Math.min(width, 900) - SPACING.md * 2 - 10 * (cols - 1)) / cols
  );

  const handleDigit = async (digit: string) => {
    setErrorMsg(null);
    if (digit === 'del') {
      setPinEntry((p) => p.slice(0, -1));
      return;
    }
    if (digit === 'bio') {
      if (biometricsAvailable) {
        await unlockVaultWithBiometrics();
      }
      return;
    }

    const next = pinEntry + digit;
    if (next.length < 4) {
      setPinEntry(next);
      return;
    }

    // Completed 4 digits
    if (!hasVaultPin) {
      if (!confirmStep) {
        setConfirmStep(next);
        setPinEntry('');
      } else if (confirmStep === next) {
        await setupVaultPin(next);
        setConfirmStep(null);
        setPinEntry('');
      } else {
        setErrorMsg('PINs did not match. Try again.');
        setConfirmStep(null);
        setPinEntry('');
      }
    } else {
      const ok = await unlockVaultWithPin(next);
      setPinEntry('');
      if (!ok) {
        setErrorMsg('Incorrect PIN');
      }
    }
  };

  if (!isVaultUnlocked) {
    const promptTitle = !hasVaultPin
      ? confirmStep
        ? 'Confirm Your Vault PIN'
        : 'Create a 4-Digit Vault PIN'
      : 'Private Vault Locked';
    const promptSub = !hasVaultPin
      ? 'Hidden photos & documents stay invisible in Library, Timeline, and Swipe Clean.'
      : 'Enter your 4-digit PIN to decrypt and view hidden files.';

    return (
      <View style={styles.lockScreen}>
        <View style={styles.lockBadge}>
          <ShieldCheck size={28} color={COLORS.indigo} />
        </View>
        <Text style={styles.lockTitle}>{promptTitle}</Text>
        <Text style={styles.lockSub}>{promptSub}</Text>

        {/* PIN Dots */}
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View
              key={idx}
              style={[
                styles.pinDot,
                pinEntry.length > idx && styles.pinDotFilled,
                errorMsg ? styles.pinDotError : null,
              ]}
            />
          ))}
        </View>

        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : (
          <Text style={styles.hiddenCountHint}>
            {vaultItems.length} hidden {vaultItems.length === 1 ? 'file' : 'files'} secured
          </Text>
        )}

        {/* Tactile Numeric Keypad */}
        <View style={styles.keypadGrid}>
          {KEYPAD.map((key) => {
            if (key === 'bio' && (!hasVaultPin || !biometricsAvailable)) {
              return <View key={key} style={styles.keyEmpty} />;
            }
            return (
              <TouchableOpacity
                key={key}
                onPress={() => handleDigit(key)}
                style={styles.keyBtn}
                activeOpacity={0.75}
              >
                {key === 'del' ? (
                  <Delete size={20} color={COLORS.textSecondary} />
                ) : key === 'bio' ? (
                  <Fingerprint size={22} color={COLORS.indigo} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Unlocked Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.titleRow}>
            <Lock size={18} color={COLORS.indigo} />
            <Text style={styles.title}>Private Vault</Text>
          </View>
          <Text style={styles.subtitle}>
            {vaultItems.length} hidden items · {formatBytes(vaultBytes)}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setHidePickerOpen(true)}
            style={styles.addBtn}
            activeOpacity={0.8}
          >
            <Plus size={14} color={COLORS.bg} />
            <Text style={styles.addBtnText}>Hide Files</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={lockVault} style={styles.lockNowBtn} activeOpacity={0.8}>
            <Lock size={14} color={COLORS.textPrimary} />
            <Text style={styles.lockNowText}>Lock</Text>
          </TouchableOpacity>
        </View>
      </View>

      {vaultItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <ShieldCheck size={30} color={COLORS.indigo} />
          <Text style={styles.emptyTitle}>Your Vault is empty</Text>
          <Text style={styles.emptySub}>
            Move sensitive photos, IDs, or documents here to hide them from your gallery & timeline.
          </Text>
          <TouchableOpacity
            onPress={() => setHidePickerOpen(true)}
            style={styles.emptyBtn}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyBtnText}>Hide Files from Library</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.grid}>
          {vaultItems.map((item, idx) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => openPreview(vaultItems, idx)}
              style={[styles.vaultCard, { width: tileWidth }]}
              activeOpacity={0.85}
            >
              <View style={styles.vaultThumb}>
                <MediaThumbnail item={item} size="card" />
                <View style={styles.eyeBadge}>
                  <Eye size={12} color={COLORS.textPrimary} />
                </View>
              </View>

              <View style={styles.vaultMeta}>
                <Text style={styles.vaultName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.vaultSub}>
                  {formatBytes(item.sizeBytes)} · {formatShortDate(item.createdAt)}
                </Text>
                <TouchableOpacity
                  onPress={() => restoreFromVault([item.id])}
                  style={styles.unhideBtn}
                  activeOpacity={0.78}
                >
                  <Unlock size={12} color={COLORS.emerald} />
                  <Text style={styles.unhideText}>Unhide to Library</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Hide Files Picker Modal */}
      <Modal
        visible={hidePickerOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setHidePickerOpen(false)}
      >
        <View style={styles.pickerScreen}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Hide Item in Vault</Text>
            <TouchableOpacity
              onPress={() => setHidePickerOpen(false)}
              style={styles.pickerDone}
            >
              <Text style={styles.pickerDoneText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.pickerList}>
            {libraryItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={async () => {
                  await moveToVault([item.id]);
                  setHidePickerOpen(false);
                }}
                style={styles.pickerRow}
                activeOpacity={0.8}
              >
                <View style={styles.pickerThumb}>
                  <MediaThumbnail item={item} size="thumb" showBadge={false} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.pickerMeta}>
                    {formatBytes(item.sizeBytes)} · {item.sourceFolder}
                  </Text>
                </View>
                <View style={styles.hideTag}>
                  <Lock size={12} color={COLORS.indigo} />
                  <Text style={styles.hideTagText}>Hide</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  lockScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingBottom: 70,
    gap: 10,
  },
  lockBadge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.indigoDim,
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  lockTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  lockSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 300,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 14,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    backgroundColor: 'transparent',
  },
  pinDotFilled: {
    backgroundColor: COLORS.indigo,
    borderColor: COLORS.indigo,
  },
  pinDotError: {
    borderColor: COLORS.coral,
  },
  errorText: {
    color: COLORS.coral,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  hiddenCountHint: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginBottom: 6,
  },
  keypadGrid: {
    width: 246,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    justifyContent: 'center',
  },
  keyBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: {
    width: 68,
    height: 68,
  },
  keyText: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 115,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addBtnText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  lockNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  lockNowText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xxl,
    alignItems: 'center',
    gap: 10,
    marginTop: SPACING.md,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyBtn: {
    marginTop: 6,
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  emptyBtnText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  vaultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    overflow: 'hidden',
  },
  vaultThumb: {
    height: 150,
    position: 'relative',
  },
  eyeBadge: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(9, 10, 15, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultMeta: {
    padding: 10,
    gap: 4,
  },
  vaultName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  vaultSub: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  unhideBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.emeraldDim,
    borderWidth: 1,
    borderColor: 'rgba(16, 245, 160, 0.3)',
    borderRadius: RADIUS.sm,
    paddingVertical: 6,
  },
  unhideText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '700',
  },
  pickerScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 52,
    paddingHorizontal: SPACING.md,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
  },
  pickerTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  pickerDone: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  pickerDoneText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  pickerList: {
    gap: 8,
    paddingBottom: 40,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 9,
  },
  pickerThumb: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  pickerName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  hideTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.indigoDim,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  hideTagText: {
    color: COLORS.indigo,
    fontSize: 11,
    fontWeight: '700',
  },
});
