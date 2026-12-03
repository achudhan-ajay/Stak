import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FileText, Lock, Music, Play, ShieldAlert, Smartphone } from 'lucide-react-native';
import { COLORS } from '../theme/tokens';
import { MediaItem } from '../types/media';
import { CATEGORY_META, formatDuration } from '../utils/formatters';

interface Props {
  item: MediaItem;
  size?: 'thumb' | 'card' | 'full';
  showBadge?: boolean;
}

export function MediaThumbnail({ item, size = 'thumb', showBadge = true }: Props) {
  const isImageLike =
    item.mimeType.startsWith('image/') ||
    item.category === 'photo' ||
    item.category === 'screenshot' ||
    item.category === 'ad_social' ||
    item.category === 'video';

  const hasRealUri = Boolean(item.uri) && (item.mimeType.startsWith('image/') || item.category === 'photo' || item.category === 'screenshot');
  const meta = CATEGORY_META[item.isVaulted ? 'vault' : item.category];

  return (
    <View style={styles.root}>
      {hasRealUri && item.uri ? (
        <Image
          source={{ uri: item.uri }}
          style={styles.image}
          resizeMode={size === 'full' ? 'contain' : 'cover'}
        />
      ) : (
        <ProceduralArtwork item={item} isImageLike={isImageLike} size={size} />
      )}

      {showBadge && item.category === 'video' && (
        <View style={styles.videoBadge}>
          <Play size={size === 'full' ? 14 : 10} color={COLORS.textPrimary} fill={COLORS.textPrimary} />
          <Text style={styles.videoBadgeText}>{formatDuration(item.durationSec || 24)}</Text>
        </View>
      )}

      {showBadge && item.category === 'screenshot' && size !== 'full' && (
        <View style={[styles.cornerTag, { backgroundColor: 'rgba(245, 158, 11, 0.22)', borderColor: COLORS.amber }]}>
          <Smartphone size={9} color={COLORS.amber} />
          <Text style={[styles.cornerTagText, { color: COLORS.amber }]}>SCR</Text>
        </View>
      )}

      {showBadge && item.category === 'ad_social' && size !== 'full' && (
        <View style={[styles.cornerTag, { backgroundColor: 'rgba(255, 77, 109, 0.22)', borderColor: COLORS.coral }]}>
          <ShieldAlert size={9} color={COLORS.coral} />
          <Text style={[styles.cornerTagText, { color: COLORS.coral }]}>AD</Text>
        </View>
      )}

      {showBadge && item.isVaulted && size !== 'full' && (
        <View style={[styles.cornerTag, { backgroundColor: COLORS.indigoDim, borderColor: COLORS.indigo }]}>
          <Lock size={9} color={COLORS.indigo} />
        </View>
      )}

      {!hasRealUri && !isImageLike && (
        <View style={styles.docOverlay}>
          {item.category === 'audio' ? (
            <Music size={size === 'full' ? 42 : 22} color={meta.color} />
          ) : (
            <FileText size={size === 'full' ? 42 : 22} color={meta.color} />
          )}
          {size !== 'thumb' && (
            <Text style={styles.docExt} numberOfLines={1}>
              {item.name.split('.').pop()?.toUpperCase() || 'FILE'}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

function ProceduralArtwork({
  item,
  isImageLike,
  size,
}: {
  item: MediaItem;
  isImageLike: boolean;
  size: 'thumb' | 'card' | 'full';
}) {
  const variant = item.previewVariant || 'mountain';

  if (!isImageLike) {
    return (
      <View style={[styles.artworkFill, { backgroundColor: '#121622' }]}>
        <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="docBg" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#141927" />
              <Stop offset="1" stopColor="#0D1019" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="120" height="120" fill="url(#docBg)" />
          {item.category === 'audio' ? (
            <>
              <Rect x="16" y="54" width="6" height="22" rx="3" fill={COLORS.pink} opacity="0.5" />
              <Rect x="28" y="40" width="6" height="44" rx="3" fill={COLORS.pink} opacity="0.7" />
              <Rect x="40" y="32" width="6" height="60" rx="3" fill={COLORS.pink} opacity="0.85" />
              <Rect x="52" y="48" width="6" height="32" rx="3" fill={COLORS.pink} opacity="0.6" />
              <Rect x="64" y="36" width="6" height="52" rx="3" fill={COLORS.pink} opacity="0.8" />
              <Rect x="76" y="46" width="6" height="34" rx="3" fill={COLORS.pink} opacity="0.55" />
              <Rect x="88" y="56" width="6" height="18" rx="3" fill={COLORS.pink} opacity="0.4" />
            </>
          ) : (
            <>
              <Rect x="22" y="24" width="76" height="6" rx="3" fill="#2A334A" />
              <Rect x="22" y="38" width="54" height="5" rx="2.5" fill="#222A3E" />
              <Rect x="22" y="84" width="68" height="5" rx="2.5" fill="#1E2536" />
              <Rect x="22" y="96" width="44" height="5" rx="2.5" fill="#1A2030" />
            </>
          )}
        </Svg>
      </View>
    );
  }

  // Visual scenes for photos, screenshots, social ads, videos
  const palettes: Record<string, [string, string, string]> = {
    mountain: ['#0E1D2D', '#1B3A4B', '#10F5A0'],
    sunset: ['#2D142C', '#801336', '#F59E0B'],
    city: ['#14162B', '#282654', '#A78BFA'],
    night: ['#0A0D18', '#171C3A', '#38BDF8'],
    receipt: ['#181611', '#2B2415', '#F59E0B'],
    promo: ['#290F1B', '#4A152C', '#FF4D6D'],
    chat: ['#131C24', '#1D2D3B', '#38BDF8'],
  };

  const [c1, c2, accent] = palettes[variant] || palettes.mountain;

  return (
    <View style={styles.artworkFill}>
      <Svg width="100%" height="100%" viewBox="0 0 160 160" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`grad-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c1} />
            <Stop offset="1" stopColor={c2} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="160" height="160" fill={`url(#grad-${variant})`} />

        {variant === 'mountain' || variant === 'sunset' ? (
          <>
            <Circle cx="118" cy="42" r="20" fill={accent} opacity="0.28" />
            <Circle cx="118" cy="42" r="11" fill={accent} opacity="0.72" />
            <Path d="M0 132 L46 74 L92 118 L124 86 L160 128 L160 160 L0 160 Z" fill="#0B0F17" opacity="0.78" />
            <Path d="M0 144 L64 98 L114 136 L160 112 L160 160 L0 160 Z" fill="#07090E" opacity="0.92" />
          </>
        ) : variant === 'city' || variant === 'night' ? (
          <>
            <Circle cx="36" cy="36" r="18" fill={accent} opacity="0.2" />
            <Rect x="16" y="72" width="24" height="88" fill="#0A0C14" opacity="0.88" />
            <Rect x="46" y="50" width="30" height="110" fill="#0C0F1A" opacity="0.94" />
            <Rect x="82" y="64" width="26" height="96" fill="#0A0C14" opacity="0.88" />
            <Rect x="114" y="42" width="32" height="118" fill="#080A11" opacity="0.95" />
            <Rect x="54" y="62" width="5" height="5" fill={accent} opacity="0.8" />
            <Rect x="64" y="78" width="5" height="5" fill={accent} opacity="0.65" />
            <Rect x="122" y="58" width="6" height="6" fill={accent} opacity="0.85" />
            <Rect x="132" y="82" width="6" height="6" fill={accent} opacity="0.5" />
          </>
        ) : (
          // Screenshot / Promo / Chat card simulation
          <>
            <Rect x="22" y="20" width="116" height="120" rx="12" fill="#0C0E15" opacity="0.84" />
            <Rect x="34" y="34" width="62" height="10" rx="5" fill={accent} opacity="0.8" />
            <Rect x="34" y="54" width="92" height="36" rx="8" fill="#1C2233" />
            <Rect x="34" y="100" width="76" height="7" rx="3.5" fill="#2A3248" />
            <Rect x="34" y="114" width="52" height="7" rx="3.5" fill="#22293C" />
          </>
        )}
      </Svg>

      {size === 'full' && (
        <View style={styles.fullVariantLabel}>
          <Text style={styles.fullVariantText}>{item.sourceFolder}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#10131C',
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  artworkFill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  videoBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(9, 10, 15, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  videoBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  cornerTag: {
    position: 'absolute',
    left: 6,
    top: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  cornerTagText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  docOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  docExt: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  fullVariantLabel: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    backgroundColor: 'rgba(9, 10, 15, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fullVariantText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
});
