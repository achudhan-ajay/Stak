import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Platform, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as MediaLibrary from 'expo-media-library';
import * as SecureStore from 'expo-secure-store';
import * as Sharing from 'expo-sharing';

import {
  AppTab,
  FileCategory,
  MediaItem,
  PendingDelete,
  SortOrder,
  StackGroupBy,
  SwipeFilter,
} from '../types/media';
import { computeStorageBreakdown } from '../utils/grouping';
import { inferCategoryFromMimeAndName as inferCat } from '../utils/formatters';
import { INITIAL_DEMO_ITEMS } from '../utils/sampleData';

const STORAGE_ITEMS_KEY = '@stak/media_items_v1';
const STORAGE_PIN_FALLBACK_KEY = '@stak/vault_pin_hash_v1';
const SECURE_PIN_KEY = 'stak_vault_pin_hash_v1';
const UNDO_WINDOW_MS = 5000;

async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `stak-vault:${pin}`);
}

async function readStoredPinHash(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(STORAGE_PIN_FALLBACK_KEY);
  }
  try {
    return await SecureStore.getItemAsync(SECURE_PIN_KEY);
  } catch {
    return AsyncStorage.getItem(STORAGE_PIN_FALLBACK_KEY);
  }
}

async function writeStoredPinHash(hash: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(STORAGE_PIN_FALLBACK_KEY, hash);
    return;
  }
  try {
    await SecureStore.setItemAsync(SECURE_PIN_KEY, hash);
  } catch {
    await AsyncStorage.setItem(STORAGE_PIN_FALLBACK_KEY, hash);
  }
}

async function safeHaptic(type: 'light' | 'medium' | 'success' | 'warning') {
  if (Platform.OS === 'web') return;
  try {
    if (type === 'light') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (type === 'medium') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (type === 'success') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // ignore on unsupported devices
  }
}

export interface PreviewSession {
  items: MediaItem[];
  index: number;
}

export interface SwipeScope {
  label: string;
  itemIds: string[];
}

interface MediaContextValue {
  items: MediaItem[];
  libraryItems: MediaItem[];
  vaultItems: MediaItem[];
  isReady: boolean;

  // Navigation
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;

  // Library organization
  groupBy: StackGroupBy;
  setGroupBy: (g: StackGroupBy) => void;
  sortOrder: SortOrder;
  toggleSortOrder: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  categoryFilter: FileCategory | 'all';
  setCategoryFilter: (cat: FileCategory | 'all') => void;
  timelineKey: string | null;
  setTimelineKey: (k: string | null) => void;

  // Multiselect (preserves state while previewing!)
  isMultiSelect: boolean;
  selectedIds: string[];
  enterMultiSelectWith: (id: string) => void;
  toggleSelect: (id: string) => void;
  selectBatch: (ids: string[]) => void;
  clearSelection: () => void;

  // Preview Modal
  previewSession: PreviewSession | null;
  openPreview: (items: MediaItem[], index: number) => void;
  setPreviewIndex: (index: number) => void;
  closePreview: () => void;

  // Swipe Clean + 5s Undo
  swipeFilter: SwipeFilter;
  setSwipeFilter: (f: SwipeFilter) => void;
  swipeScope: SwipeScope | null;
  launchSwipeCleanForStack: (label: string, itemIds: string[]) => void;
  clearSwipeScope: () => void;
  pendingDeletes: PendingDelete[];
  softDeleteWithUndo: (ids: string[]) => void;
  undoPendingDelete: (id: string) => void;
  undoAllPendingDeletes: () => void;
  commitPendingDeletesNow: () => void;

  // Bulk & Item Actions
  moveToVault: (ids: string[]) => Promise<void>;
  restoreFromVault: (ids: string[]) => void;
  moveItemsToFolder: (ids: string[], folderName: string) => void;
  shareQueueIds: string[];
  setShareQueueIds: React.Dispatch<React.SetStateAction<string[]>>;
  openQuickShareWith: (ids: string[]) => void;
  triggerNativeShare: (item: MediaItem) => Promise<void>;
  addReceivedItems: (newItems: MediaItem[]) => void;

  // Real Imports & Demo management
  importPhotosFromPicker: () => Promise<number>;
  importDocumentsFromPicker: () => Promise<number>;
  scanDeviceMediaLibrary: () => Promise<number>;
  resetDemoLibrary: () => void;
  clearDemoItems: () => void;

  // Vault Security
  hasVaultPin: boolean;
  isVaultUnlocked: boolean;
  biometricsAvailable: boolean;
  setupVaultPin: (pin: string) => Promise<void>;
  unlockVaultWithPin: (pin: string) => Promise<boolean>;
  unlockVaultWithBiometrics: () => Promise<boolean>;
  lockVault: () => void;

  // Storage Stats
  storageStats: ReturnType<typeof computeStorageBreakdown>;
}

const MediaContext = createContext<MediaContextValue | null>(null);

export function MediaProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<MediaItem[]>(INITIAL_DEMO_ITEMS);
  const [isReady, setIsReady] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('library');
  const [groupBy, setGroupBy] = useState<StackGroupBy>('timeline');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [timelineKey, setTimelineKey] = useState<string | null>(null);

  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewSession, setPreviewSession] = useState<PreviewSession | null>(null);

  const [swipeFilter, setSwipeFilter] = useState<SwipeFilter>('all');
  const [swipeScope, setSwipeScope] = useState<SwipeScope | null>(null);
  const [pendingDeletes, setPendingDeletes] = useState<PendingDelete[]>([]);

  const [shareQueueIds, setShareQueueIds] = useState<string[]>([]);

  const [hasVaultPin, setHasVaultPin] = useState(false);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);

  const itemsRef = useRef<MediaItem[]>(items);
  itemsRef.current = items;

  // Load persisted items & vault PIN status
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [rawItems, pinHash, hasHardware, isEnrolled] = await Promise.all([
          AsyncStorage.getItem(STORAGE_ITEMS_KEY),
          readStoredPinHash(),
          Platform.OS !== 'web' ? LocalAuthentication.hasHardwareAsync() : Promise.resolve(false),
          Platform.OS !== 'web' ? LocalAuthentication.isEnrolledAsync() : Promise.resolve(false),
        ]);

        if (!mounted) return;
        if (rawItems) {
          const parsed: MediaItem[] = JSON.parse(rawItems);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setItems(parsed.filter((i) => !i.isDeleted));
          }
        }
        setHasVaultPin(Boolean(pinHash));
        setBiometricsAvailable(Boolean(hasHardware && isEnrolled));
      } catch {
        // fallback to demo items
      } finally {
        if (mounted) setIsReady(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Persist items when updated
  useEffect(() => {
    if (!isReady) return;
    AsyncStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items)).catch(() => {});
  }, [items, isReady]);

  // Auto-lock Vault when app goes to background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        setIsVaultUnlocked(false);
      }
    });
    return () => sub.remove();
  }, []);

  // Permanently finalize any expired 5-second undo items
  const finalizeDeletedIds = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const toDelete = itemsRef.current.filter((i) => idSet.has(i.id));

    setItems((prev) => prev.filter((i) => !idSet.has(i.id)));

    // Clean up local vault sandbox copies if any
    if (Platform.OS !== 'web') {
      for (const item of toDelete) {
        if (item.uri && FileSystem.documentDirectory && item.uri.startsWith(FileSystem.documentDirectory)) {
          FileSystem.deleteAsync(item.uri, { idempotent: true }).catch(() => {});
        }
      }
    }
  }, []);

  // Timer loop for 5-second undo expiration
  useEffect(() => {
    if (pendingDeletes.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      const expiredIds: string[] = [];
      setPendingDeletes((prev) => {
        const remaining: PendingDelete[] = [];
        for (const entry of prev) {
          if (entry.expiresAt <= now) {
            expiredIds.push(entry.item.id);
          } else {
            remaining.push(entry);
          }
        }
        return remaining;
      });
      if (expiredIds.length > 0) {
        finalizeDeletedIds(expiredIds);
      }
    }, 150);

    return () => clearInterval(timer);
  }, [pendingDeletes.length, finalizeDeletedIds]);

  const libraryItems = useMemo(
    () => items.filter((i) => !i.isVaulted && !i.isDeleted),
    [items]
  );

  const vaultItems = useMemo(
    () => items.filter((i) => i.isVaulted && !i.isDeleted),
    [items]
  );

  const storageStats = useMemo(() => computeStorageBreakdown(items), [items]);

  const toggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  }, []);

  // Multiselect helpers
  const enterMultiSelectWith = useCallback((id: string) => {
    safeHaptic('medium');
    setIsMultiSelect(true);
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const toggleSelect = useCallback((id: string) => {
    safeHaptic('light');
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (next.length === 0) {
        setIsMultiSelect(false);
      } else {
        setIsMultiSelect(true);
      }
      return next;
    });
  }, []);

  const selectBatch = useCallback((ids: string[]) => {
    safeHaptic('light');
    setIsMultiSelect(true);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
  }, []);

  const clearSelection = useCallback(() => {
    setIsMultiSelect(false);
    setSelectedIds([]);
  }, []);

  // Preview helpers (does NOT clear multiselect!)
  const openPreview = useCallback((previewItems: MediaItem[], index: number) => {
    setPreviewSession({ items: previewItems, index });
  }, []);

  const setPreviewIndex = useCallback((index: number) => {
    setPreviewSession((prev) => {
      if (!prev) return null;
      const clamped = Math.max(0, Math.min(index, prev.items.length - 1));
      return { ...prev, index: clamped };
    });
  }, []);

  const closePreview = useCallback(() => {
    setPreviewSession(null);
  }, []);

  // 5-Second Soft Delete & Undo
  const softDeleteWithUndo = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    safeHaptic('warning');
    const idSet = new Set(ids);
    const now = Date.now();
    const targetItems = itemsRef.current.filter((i) => idSet.has(i.id));

    setItems((prev) =>
      prev.map((i) => (idSet.has(i.id) ? { ...i, isDeleted: true } : i))
    );

    setPendingDeletes((prev) => [
      ...prev.filter((p) => !idSet.has(p.item.id)),
      ...targetItems.map((item) => ({
        item,
        deletedAt: now,
        expiresAt: now + UNDO_WINDOW_MS,
      })),
    ]);

    setSelectedIds((prev) => {
      const next = prev.filter((id) => !idSet.has(id));
      if (next.length === 0) setIsMultiSelect(false);
      return next;
    });
  }, []);

  const undoPendingDelete = useCallback((id: string) => {
    safeHaptic('success');
    setPendingDeletes((prev) => prev.filter((p) => p.item.id !== id));
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, isDeleted: false } : i))
    );
  }, []);

  const undoAllPendingDeletes = useCallback(() => {
    safeHaptic('success');
    setPendingDeletes((prev) => {
      const restoreSet = new Set(prev.map((p) => p.item.id));
      setItems((curr) =>
        curr.map((i) => (restoreSet.has(i.id) ? { ...i, isDeleted: false } : i))
      );
      return [];
    });
  }, []);

  const commitPendingDeletesNow = useCallback(() => {
    setPendingDeletes((prev) => {
      const ids = prev.map((p) => p.item.id);
      if (ids.length > 0) finalizeDeletedIds(ids);
      return [];
    });
  }, [finalizeDeletedIds]);

  // Scoped Swipe Clean
  const launchSwipeCleanForStack = useCallback((label: string, itemIds: string[]) => {
    setSwipeScope({ label, itemIds });
    setActiveTab('clean');
  }, []);

  const clearSwipeScope = useCallback(() => {
    setSwipeScope(null);
  }, []);

  // Vault Operations
  const moveToVault = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    safeHaptic('success');
    const idSet = new Set(ids);

    // On native, copy imported local files into private app vault directory
    const updatedUris = new Map<string, string>();
    if (Platform.OS !== 'web' && FileSystem.documentDirectory) {
      const vaultDir = `${FileSystem.documentDirectory}vault/`;
      await FileSystem.makeDirectoryAsync(vaultDir, { intermediates: true }).catch(() => {});

      for (const item of itemsRef.current) {
        if (idSet.has(item.id) && item.uri && !item.uri.startsWith(vaultDir)) {
          try {
            const safeName = `${item.id}_${item.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const dest = `${vaultDir}${safeName}`;
            await FileSystem.copyAsync({ from: item.uri, to: dest });
            updatedUris.set(item.id, dest);
          } catch {
            // keep existing uri if copy is unsupported
          }
        }
      }
    }

    setItems((prev) =>
      prev.map((i) =>
        idSet.has(i.id)
          ? { ...i, isVaulted: true, uri: updatedUris.get(i.id) || i.uri }
          : i
      )
    );
    setSelectedIds((prev) => {
      const next = prev.filter((id) => !idSet.has(id));
      if (next.length === 0) setIsMultiSelect(false);
      return next;
    });
  }, []);

  const restoreFromVault = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    safeHaptic('success');
    const idSet = new Set(ids);
    setItems((prev) =>
      prev.map((i) => (idSet.has(i.id) ? { ...i, isVaulted: false } : i))
    );
  }, []);

  const moveItemsToFolder = useCallback((ids: string[], folderName: string) => {
    const clean = folderName.trim();
    if (!clean || ids.length === 0) return;
    safeHaptic('success');
    const idSet = new Set(ids);
    setItems((prev) =>
      prev.map((i) =>
        idSet.has(i.id) ? { ...i, sourceFolder: clean, stackLabel: clean } : i
      )
    );
    clearSelection();
  }, [clearSelection]);

  // Quick Share
  const openQuickShareWith = useCallback((ids: string[]) => {
    setShareQueueIds(ids);
    clearSelection();
    setActiveTab('share');
  }, [clearSelection]);

  const triggerNativeShare = useCallback(async (item: MediaItem) => {
    try {
      if (item.uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(item.uri, {
          mimeType: item.mimeType,
          dialogTitle: `Share ${item.name}`,
        });
        return;
      }
      await Share.share({
        title: item.name,
        message: `Shared via Stak: ${item.name} (${item.sourceFolder})`,
      });
    } catch {
      Alert.alert('Share cancelled', 'Unable to open native share sheet for this item.');
    }
  }, []);

  const addReceivedItems = useCallback((newItems: MediaItem[]) => {
    safeHaptic('success');
    setItems((prev) => [...newItems, ...prev]);
  }, []);

  // Real device imports
  const importPhotosFromPicker = useCallback(async (): Promise<number> => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted && Platform.OS !== 'web') {
        Alert.alert('Permission needed', 'Allow photo library access to import images and videos.');
        return 0;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return 0;

      const imported: MediaItem[] = await Promise.all(
        res.assets.map(async (asset, idx) => {
          let sizeBytes = asset.fileSize || 0;
          if (!sizeBytes && asset.uri && Platform.OS !== 'web') {
            const info = await FileSystem.getInfoAsync(asset.uri).catch(() => null);
            if (info && info.exists && 'size' in info && typeof info.size === 'number') {
              sizeBytes = info.size;
            }
          }
          if (!sizeBytes) {
            sizeBytes = asset.type === 'video' ? 18 * 1024 * 1024 : 2.6 * 1024 * 1024;
          }
          const name = asset.fileName || `Imported_${Date.now()}_${idx + 1}.${asset.type === 'video' ? 'mp4' : 'jpg'}`;
          const mimeType = asset.mimeType || (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
          const category = inferCat(mimeType, name, 'Imported');
          return {
            id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            name,
            category,
            mimeType,
            sizeBytes,
            createdAt: Date.now() - idx * 1000,
            width: asset.width,
            height: asset.height,
            durationSec: asset.duration ? Math.round(asset.duration / 1000) : undefined,
            sourceFolder: category === 'screenshot' ? 'Screenshots' : 'Imported Media',
            uri: asset.uri,
            assetId: asset.assetId || undefined,
            isVaulted: false,
            isDemo: false,
          };
        })
      );

      safeHaptic('success');
      setItems((prev) => [...imported, ...prev]);
      return imported.length;
    } catch {
      return 0;
    }
  }, []);

  const importDocumentsFromPicker = useCallback(async (): Promise<number> => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets || res.assets.length === 0) return 0;

      const imported: MediaItem[] = res.assets.map((asset, idx) => {
        const mimeType = asset.mimeType || 'application/octet-stream';
        const category = inferCat(mimeType, asset.name, 'Documents');
        return {
          id: `doc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: asset.name,
          category,
          mimeType,
          sizeBytes: asset.size || 512 * 1024,
          createdAt: Date.now() - idx * 1000,
          sourceFolder: 'Files & Docs',
          uri: asset.uri,
          isVaulted: false,
          isDemo: false,
        };
      });

      safeHaptic('success');
      setItems((prev) => [...imported, ...prev]);
      return imported.length;
    } catch {
      return 0;
    }
  }, []);

  const scanDeviceMediaLibrary = useCallback(async (): Promise<number> => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Mobile Device Scan',
        'Full camera roll scanning uses native Android/iOS MediaLibrary. Use "Pick Photos" or "Pick Files" on web!'
      );
      return 0;
    }
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission required', 'Grant media access to stack your device photos by year & timeline.');
        return 0;
      }
      const page = await MediaLibrary.getAssetsAsync({
        first: 60,
        mediaType: ['photo', 'video'],
        sortBy: [MediaLibrary.SortBy.creationTime],
      });

      const existingAssetIds = new Set(itemsRef.current.map((i) => i.assetId).filter(Boolean));
      const freshAssets = page.assets.filter((a) => !existingAssetIds.has(a.id));

      const imported: MediaItem[] = await Promise.all(
        freshAssets.map(async (asset) => {
          const info = await MediaLibrary.getAssetInfoAsync(asset).catch(() => null);
          const localUri = info?.localUri || asset.uri;
          let sizeBytes = 0;
          if (localUri) {
            const fsInfo = await FileSystem.getInfoAsync(localUri).catch(() => null);
            if (fsInfo && fsInfo.exists && 'size' in fsInfo && typeof fsInfo.size === 'number') {
              sizeBytes = fsInfo.size;
            }
          }
          if (!sizeBytes) {
            sizeBytes = asset.mediaType === 'video' ? 24 * 1024 * 1024 : 3.2 * 1024 * 1024;
          }
          const mimeType = asset.mediaType === 'video' ? 'video/mp4' : 'image/jpeg';
          const category = inferCat(mimeType, asset.filename, '');
          return {
            id: `ml-${asset.id}`,
            name: asset.filename,
            category,
            mimeType,
            sizeBytes,
            createdAt: asset.creationTime || Date.now(),
            width: asset.width,
            height: asset.height,
            durationSec: asset.duration ? Math.round(asset.duration) : undefined,
            sourceFolder: category === 'screenshot' ? 'Screenshots' : 'Camera Roll',
            uri: localUri,
            assetId: asset.id,
            isVaulted: false,
            isDemo: false,
          };
        })
      );

      if (imported.length > 0) {
        safeHaptic('success');
        setItems((prev) => [...imported, ...prev]);
      }
      return imported.length;
    } catch {
      return 0;
    }
  }, []);

  const resetDemoLibrary = useCallback(() => {
    setItems(INITIAL_DEMO_ITEMS);
    clearSelection();
  }, [clearSelection]);

  const clearDemoItems = useCallback(() => {
    setItems((prev) => prev.filter((i) => !i.isDemo));
    clearSelection();
  }, [clearSelection]);

  // Vault security
  const setupVaultPin = useCallback(async (pin: string) => {
    const hashed = await hashPin(pin);
    await writeStoredPinHash(hashed);
    setHasVaultPin(true);
    setIsVaultUnlocked(true);
    safeHaptic('success');
  }, []);

  const unlockVaultWithPin = useCallback(async (pin: string): Promise<boolean> => {
    const stored = await readStoredPinHash();
    if (!stored) return false;
    const hashed = await hashPin(pin);
    if (hashed === stored) {
      setIsVaultUnlocked(true);
      safeHaptic('success');
      return true;
    }
    safeHaptic('warning');
    return false;
  }, []);

  const unlockVaultWithBiometrics = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    try {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Stak Private Vault',
        cancelLabel: 'Use PIN',
      });
      if (res.success) {
        setIsVaultUnlocked(true);
        safeHaptic('success');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const lockVault = useCallback(() => {
    setIsVaultUnlocked(false);
  }, []);

  const value: MediaContextValue = {
    items,
    libraryItems,
    vaultItems,
    isReady,
    activeTab,
    setActiveTab,
    groupBy,
    setGroupBy,
    sortOrder,
    toggleSortOrder,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    timelineKey,
    setTimelineKey,
    isMultiSelect,
    selectedIds,
    enterMultiSelectWith,
    toggleSelect,
    selectBatch,
    clearSelection,
    previewSession,
    openPreview,
    setPreviewIndex,
    closePreview,
    swipeFilter,
    setSwipeFilter,
    swipeScope,
    launchSwipeCleanForStack,
    clearSwipeScope,
    pendingDeletes,
    softDeleteWithUndo,
    undoPendingDelete,
    undoAllPendingDeletes,
    commitPendingDeletesNow,
    moveToVault,
    restoreFromVault,
    moveItemsToFolder,
    shareQueueIds,
    setShareQueueIds,
    openQuickShareWith,
    triggerNativeShare,
    addReceivedItems,
    importPhotosFromPicker,
    importDocumentsFromPicker,
    scanDeviceMediaLibrary,
    resetDemoLibrary,
    clearDemoItems,
    hasVaultPin,
    isVaultUnlocked,
    biometricsAvailable,
    setupVaultPin,
    unlockVaultWithPin,
    unlockVaultWithBiometrics,
    lockVault,
    storageStats,
  };

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
}

export function useMedia() {
  const ctx = useContext(MediaContext);
  if (!ctx) throw new Error('useMedia must be used within MediaProvider');
  return ctx;
}
