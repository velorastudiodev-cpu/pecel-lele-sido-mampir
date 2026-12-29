'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { toast } from 'sonner';
import { SPRING_SHEET } from '@/components/ui/MotionPrimitives';

function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getStandaloneSnapshot() {
  return window.matchMedia('(display-mode: standalone)').matches;
}

function getStandaloneServerSnapshot() {
  return false;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaContextValue {
  canInstallNatively: boolean;
  isInstalled: boolean;
  triggerInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canInstallNatively: false,
  isInstalled: false,
  triggerInstall: async () => undefined,
});

export function usePwaInstall() {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getStandaloneServerSnapshot
  );
  const [installedDuringSession, setInstalledDuringSession] = useState(false);
  const isInstalled = isStandalone || installedDuringSession;
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalledDuringSession(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
      toast.success('Aplikasi Sido Mampir berhasil dipasang di layar utama.');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) {
      toast.success('Aplikasi Sido Mampir sudah terpasang di perangkat ini.');
      return;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }

    setShowGuideModal(true);
  }, [deferredPrompt, isInstalled]);

  return (
    <PwaContext.Provider
      value={{
        canInstallNatively: Boolean(deferredPrompt),
        isInstalled,
        triggerInstall,
      }}
    >
      {children}

      <AnimatePresence>
        {showGuideModal ? (
          <motion.div
            key="pwa-guide-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-charcoal/55 p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuideModal(false);
            }}
          >
            <motion.div
              key="pwa-guide-card"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={SPRING_SHEET}
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-warm text-accent">
                    <Smartphone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="pwa-guide-title" className="font-display text-lg font-bold text-ink">
                      Pasang Aplikasi di HP
                    </h2>
                    <p className="text-xs text-ink-muted">Akses menu dan poin sekali ketuk</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Tutup panduan pasang aplikasi"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-ink-muted">
                <div className="rounded-xl border border-border bg-bg p-3.5">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <Download className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    Android (Google Chrome)
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Ketuk menu titik tiga di pojok kanan atas browser, lalu pilih{' '}
                    <strong className="text-ink">Tambahkan ke layar utama</strong> atau{' '}
                    <strong className="text-ink">Instal aplikasi</strong>.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-bg p-3.5">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <Share className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    iPhone / iPad (Safari)
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Ketuk tombol <strong className="text-ink">Bagikan (Share)</strong> di bawah layar,
                    lalu pilih <strong className="text-ink">Tambah ke Layar Utama</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="mt-5 flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </PwaContext.Provider>
  );
}
