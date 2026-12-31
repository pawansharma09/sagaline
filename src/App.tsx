import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { MessageSquareText } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useMatch,
} from 'react-router-dom';
import { HashRestoreBanner } from './components/HashRestoreBanner';
import { Header } from './components/Header';
import { getUniverseBySlug } from './data/registry';
import {
  applyBackupPayload,
  clearBackupHash,
  parseBackupFromHash,
} from './lib/backup';
import { hexToRgba } from './lib/format';
import { readAllUniverseCounts } from './lib/storage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import type { ProgressBackupPayload } from './types/universe';

const UniversePage = lazy(() =>
  import('./pages/UniversePage').then((mod) => ({ default: mod.UniversePage }))
);
const BackupModal = lazy(() =>
  import('./components/BackupModal').then((mod) => ({ default: mod.BackupModal }))
);
const ChatDrawer = lazy(() =>
  import('./components/ChatDrawer').then((mod) => ({ default: mod.ChatDrawer }))
);

function RouteSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-12 sm:px-6 lg:px-8" aria-label="Loading page">
      <div className="h-36 animate-pulse rounded-2xl border border-white/[0.06] bg-surface/70" />
      <div className="h-12 animate-pulse rounded-xl bg-surface/60" />
      <div className="h-24 animate-pulse rounded-2xl bg-surface/50" />
      <div className="h-24 animate-pulse rounded-2xl bg-surface/50" />
    </div>
  );
}

function AppShell() {
  const universeMatch = useMatch('/universe/:slug');
  const activeUniverse = getUniverseBySlug(universeMatch?.params.slug);

  const [backupOpen, setBackupOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [progressRevision, setProgressRevision] = useState(0);
  const [externalRevision, setExternalRevision] = useState(0);
  const [hashBackup, setHashBackup] = useState<ProgressBackupPayload | null>(
    null
  );

  const bumpProgress = useCallback(() => {
    setProgressRevision((rev) => rev + 1);
  }, []);

  const bumpExternalProgress = useCallback(() => {
    setProgressRevision((rev) => rev + 1);
    setExternalRevision((rev) => rev + 1);
  }, []);

  // Detect shareable progress backup in URL hash on initial arrival.
  useEffect(() => {
    let active = true;
    const inspectHash = async () => {
      if (!window.location.hash.startsWith('#backup=')) return;
      const parsed = await parseBackupFromHash(window.location.hash);
      if (!active) return;
      if (parsed) {
        setHashBackup(parsed);
      } else {
        clearBackupHash();
      }
    };

    void inspectHash();
    window.addEventListener('hashchange', inspectHash);
    return () => {
      active = false;
      window.removeEventListener('hashchange', inspectHash);
    };
  }, []);

  // Keep open tabs in sync when progress changes in another tab.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith('sagaline:universe:')) {
        bumpExternalProgress();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [bumpExternalProgress]);

  const totalWatched = useMemo(() => {
    void progressRevision;
    const counts = readAllUniverseCounts();
    return Object.values(counts).reduce((sum, count) => sum + count, 0);
  }, [progressRevision]);

  const handleApplyHashBackup = (mode: 'merge' | 'replace') => {
    if (!hashBackup) return;
    applyBackupPayload(hashBackup, mode);
    clearBackupHash();
    setHashBackup(null);
    bumpExternalProgress();
  };

  const handleDismissHashBackup = () => {
    clearBackupHash();
    setHashBackup(null);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-obsidian text-ink">
      <Header
        onOpenBackup={() => setBackupOpen(true)}
        showBack={Boolean(universeMatch)}
        totalWatched={totalWatched}
      />

      <Routes>
        <Route
          path="/"
          element={<HomePage progressRevision={progressRevision} />}
        />
        <Route
          path="/universe/:slug"
          element={
            <Suspense fallback={<RouteSkeleton />}>
              <UniversePage
                externalRevision={externalRevision}
                onProgressMutated={bumpProgress}
              />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {backupOpen && (
        <Suspense fallback={null}>
          <BackupModal
            open={backupOpen}
            onClose={() => setBackupOpen(false)}
            onProgressChanged={bumpExternalProgress}
            activeUniverse={activeUniverse}
            totalWatched={totalWatched}
          />
        </Suspense>
      )}

      {hashBackup && (
        <HashRestoreBanner
          payload={hashBackup}
          onApply={handleApplyHashBackup}
          onDismiss={handleDismissHashBackup}
        />
      )}

      {/* Floating AI Movie & Series Guide launcher */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Open Movie and Series Guide"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-[52px] items-center gap-2 rounded-full border border-white/15 bg-surface-raised/95 px-4 text-xs font-semibold text-ink shadow-cinematic backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:right-6 sm:px-5 sm:text-sm"
          style={{
            boxShadow: `0 16px 38px -12px rgba(0,0,0,0.85), 0 0 24px -10px ${hexToRgba(activeUniverse?.accentColor ?? '#FBBF24', 0.55)}`,
          }}
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full"
            style={{
              backgroundColor: hexToRgba(activeUniverse?.accentColor ?? '#FBBF24', 0.18),
              color: activeUniverse?.accentColor ?? '#FBBF24',
            }}
          >
            <MessageSquareText className="h-4 w-4" />
          </span>
          <span>Ask Guide</span>
        </button>
      )}

      {chatOpen && (
        <Suspense fallback={null}>
          <ChatDrawer
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            activeUniverseName={activeUniverse?.name}
            accentColor={activeUniverse?.accentColor ?? '#FBBF24'}
          />
        </Suspense>
      )}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
      <Analytics />
      <SpeedInsights />
    </BrowserRouter>
  );
}

export default App;
