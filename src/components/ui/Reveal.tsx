import React, { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in milliseconds (e.g. 60-90ms increments for grids) */
  delayMs?: number;
  /** Animation duration in milliseconds (650-850ms recommended) */
  durationMs?: number;
  /** Optional wrapper element tag */
  as?: 'div' | 'section' | 'header' | 'footer' | 'article';
  /** Trigger immediately on mount (useful for above-the-fold Hero content) */
  immediate?: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Progressive-enhancement Scroll Reveal using IntersectionObserver.
 * - Starts visible if JS or IntersectionObserver is unavailable (safe no-JS fallback).
 * - Animates once only (unobserves immediately after entering viewport).
 * - Uses only GPU-composited opacity, translateY(24px -> 0), and subtle blur(4px -> 0).
 * - Respects prefers-reduced-motion automatically.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  durationMs = 740,
  as: Component = 'div',
  immediate = false,
}) => {
  const ref = useRef<HTMLElement | null>(null);

  const [state, setState] = useState<'idle' | 'hidden' | 'visible'>(() => {
    if (typeof window === 'undefined') return 'idle';
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) return 'visible';
    return 'hidden';
  });

  useEffect(() => {
    if (state === 'visible' || state === 'idle') return;
    if (prefersReducedMotion()) {
      setState('visible');
      return;
    }

    if (immediate) {
      const raf = window.requestAnimationFrame(() => {
        setState('visible');
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      setState('visible');
      return;
    }

    // Immediate visibility check for elements already inside the viewport on initial load
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      const raf = window.requestAnimationFrame(() => {
        setState('visible');
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('visible');
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, state]);

  const isHidden = state === 'hidden';
  const style: React.CSSProperties | undefined =
    state === 'idle'
      ? undefined
      : {
          transitionProperty: 'opacity, transform, filter, box-shadow',
          transitionDuration: `${durationMs}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transitionDelay: isHidden ? '0ms' : `${delayMs}ms`,
        };

  return (
    <Component
      ref={ref as any}
      data-reveal={state}
      style={style}
      className={`reveal-block ${isHidden ? 'reveal-hidden' : 'reveal-visible'} ${className}`}
    >
      {children}
    </Component>
  );
};
