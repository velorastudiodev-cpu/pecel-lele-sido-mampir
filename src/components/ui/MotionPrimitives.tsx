'use client';

import type { MouseEvent, ReactNode } from 'react';
import { MotionConfig, motion } from 'framer-motion';

export const WARM_EASE = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 34,
};

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.32, ease: WARM_EASE }}
    >
      {children}
    </MotionConfig>
  );
}

interface FadeInUpProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function FadeInUp({ children, className, delay = 0, y = 16 }: FadeInUpProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.4, delay, ease: WARM_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth-scrolls to an in-page section ID without putting global
 * `scroll-behavior: smooth` on `<html>` (which causes Next.js route changes
 * to visibly pull the page back to top).
 */
export function scrollToSectionId(sectionId: string): boolean {
  if (typeof window === 'undefined') return false;
  const el = document.getElementById(sectionId);
  if (!el) return false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  return true;
}

interface SmoothAnchorProps {
  targetId: string;
  className?: string;
  children: ReactNode;
}

export function SmoothAnchor({ targetId, className, children }: SmoothAnchorProps) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (scrollToSectionId(targetId)) {
      e.preventDefault();
    }
  }

  return (
    <a href={`#${targetId}`} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
