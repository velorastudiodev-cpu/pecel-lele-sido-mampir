'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { playScanBeep } from '@/lib/sound';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScan: (decodedText: string) => void;
}

export function QrScannerModal({ open, onClose, onScan }: QrScannerModalProps) {
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [statusMsg, setStatusMsg] = useState('Menyalakan kamera belakang...');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const onScanRef = useRef(onScan);
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    let stopped = false;
    let scanner: { stop: () => Promise<void>; clear: () => void } | null = null;

    import('html5-qrcode')
      .then(async ({ Html5Qrcode }) => {
        if (stopped) return;
        const instance = new Html5Qrcode(containerId);
        scanner = instance;
        try {
          await instance.start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (decodedText) => {
              playScanBeep();
              onScanRef.current(decodedText.trim());
              onClose();
            },
            () => undefined
          );
          if (!stopped) {
            setCameraError(null);
            setStatusMsg('Arahkan kamera ke QR Member (SMK-XXXX) atau Barcode Klaim (MK-XXXX).');
          }
        } catch {
          if (!stopped) {
            setCameraError(
              'Kamera tidak dapat dibuka atau izin kamera ditolak. Tutup jendela ini lalu ketik Nomor HP atau kode klaim secara manual.'
            );
          }
        }
      })
      .catch(() => {
        if (!stopped) {
          setCameraError('Modul pemindai kamera tidak tersedia di browser ini.');
        }
      });

    return () => {
      stopped = true;
      window.removeEventListener('keydown', onKeyDown);
      if (scanner) {
        const s = scanner;
        s.stop()
          .catch(() => undefined)
          .finally(() => {
            try {
              s.clear();
            } catch {
              // Ignore cleanup errors
            }
          });
      }
    };
  }, [open, containerId, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-5 text-ink">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal text-white">
              <Camera className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 id="qr-scanner-title" className="font-display text-lg font-bold text-ink">
                Scan QR Member / Klaim
              </h2>
              <p className="text-xs text-ink-muted">Otomatis mengenali kode SMK dan MK</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kamera scanner"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-warm hover:text-ink"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-charcoal">
          <div id={containerId} className="min-h-[260px] w-full" />
        </div>

        {cameraError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-error/30 bg-[#FEF2F2] p-3 text-xs font-semibold leading-relaxed text-error"
          >
            {cameraError}
          </div>
        ) : (
          <p className="mt-3 text-center text-xs text-ink-muted">{statusMsg}</p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-bg px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-warm"
        >
          Ketik Manual Saja
        </button>
      </div>
    </div>
  );
}
