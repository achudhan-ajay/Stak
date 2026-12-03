import React, { useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Flame, Layers, Lock, Zap } from 'lucide-react-native';

import { MultiSelectDock } from './src/components/MultiSelectDock';
import { PreviewModal } from './src/components/PreviewModal';
import { UndoToast } from './src/components/UndoToast';
import { MediaProvider, useMedia } from './src/context/MediaContext';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { QuickShareScreen } from './src/screens/QuickShareScreen';
import { SwipeCleanScreen } from './src/screens/SwipeCleanScreen';
import { VaultScreen } from './src/screens/VaultScreen';
import { COLORS, RADIUS } from './src/theme/tokens';
import { AppTab } from './src/types/media';

function AppShell() {
  const {
    activeTab,
    setActiveTab,
    libraryItems,
    vaultItems,
    selectedIds,
    clearSelection,
    previewSession,
    setPreviewIndex,
    closePreview,
    isMultiSelect,
    toggleSelect,
    pendingDeletes,
    softDeleteWithUndo,
    undoPendingDelete,
    undoAllPendingDeletes,
    moveToVault,
    restoreFromVault,
    moveItemsToFolder,
    openQuickShareWith,
    triggerNativeShare,
    storageStats,
  } = useMedia();

  const selectedItems = useMemo(() => {
    const set = new Set(selectedIds);
    return libraryItems.filter((i) => set.has(i.id));
  }, [libraryItems, selectedIds]);

  const tabs: {
    key: AppTab;
    label: string;
    icon: (active: boolean) => React.ReactNode;
    badge?: number;
    accent: string;
  }[] = [
    {
      key: 'library',
      label: 'Stacks',
      accent: COLORS.emerald,
      icon: (active) => (
        <Layers size={19} color={active ? COLORS.emerald : COLORS.textSecondary} />
      ),
    },
    {
      key: 'clean',
      label: 'Clean',
      accent: COLORS.amber,
      badge: storageStats.clutterCount > 0 ? storageStats.clutterCount : undefined,
      icon: (active) => (
        <Flame size={19} color={active ? COLORS.amber : COLORS.textSecondary} />
      ),
    },
    {
      key: 'share',
      label: 'Share',
      accent: COLORS.cyan,
      icon: (active) => (
        <Zap size={19} color={active ? COLORS.cyan : COLORS.textSecondary} />
      ),
    },
    {
      key: 'vault',
      label: 'Vault',
      accent: COLORS.indigo,
      badge: vaultItems.length > 0 ? vaultItems.length : undefined,
      icon: (active) => (
        <Lock size={19} color={active ? COLORS.indigo : COLORS.textSecondary} />
      ),
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="light" backgroundColor={COLORS.bg} />

      <View style={styles.main}>
        {activeTab === 'library' && <LibraryScreen />}
        {activeTab === 'clean' && <SwipeCleanScreen />}
        {activeTab === 'share' && <QuickShareScreen />}
        {activeTab === 'vault' && <VaultScreen />}
      </View>

      {/* Global 5-second Undo Delete Toast */}
      <UndoToast
        pendingDeletes={pendingDeletes}
        onUndoSingle={undoPendingDelete}
        onUndoAll={undoAllPendingDeletes}
      />

      {/* Bulk Action Dock during Multiselect */}
      {activeTab === 'library' && (
        <MultiSelectDock
          selectedItems={selectedItems}
          onClear={clearSelection}
          onShare={() => openQuickShareWith(selectedIds)}
          onMoveToFolder={(folder) => moveItemsToFolder(selectedIds, folder)}
          onVault={() => moveToVault(selectedIds)}
          onDelete={() => softDeleteWithUndo(selectedIds)}
        />
      )}

      {/* Floating Obsidian Glass Bottom Navigation */}
      <View style={styles.tabBarOuter}>
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabItem, active && styles.tabItemActive]}
                activeOpacity={0.8}
              >
                <View style={styles.iconWrap}>
                  {tab.icon(active)}
                  {tab.badge !== undefined && (
                    <View style={[styles.badge, { backgroundColor: tab.accent }]}>
                      <Text style={styles.badgeText}>
                        {tab.badge > 99 ? '99+' : tab.badge}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.tabLabel,
                    active && { color: tab.accent, fontWeight: '800' },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Full-Screen Preview Modal (preserves Multiselect state!) */}
      <PreviewModal
        visible={Boolean(previewSession)}
        items={previewSession?.items || []}
        index={previewSession?.index || 0}
        isMultiSelect={isMultiSelect}
        selectedIds={selectedIds}
        onClose={closePreview}
        onChangeIndex={setPreviewIndex}
        onToggleSelect={toggleSelect}
        onShare={(item) => {
          if (item.uri) {
            triggerNativeShare(item);
          } else {
            closePreview();
            openQuickShareWith([item.id]);
          }
        }}
        onVaultToggle={(item) => {
          if (item.isVaulted) {
            restoreFromVault([item.id]);
          } else {
            moveToVault([item.id]);
            closePreview();
          }
        }}
        onDelete={(item) => softDeleteWithUndo([item.id])}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MediaProvider>
        <AppShell />
      </MediaProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  main: {
    flex: 1,
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
  },
  tabBarOuter: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    backgroundColor: COLORS.surfaceGlass,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: 6,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    gap: 3,
  },
  tabItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: COLORS.bg,
    fontSize: 9,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  tabLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
});
