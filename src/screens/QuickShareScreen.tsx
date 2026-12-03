import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Laptop,
  Plus,
  Radio,
  Send,
  Smartphone,
  Wifi,
  X,
  Zap,
} from 'lucide-react-native';
import { MediaThumbnail } from '../components/MediaThumbnail';
import { QrMatrix } from '../components/QrMatrix';
import { useMedia } from '../context/MediaContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { MediaItem, NearbyPeer } from '../types/media';
import { formatBytes } from '../utils/formatters';

const NEARBY_PEERS: NearbyPeer[] = [
  { id: 'peer-1', name: 'Pixel 9 Pro', deviceType: 'android', distanceLabel: '1.2 m · Wi-Fi Direct', speedMbps: 92 },
  { id: 'peer-2', name: 'iPhone 16', deviceType: 'ios', distanceLabel: '2.5 m · Local P2P', speedMbps: 78 },
  { id: 'peer-3', name: 'MacBook Studio', deviceType: 'desktop', distanceLabel: 'Same LAN · 5 GHz', speedMbps: 118 },
];

export function QuickShareScreen() {
  const {
    libraryItems,
    shareQueueIds,
    setShareQueueIds,
    triggerNativeShare,
    addReceivedItems,
  } = useMedia();

  const [mode, setMode] = useState<'send' | 'receive'>('send');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [roomCode] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [joinCode, setJoinCode] = useState('');

  const [transferPeer, setTransferPeer] = useState<NearbyPeer | null>(null);
  const [transferPct, setTransferPct] = useState(0);
  const [transferDone, setTransferDone] = useState(false);
  const [receiveSuccessMsg, setReceiveSuccessMsg] = useState<string | null>(null);

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const queuedItems = useMemo(() => {
    const set = new Set(shareQueueIds);
    return libraryItems.filter((i) => set.has(i.id));
  }, [libraryItems, shareQueueIds]);

  const totalQueueBytes = useMemo(
    () => queuedItems.reduce((acc, i) => acc + i.sizeBytes, 0),
    [queuedItems]
  );

  // High-speed transfer progress animation when a nearby peer is tapped
  useEffect(() => {
    if (!transferPeer) return;
    setTransferPct(0);
    setTransferDone(false);

    const timer = setInterval(() => {
      setTransferPct((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTransferDone(true);
          return 100;
        }
        return Math.min(100, prev + 12);
      });
    }, 180);

    return () => clearInterval(timer);
  }, [transferPeer]);

  const toggleQueueItem = (id: string) => {
    setShareQueueIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleReceiveSampleBeam = () => {
    const now = Date.now();
    const received: MediaItem = {
      id: `recv-${now}`,
      name: `Beam_Photo_${new Date().getMinutes()}${new Date().getSeconds()}.jpg`,
      category: 'photo',
      mimeType: 'image/jpeg',
      sizeBytes: Math.round(4.7 * 1024 * 1024),
      createdAt: now,
      width: 4032,
      height: 3024,
      sourceFolder: 'QuickBeam Received',
      previewVariant: 'mountain',
      isVaulted: false,
      isDemo: false,
    };
    addReceivedItems([received]);
    setReceiveSuccessMsg(`Received "${received.name}" (${formatBytes(received.sizeBytes)}) into Library!`);
    setJoinCode('');
    setTimeout(() => setReceiveSuccessMsg(null), 3500);
  };

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1.55],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.5, 0.18, 0],
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.titleRow}>
            <Zap size={18} color={COLORS.cyan} />
            <Text style={styles.title}>QuickBeam</Text>
          </View>
          <Text style={styles.subtitle}>
            Zero-compression P2P Wi-Fi Direct & OS Quick Share
          </Text>
        </View>

        <View style={styles.speedBadge}>
          <Wifi size={12} color={COLORS.emerald} />
          <Text style={styles.speedBadgeText}>5 GHz Ready</Text>
        </View>
      </View>

      {/* Send / Receive Mode Switch */}
      <View style={styles.modeSwitch}>
        <TouchableOpacity
          onPress={() => setMode('send')}
          style={[styles.modeBtn, mode === 'send' && styles.modeBtnActive]}
          activeOpacity={0.8}
        >
          <ArrowUpRight
            size={15}
            color={mode === 'send' ? COLORS.bg : COLORS.textSecondary}
          />
          <Text style={[styles.modeText, mode === 'send' && styles.modeTextActive]}>
            Send Files
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMode('receive')}
          style={[styles.modeBtn, mode === 'receive' && styles.modeBtnActive]}
          activeOpacity={0.8}
        >
          <ArrowDownLeft
            size={15}
            color={mode === 'receive' ? COLORS.bg : COLORS.textSecondary}
          />
          <Text style={[styles.modeText, mode === 'receive' && styles.modeTextActive]}>
            Receive
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'send' ? (
        <>
          {/* Selected Payload Queue */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardTitle}>
                  Transfer Queue ({queuedItems.length})
                </Text>
                <Text style={styles.cardSub}>
                  {queuedItems.length > 0
                    ? `${formatBytes(totalQueueBytes)} total · Original quality`
                    : 'Pick photos or files to beam at full speed'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setPickerOpen(true)}
                style={styles.addBtn}
                activeOpacity={0.8}
              >
                <Plus size={14} color={COLORS.bg} />
                <Text style={styles.addBtnText}>Pick Files</Text>
              </TouchableOpacity>
            </View>

            {queuedItems.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.queueRow}
              >
                {queuedItems.map((item) => (
                  <View key={item.id} style={styles.queueChip}>
                    <View style={styles.queueThumb}>
                      <MediaThumbnail item={item} size="thumb" showBadge={false} />
                    </View>
                    <View style={styles.queueMeta}>
                      <Text style={styles.queueName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.queueSize}>{formatBytes(item.sizeBytes)}</Text>
                    </View>
                    <TouchableOpacity onPress={() => toggleQueueItem(item.id)}>
                      <X size={14} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            {/* Real OS Native Quick Share / AirDrop */}
            <TouchableOpacity
              disabled={queuedItems.length === 0}
              onPress={() => {
                if (queuedItems[0]) triggerNativeShare(queuedItems[0]);
              }}
              style={[
                styles.nativeShareBtn,
                queuedItems.length === 0 && styles.disabledBtn,
              ]}
              activeOpacity={0.82}
            >
              <Send size={15} color={COLORS.cyan} />
              <Text style={styles.nativeShareText}>
                Open System Quick Share / AirDrop Sheet
              </Text>
            </TouchableOpacity>
          </View>

          {/* Nearby Devices Radar (Xender / ShareIt style) */}
          <View style={styles.card}>
            <View style={styles.radarHeader}>
              <View style={styles.radarVisual}>
                <Animated.View
                  style={[
                    styles.pulseRing,
                    { transform: [{ scale: ringScale }], opacity: ringOpacity },
                  ]}
                />
                <View style={styles.radarCore}>
                  <Radio size={18} color={COLORS.cyan} />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Nearby Devices Radar</Text>
                <Text style={styles.cardSub}>
                  Tap a device to beam {queuedItems.length || 'selected'} files via Wi-Fi Direct
                </Text>
              </View>
            </View>

            {NEARBY_PEERS.map((peer) => {
              const isActive = transferPeer?.id === peer.id;
              return (
                <TouchableOpacity
                  key={peer.id}
                  onPress={() => {
                    if (queuedItems.length === 0) {
                      setPickerOpen(true);
                      return;
                    }
                    setTransferPeer(peer);
                  }}
                  style={[styles.peerRow, isActive && styles.peerRowActive]}
                  activeOpacity={0.8}
                >
                  <View style={styles.peerIcon}>
                    {peer.deviceType === 'desktop' ? (
                      <Laptop size={17} color={COLORS.cyan} />
                    ) : (
                      <Smartphone size={17} color={COLORS.emerald} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.peerName}>{peer.name}</Text>
                    <Text style={styles.peerMeta}>
                      {peer.distanceLabel} · Up to {peer.speedMbps} MB/s
                    </Text>
                  </View>
                  <Text style={styles.beamAction}>
                    {queuedItems.length === 0 ? 'Pick' : 'Beam →'}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* Live Transfer Speed & Progress */}
            {transferPeer && (
              <View style={styles.transferBox}>
                <View style={styles.transferTop}>
                  <Text style={styles.transferTitle}>
                    {transferDone
                      ? `Sent ${queuedItems.length} items to ${transferPeer.name}`
                      : `Beaming to ${transferPeer.name}...`}
                  </Text>
                  <Text style={styles.transferSpeed}>
                    {transferDone ? 'Done' : `${transferPeer.speedMbps}.4 MB/s · ${transferPct}%`}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${transferPct}%`,
                        backgroundColor: transferDone ? COLORS.emerald : COLORS.cyan,
                      },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>

          {/* QR Code & Room PIN Pairing */}
          <View style={styles.qrCard}>
            <QrMatrix seed={`stak-beam:${roomCode}:${queuedItems.length}`} size={118} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.qrEyebrow}>DIRECT QR PAIR</Text>
              <Text style={styles.cardTitle}>Scan from receiver device</Text>
              <Text style={styles.cardSub}>
                Works offline over local hotspot or same Wi-Fi without cloud upload.
              </Text>
              <View style={styles.codePill}>
                <Text style={styles.codeLabel}>ROOM PIN</Text>
                <Text style={styles.codeValue}>{roomCode}</Text>
              </View>
            </View>
          </View>
        </>
      ) : (
        /* RECEIVE MODE */
        <View style={styles.card}>
          <View style={styles.receiveHero}>
            <View style={styles.radarVisualLarge}>
              <Animated.View
                style={[
                  styles.pulseRingLarge,
                  { transform: [{ scale: ringScale }], opacity: ringOpacity },
                ]}
              />
              <View style={styles.radarCoreLarge}>
                <Radio size={26} color={COLORS.emerald} />
              </View>
            </View>
            <Text style={styles.receiveTitle}>Visible to Nearby Devices</Text>
            <Text style={styles.receiveSub}>
              Share your code or enter the sender&apos;s 6-digit Room PIN to pull files at full speed.
            </Text>
          </View>

          <View style={styles.joinRow}>
            <TextInput
              value={joinCode}
              onChangeText={setJoinCode}
              placeholder="Enter 6-digit sender PIN..."
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.joinInput}
            />
            <TouchableOpacity
              onPress={handleReceiveSampleBeam}
              style={styles.joinBtn}
              activeOpacity={0.82}
            >
              <Text style={styles.joinBtnText}>Connect</Text>
            </TouchableOpacity>
          </View>

          {receiveSuccessMsg && (
            <View style={styles.recvSuccess}>
              <CheckCircle2 size={16} color={COLORS.emerald} />
              <Text style={styles.recvSuccessText}>{receiveSuccessMsg}</Text>
            </View>
          )}
        </View>
      )}

      {/* File Picker Modal from Library */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.pickerScreen}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Select Files to Beam ({shareQueueIds.length})</Text>
            <TouchableOpacity
              onPress={() => setPickerOpen(false)}
              style={styles.pickerDone}
            >
              <Text style={styles.pickerDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.pickerList}>
            {libraryItems.map((item) => {
              const selected = shareQueueIds.includes(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => toggleQueueItem(item.id)}
                  style={[styles.pickerRow, selected && styles.pickerRowSelected]}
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
                  <View
                    style={[
                      styles.pickerCheck,
                      selected && styles.pickerCheckActive,
                    ]}
                  >
                    {selected && <Check size={13} color={COLORS.bg} strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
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
    paddingBottom: 115,
    gap: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  speedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emeraldDim,
    borderWidth: 1,
    borderColor: 'rgba(16, 245, 160, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  speedBadgeText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '700',
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  modeBtnActive: {
    backgroundColor: COLORS.cyan,
  },
  modeText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  modeTextActive: {
    color: COLORS.bg,
    fontWeight: '800',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  cardSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.cyan,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addBtnText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
  },
  queueRow: {
    gap: 8,
  },
  queueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    padding: 7,
    maxWidth: 210,
  },
  queueThumb: {
    width: 34,
    height: 34,
    borderRadius: 6,
    overflow: 'hidden',
  },
  queueMeta: {
    flex: 1,
  },
  queueName: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  queueSize: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  nativeShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.cyanDim,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    borderRadius: RADIUS.md,
    paddingVertical: 11,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  nativeShareText: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: '700',
  },
  radarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radarVisual: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: COLORS.cyan,
  },
  radarCore: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.cyanDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  peerRowActive: {
    borderColor: COLORS.cyan,
  },
  peerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  peerMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  beamAction: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: '800',
  },
  transferBox: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: 11,
    gap: 8,
  },
  transferTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  transferTitle: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  transferSpeed: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  qrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  qrEyebrow: {
    color: COLORS.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  codePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  codeLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  codeValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  receiveHero: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    gap: 10,
  },
  radarVisualLarge: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRingLarge: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: COLORS.emerald,
  },
  radarCoreLarge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.emeraldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiveTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  receiveSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  joinRow: {
    flexDirection: 'row',
    gap: 8,
  },
  joinInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  joinBtn: {
    backgroundColor: COLORS.emerald,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  joinBtnText: {
    color: COLORS.bg,
    fontSize: 13,
    fontWeight: '800',
  },
  recvSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldDim,
    borderWidth: 1,
    borderColor: COLORS.emerald,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  recvSuccessText: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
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
    backgroundColor: COLORS.cyan,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  pickerDoneText: {
    color: COLORS.bg,
    fontSize: 12,
    fontWeight: '800',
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
  pickerRowSelected: {
    borderColor: COLORS.cyan,
    backgroundColor: COLORS.cyanDim,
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
  pickerCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCheckActive: {
    backgroundColor: COLORS.cyan,
    borderColor: COLORS.cyan,
  },
});
