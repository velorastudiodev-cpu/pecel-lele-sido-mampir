'use client';

import { Download } from 'lucide-react';
import { usePwaInstall } from './PwaProvider';
import { cn } from '@/lib/utils';

interface PwaInstallButtonProps {
  className?: string;
  label?: string;
  showIcon?: boolean;
}

export function PwaInstallButton({
  className,
  label = 'Install App',
  showIcon = false,
}: PwaInstallButtonProps) {
  const { isInstalled, triggerInstall } = usePwaInstall();

  return (
    <button
      type="button"
      onClick={() => void triggerInstall()}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover active:scale-[0.99]',
        className
      )}
    >
      {showIcon ? <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : null}
      <span>{isInstalled ? 'App Terpasang' : label}</span>
    </button>
  );
}
