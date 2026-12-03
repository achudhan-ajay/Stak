# Stak — Smart Gallery, Swipe Cleaner & Private Vault

An **Obsidian Dark Studio** mobile gallery, file manager, and storage organizer built with **React Native & Expo (TypeScript)**.

## Key Features

- **Smart Stacking & Timeline Finder (`src/screens/LibraryScreen.tsx`, `src/utils/grouping.ts`)**
  - Group and stack files dynamically by **Dates (Month/Year)**, **Year**, **Size Tier**, **Alphabet (A–Z)**, or **File Type** with ascending/descending flip.
  - **Timeline Jump Rail** (`src/components/TimelineRail.tsx`) + live search to jump straight to any year, month, folder, or file type.
  - Import real photos, videos, and documents directly from your device (`expo-image-picker`, `expo-media-library`, `expo-document-picker`).

- **Horizontal Storage Breakdown Bar (`src/components/StorageBreakdownBar.tsx`)**
  - Interactive stacked horizontal storage bar displaying space occupied by **Videos**, **Photos**, **Screenshots**, **Social & Ads**, **Documents**, **Audio**, and **Private Vault**.
  - Tap any segment or legend pill to filter your library, or launch **Swipe Clean** directly on screenshots & ad clutter.

- **Multiselect + Single-Photo Preview (`src/components/MediaTile.tsx`, `src/components/PreviewModal.tsx`, `src/components/MultiSelectDock.tsx`)**
  - Long-press (or tap **Select**) to enter multiselect mode.
  - Tap the **Eye icon** on any tile to inspect that photo/file full-screen, step Prev/Next, and toggle its selection **without losing your bulk selection**.
  - Bulk **Quick Share**, **Move** to custom stacks/folders, **Hide in Vault**, or **Delete**.

- **Tinder-Method Swipe Clean + 5-Second Undo (`src/screens/SwipeCleanScreen.tsx`, `src/components/UndoToast.tsx`)**
  - **Swipe Right** to keep and advance to the next item.
  - **Swipe Left** to delete with a **5-second live countdown Undo toast** before permanent removal.
  - **Swipe Up** to move directly into your Private Vault.
  - Filter by `Screenshots & Ads`, `Large (5MB+)`, `All Items`, or launch Swipe Clean scoped to any specific stack.

- **QuickBeam Fast Sharing (`src/screens/QuickShareScreen.tsx`)**
  - **OS Quick Share / AirDrop** native sheet integration (`expo-sharing`).
  - **Nearby Radar & QR Pairing** UI (`src/components/QrMatrix.tsx`) for high-speed P2P Send/Receive sessions.

- **PIN & Biometric Private Vault (`src/screens/VaultScreen.tsx`)**
  - 4-digit PIN (SHA-256 hashed via `expo-crypto` and saved in `expo-secure-store`) + Face ID / Fingerprint unlock (`expo-local-authentication`).
  - Automatically locks when backgrounded and hides vaulted items from Library, Timeline, and Swipe Clean.

## Running Locally

```bash
npm install
npx expo start
```

- Press `i` for iOS Simulator, `a` for Android Emulator, `w` for Web preview, or scan the QR code with **Expo Go**.
- Run TypeScript check: `npm run typecheck`
