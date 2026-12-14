import React, { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in milliseconds (90-120ms increments recommended) */
  delayMs?: number;
  /** Animation duration in milliseconds (900-1100ms cinematic reveal) */
  durationMs?: number;
  /** Optional wrapper element tag */
  as?: 'div' | 'section' | 'header' | 'footer' | 'article' | 'span';
  /** Trigger immediately on mount (useful for above-the-fold Hero & full-screen transitions) */
  immediate?: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Slow Staggered Scroll Reveal using IntersectionObserver.
 * - Initial hidden state: opacity 0, translateY(28px), blur(6px)
 * - Revealed state: opacity 1, translateY(0), blur(0px)
 * - Easing: cubic-bezier(0.16, 1, 0.3, 1), duration 900-1100ms
 * - Clears filter & will-change immediately after settle so QR codes and sticky elements stay razor sharp.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  durationMs = 1000,
  as: Component = 'div',
  immediate = false,
}) => {
  const ref = useRef<HTMLElement | null>(null);

  const [state, setState] = useState<'idle' | 'hidden' | 'visible' | 'settled'>(() => {
    if (typeof window === 'undefined') return 'idle';
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) return 'settled';
    return 'hidden';
  });

  useEffect(() => {
    if (state !== 'hidden') return;
    if (prefersReducedMotion()) {
      setState('settled');
      return;
    }

    if (immediate) {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setState('visible');
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }

    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      setState('settled');
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setState('visible');
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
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
        rootMargin: '0px 0px -20px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, state]);

  // Clear filter/transform/will-change immediately after transition completes so QR codes stay crisp
  useEffect(() => {
    if (state !== 'visible') return;
    const totalMs = durationMs + delayMs + 60;
    const timer = window.setTimeout(() => {
      setState('settled');
    }, totalMs);
    return () => window.clearTimeout(timer);
  }, [state, durationMs, delayMs]);

  const isHidden = state === 'hidden';
  const isSettled = state === 'settled' || state === 'idle';

  const style: React.CSSProperties | undefined = isSettled
    ? undefined
    : {
        transitionProperty: 'opacity, transform, filter',
        transitionDuration: `${durationMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDelay: isHidden ? '0ms' : `${delayMs}ms`,
      };

  const stateClass = isHidden
    ? 'reveal-hidden'
    : isSettled
      ? 'reveal-settled'
      : 'reveal-visible';

  return (
    <Component
      ref={ref as any}
      data-reveal={state}
      style={style}
      className={`reveal-block ${stateClass} ${className}`}
    >
      {children}
    </Component>
  );
};
