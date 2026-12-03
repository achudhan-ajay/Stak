import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Check,
  Eye,
  Flame,
  Lock,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import { MediaThumbnail } from '../components/MediaThumbnail';
import { useMedia } from '../context/MediaContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem, SwipeFilter } from '../types/media';
import { CATEGORY_META, formatBytes, formatShortDate } from '../utils/formatters';
import { filterSwipeDeck } from '../utils/grouping';

const SWIPE_FILTERS: { key: SwipeFilter; label: string }[] = [
  { key: 'clutter', label: 'Screenshots & Ads' },
  { key: 'all', label: 'All Items' },
  { key: 'screenshot', label: 'Screenshots' },
  { key: 'ad_social', label: 'Social & Ads' },
  { key: 'large', label: 'Large (5MB+)' },
  { key: 'photo', label: 'Photos' },
  { key: 'video', label: 'Videos' },
  { key: 'document', label: 'Docs' },
];

export function SwipeCleanScreen() {
  const { width } = useWindowDimensions();
  const {
    libraryItems,
    swipeFilter,
    setSwipeFilter,
    swipeScope,
    clearSwipeScope,
    softDeleteWithUndo,
    moveToVault,
    openPreview,
    pendingDeletes,
  } = useMedia();

  // Keep track of items the user already swiped RIGHT ("kept") during this session
  const [keptIds, setKeptIds] = useState<string[]>([]);
  const [freedBytes, setFreedBytes] = useState(0);

  const deck = useMemo(() => {
    const base = filterSwipeDeck(libraryItems, swipeFilter, swipeScope?.itemIds);
    const keptSet = new Set(keptIds);
    return base.filter((i) => !keptSet.has(i.id));
  }, [libraryItems, swipeFilter, swipeScope, keptIds]);

  const topItem = deck[0];
  const secondItem = deck[1];
  const thirdItem = deck[2];

  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const isAnimatingRef = useRef(false);

  const swipeThreshold = Math.min(width * 0.28, 120);

  // Reset card position whenever topItem changes (including after 5s Undo!)
  useEffect(() => {
    position.setValue({ x: 0, y: 0 });
    isAnimatingRef.current = false;
  }, [topItem?.id, position]);

  const executeSwipe = (direction: 'left' | 'right' | 'up', item: MediaItem) => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    const toValue =
      direction === 'right'
        ? { x: width * 1.35, y: 20 }
        : direction === 'left'
        ? { x: -width * 1.35, y: 20 }
        : { x: 0, y: -520 };

    Animated.timing(position, {
      toValue,
      duration: 210,
      useNativeDriver: false,
    }).start(() => {
      if (direction === 'right') {
        setKeptIds((prev) => [...prev, item.id]);
      } else if (direction === 'left') {
        setFreedBytes((prev) => prev + item.sizeBytes);
        softDeleteWithUndo([item.id]);
      } else {
        moveToVault([item.id]);
      }
      position.setValue({ x: 0, y: 0 });
      isAnimatingRef.current = false;
    });
  };

  const topItemRef = useRef<MediaItem | undefined>(topItem);
  topItemRef.current = topItem;
  const executeSwipeRef = useRef(executeSwipe);
  executeSwipeRef.current = executeSwipe;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 || Math.abs(g.dy) > 10,
      onPanResponderMove: (_, g) => {
        if (isAnimatingRef.current) return;
        position.setValue({ x: g.dx, y: g.dy * 0.45 });
      },
      onPanResponderRelease: (_, g) => {
        const current = topItemRef.current;
        if (!current || isAnimatingRef.current) {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
          return;
        }

        if (g.dx > swipeThreshold || (g.vx > 0.65 && g.dx > 40)) {
          executeSwipeRef.current('right', current);
        } else if (g.dx < -swipeThreshold || (g.vx < -0.65 && g.dx < -40)) {
          executeSwipeRef.current('left', current);
        } else if (g.dy < -115) {
          executeSwipeRef.current('up', current);
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 65,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const rotate = position.x.interpolate({
    inputRange: [-width * 0.8, 0, width * 0.8],
    outputRange: ['-13deg', '0deg', '13deg'],
    extrapolate: 'clamp',
  });

  const keepOpacity = position.x.interpolate({
    inputRange: [20, swipeThreshold],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const deleteOpacity = position.x.interpolate({
    inputRange: [-swipeThreshold, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const vaultOpacity = position.y.interpolate({
    inputRange: [-120, -35],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const cardWidth = Math.min(width - SPACING.lg * 2, 420);

  return (
    <View style={styles.screen}>
      {/* Header + Stats */}
      <View style={styles.header}>
        <View>
          <View style={styles.titleRow}>
            <Flame size={18} color={COLORS.emerald} />
            <Text style={styles.title}>Swipe Clean</Text>
          </View>
          <Text style={styles.subtitle}>
            Right = Keep · Left = Delete (5s Undo) · Up = Vault
          </Text>
        </View>

        <View style={styles.statsPill}>
          <Text style={styles.statsText}>
            {deck.length} left · {formatBytes(freedBytes)} freed
          </Text>
        </View>
      </View>

      {/* Scope indicator or Smart Filter Chips */}
      {swipeScope ? (
        <View style={styles.scopeBar}>
          <Text style={styles.scopeText}>
            Cleaning Stack: <Text style={{ color: COLORS.emerald }}>{swipeScope.label}</Text>
          </Text>
          <TouchableOpacity onPress={clearSwipeScope} style={styles.scopeClear}>
            <X size={13} color={COLORS.textPrimary} />
            <Text style={styles.scopeClearText}>All Deck</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {SWIPE_FILTERS.map((f) => {
            const active = swipeFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => {
                  setSwipeFilter(f.key);
                  setKeptIds([]);
                }}
                style={[styles.filterChip, active && styles.filterChipActive]}
                activeOpacity={0.78}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Card Deck Stage */}
      <View style={styles.stage}>
        {!topItem ? (
          <View style={styles.doneCard}>
            <View style={styles.doneIcon}>
              <Sparkles size={28} color={COLORS.emerald} />
            </View>
            <Text style={styles.doneTitle}>Deck Cleared!</Text>
            <Text style={styles.doneSub}>
              {keptIds.length} kept · {formatBytes(freedBytes)} queued for cleanup
              {pendingDeletes.length > 0 ? ' (5s undo active above)' : ''}.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setKeptIds([]);
                if (swipeScope) clearSwipeScope();
                else setSwipeFilter('all');
              }}
              style={styles.resetBtn}
              activeOpacity={0.82}
            >
              <RotateCcw size={15} color={COLORS.bg} />
              <Text style={styles.resetBtnText}>Review All Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* 3rd card depth */}
            {thirdItem && (
              <View
                style={[
                  styles.deckCard,
                  styles.backCard3,
                  { width: cardWidth },
                ]}
              >
                <MediaThumbnail item={thirdItem} size="card" showBadge={false} />
              </View>
            )}

            {/* 2nd card depth */}
            {secondItem && (
              <View
                style={[
                  styles.deckCard,
                  styles.backCard2,
                  { width: cardWidth },
                ]}
              >
                <MediaThumbnail item={secondItem} size="card" showBadge={false} />
              </View>
            )}

            {/* Active Draggable Top Card */}
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.deckCard,
                styles.topCard,
                {
                  width: cardWidth,
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate },
                  ],
                },
              ]}
            >
              <MediaThumbnail item={topItem} size="card" />

              {/* Inspect button inside swipe card */}
              <TouchableOpacity
                onPress={() => openPreview(deck, 0)}
                style={styles.inspectBtn}
                activeOpacity={0.8}
              >
                <Eye size={14} color={COLORS.textPrimary} />
                <Text style={styles.inspectText}>Inspect</Text>
              </TouchableOpacity>

              {/* KEEP Stamp */}
              <Animated.View style={[styles.stamp, styles.stampKeep, { opacity: keepOpacity }]}>
                <Text style={[styles.stampText, { color: COLORS.emerald }]}>KEEP</Text>
              </Animated.View>

              {/* DELETE Stamp */}
              <Animated.View style={[styles.stamp, styles.stampDelete, { opacity: deleteOpacity }]}>
                <Text style={[styles.stampText, { color: COLORS.coral }]}>DELETE</Text>
              </Animated.View>

              {/* VAULT Stamp */}
              <Animated.View style={[styles.stamp, styles.stampVault, { opacity: vaultOpacity }]}>
                <Text style={[styles.stampText, { color: COLORS.indigo }]}>VAULT</Text>
              </Animated.View>

              {/* Card Metadata Footer */}
              <View style={styles.cardFooter}>
                <View style={styles.cardFooterTop}>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {topItem.name}
                  </Text>
                  <View
                    style={[
                      styles.catChip,
                      { backgroundColor: CATEGORY_META[topItem.category].dimColor },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        { color: CATEGORY_META[topItem.category].color },
                      ]}
                    >
                      {CATEGORY_META[topItem.category].shortLabel}
                    </Text>
                  </View>
                </View>

                <Text style={styles.cardMeta}>
                  {formatBytes(topItem.sizeBytes)} · {formatShortDate(topItem.createdAt)} ·{' '}
                  {topItem.sourceFolder}
                </Text>
              </View>
            </Animated.View>
          </>
        )}
      </View>

      {/* Bottom One-Tap Tinder Action Controls */}
      {topItem && (
        <View style={styles.controlsBar}>
          <TouchableOpacity
            onPress={() => executeSwipe('left', topItem)}
            style={[styles.circleBtn, styles.deleteBtn]}
            activeOpacity={0.8}
          >
            <Trash2 size={24} color={COLORS.coral} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => executeSwipe('up', topItem)}
            style={[styles.circleBtnSmall, styles.vaultBtn]}
            activeOpacity={0.8}
          >
            <Lock size={19} color={COLORS.indigo} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => executeSwipe('right', topItem)}
            style={[styles.circleBtn, styles.keepBtn]}
            activeOpacity={0.8}
          >
            <Check size={26} color={COLORS.emerald} strokeWidth={2.8} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: SPACING.sm,
    paddingBottom: 92,
  },
  header: {
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  },
  statsPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  statsText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  filterScroll: {
    maxHeight: 46,
    marginTop: SPACING.sm,
  },
  filterContent: {
    paddingHorizontal: SPACING.md,
    gap: 7,
    alignItems: 'center',
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  filterChipActive: {
    backgroundColor: COLORS.emeraldDim,
    borderColor: COLORS.emerald,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: COLORS.emerald,
    fontWeight: '700',
  },
  scopeBar: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.emerald,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  scopeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  scopeClear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  scopeClearText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
  },
  deckCard: {
    position: 'absolute',
    height: '86%',
    maxHeight: 470,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  backCard2: {
    transform: [{ scale: 0.94 }, { translateY: 16 }],
    opacity: 0.55,
  },
  backCard3: {
    transform: [{ scale: 0.88 }, { translateY: 30 }],
    opacity: 0.25,
  },
  topCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 14,
  },
  inspectBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(9, 10, 15, 0.78)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  inspectText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  stamp: {
    position: 'absolute',
    top: 28,
    borderWidth: 3,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(9, 10, 15, 0.65)',
  },
  stampKeep: {
    left: 20,
    borderColor: COLORS.emerald,
    transform: [{ rotate: '-10deg' }],
  },
  stampDelete: {
    right: 20,
    borderColor: COLORS.coral,
    transform: [{ rotate: '10deg' }],
  },
  stampVault: {
    alignSelf: 'center',
    top: '40%',
    borderColor: COLORS.indigo,
  },
  stampText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
  },
  cardFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(9, 10, 15, 0.88)',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    gap: 4,
  },
  cardFooterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  catChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  catChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    paddingBottom: SPACING.sm,
  },
  circleBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  circleBtnSmall: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  deleteBtn: {
    backgroundColor: COLORS.coralDim,
    borderColor: COLORS.coral,
  },
  vaultBtn: {
    backgroundColor: COLORS.indigoDim,
    borderColor: COLORS.indigo,
  },
  keepBtn: {
    backgroundColor: COLORS.emeraldDim,
    borderColor: COLORS.emerald,
  },
  doneCard: {
    width: '86%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: SPACING.xxl,
    alignItems: 'center',
    gap: 10,
  },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.emeraldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  doneSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  resetBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
  },
  resetBtnText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '800',
  },
});
