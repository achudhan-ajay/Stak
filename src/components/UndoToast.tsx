import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RotateCcw, Trash2 } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { PendingDelete } from '../types/media';

interface Props {
  pendingDeletes: PendingDelete[];
  onUndoSingle: (id: string) => void;
  onUndoAll: () => void;
}

export function UndoToast({ pendingDeletes, onUndoSingle, onUndoAll }: Props) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (pendingDeletes.length === 0) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 80);
    return () => clearInterval(id);
  }, [pendingDeletes.length]);

  if (pendingDeletes.length === 0) return null;

  const latest = pendingDeletes[pendingDeletes.length - 1];
  const remainingMs = Math.max(0, latest.expiresAt - now);
  const pct = Math.max(0, Math.min(100, (remainingMs / 5000) * 100));
  const secsLabel = (remainingMs / 1000).toFixed(1);

  return (
    <View style={styles.wrap}>
      <View style={styles.toast}>
        <View style={styles.row}>
          <View style={styles.iconCircle}>
            <Trash2 size={14} color={COLORS.coral} />
          </View>

          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>
              {pendingDeletes.length > 1
                ? `Deleted ${pendingDeletes.length} items (latest: ${latest.item.name})`
                : `Deleted "${latest.item.name}"`}
            </Text>
            <Text style={styles.timer}>
              Auto-removing in {secsLabel}s
            </Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              pendingDeletes.length > 1 ? onUndoAll() : onUndoSingle(latest.item.id)
            }
            style={styles.undoBtn}
            activeOpacity={0.82}
          >
            <RotateCcw size={13} color={COLORS.bg} strokeWidth={2.5} />
            <Text style={styles.undoText}>
              {pendingDeletes.length > 1 ? `UNDO ALL (${pendingDeletes.length})` : 'UNDO'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 56,
    zIndex: 40,
  },
  toast: {
    backgroundColor: COLORS.surfaceGlass,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 109, 0.35)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.coralDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  timer: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  undoText: {
    color: COLORS.bg,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.coral,
  },
});
