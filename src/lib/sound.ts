'use client';

let sharedAudioCtx: AudioContext | null = null;

export type BellVolumeLevel = 0.55 | 0.8 | 1;

export interface SystemNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}

interface AndroidNotificationOptions extends NotificationOptions {
  renotify?: boolean;
  vibrate?: number[];
}

export function clampBellVolume(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0.15, value));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export function unlockOrderAudio(): void {
  getAudioContext();
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestOrderNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (window.Notification.permission !== 'default') {
    return window.Notification.permission;
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

// Routes through Android's native Notification/Ringtone channel so the phone's ringtone slider controls loudness.
export async function showOrderSystemNotification(
  payload: SystemNotificationPayload
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (window.Notification.permission !== 'granted') return false;

  const options: AndroidNotificationOptions = {
    body: payload.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: payload.tag ?? `sido-mampir-order-${Date.now()}`,
    renotify: true,
    silent: false,
    requireInteraction: true,
    vibrate: [280, 100, 280, 100, 420],
    data: { url: payload.url ?? '/admin/pesanan' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const existing = await navigator.serviceWorker.getRegistration();
      const reg = existing?.active
        ? existing
        : await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2000)),
          ]);
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(payload.title, options);
        return true;
      }
    }

    // Fallback for desktop browsers when service worker is not yet controlling the page
    new window.Notification(payload.title, options);
    return true;
  } catch {
    return false;
  }
}

// High-projection double-burst kitchen service bell using compressor + bright harmonics so it cuts through frying noise.
export function playOrderBell(volume = 1): boolean {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([260, 90, 260, 90, 380]);
    } catch {
      // Ignore vibration block on restricted devices
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    const level = clampBellVolume(volume);
    const now = ctx.currentTime + 0.01;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, now);
    compressor.knee.setValueAtTime(6, now);
    compressor.ratio.setValueAtTime(12, now);
    compressor.attack.setValueAtTime(0.002, now);
    compressor.release.setValueAtTime(0.12, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(level * 1.45, now);

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // Two bright rising 3-note bursts in the 1.4kHz-2.1kHz smartphone speaker sweet spot
    const notes = [
      { freq: 1396.91, start: 0.0, duration: 0.16 },
      { freq: 1760.0, start: 0.14, duration: 0.18 },
      { freq: 2093.0, start: 0.28, duration: 0.34 },
      { freq: 1396.91, start: 0.72, duration: 0.16 },
      { freq: 1760.0, start: 0.86, duration: 0.18 },
      { freq: 2093.0, start: 1.0, duration: 0.42 },
    ];

    for (const note of notes) {
      const start = now + note.start;
      const end = start + note.duration;

      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(note.freq, start);
      bodyGain.gain.setValueAtTime(0.001, start);
      bodyGain.gain.exponentialRampToValueAtTime(0.92, start + 0.012);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, end);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(masterGain);
      bodyOsc.start(start);
      bodyOsc.stop(end + 0.04);

      // Metallic harmonic partial gives sharp bell attack that stays audible in a busy warung
      const chimeOsc = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chimeOsc.type = 'square';
      chimeOsc.frequency.setValueAtTime(note.freq * 1.5, start);
      chimeGain.gain.setValueAtTime(0.001, start);
      chimeGain.gain.exponentialRampToValueAtTime(0.32, start + 0.008);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, start + note.duration * 0.65);
      chimeOsc.connect(chimeGain);
      chimeGain.connect(masterGain);
      chimeOsc.start(start);
      chimeOsc.stop(end + 0.04);
    }

    return true;
  } catch {
    return false;
  }
}

export function playScanBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(60);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}
