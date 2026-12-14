import React, { useEffect, useRef, useState } from 'react';

type TransitionPhase = 'idle' | 'exiting' | 'gap' | 'entering';

const EXIT_DURATION_MS = 340;
const GAP_DURATION_MS = 60;
const ENTER_DURATION_MS = 720;

interface PageTransitionProps {
  transitionKey: string;
  children: React.ReactNode;
  className?: string;
  scrollToTop?: boolean;
}

/**
 * Smooth 4-phase Fade + Blur Full-Screen Page Transition:
 * 1. exiting (340ms): outgoing view fades & blurs out smoothly
 * 2. gap (60ms): clean obsidian pause + scrollTo(0, 0)
 * 3. entering (720ms): incoming view fades & sharpens in
 * 4. idle: clears transform/filter/will-change so sticky elements & QR codes stay crisp
 */
export const PageTransition: React.FC<PageTransitionProps> = ({
  transitionKey,
  children,
  className = '',
  scrollToTop = true,
}) => {
  const [displayKey, setDisplayKey] = useState<string>(transitionKey);
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const [frozenChildren, setFrozenChildren] = useState<React.ReactNode | null>(null);

  const displayKeyRef = useRef<string>(transitionKey);
  const timersRef = useRef<number[]>([]);

  const latestActiveChildrenRef = useRef<React.ReactNode>(children);
  if (transitionKey === displayKey && phase !== 'exiting' && phase !== 'gap') {
    latestActiveChildrenRef.current = children;
  }

  const clearAllTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => () => clearAllTimers(), []);

  useEffect(() => {
    if (transitionKey === displayKeyRef.current) return;

    clearAllTimers();
    setFrozenChildren(latestActiveChildrenRef.current);
    setPhase('exiting');

    const t1 = window.setTimeout(() => {
      if (scrollToTop && typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
      displayKeyRef.current = transitionKey;
      setDisplayKey(transitionKey);
      setFrozenChildren(null);
      setPhase('gap');

      const t2 = window.setTimeout(() => {
        setPhase('entering');

        const t3 = window.setTimeout(() => {
          setPhase('idle');
        }, ENTER_DURATION_MS);
        timersRef.current.push(t3);
      }, GAP_DURATION_MS);
      timersRef.current.push(t2);
    }, EXIT_DURATION_MS);

    timersRef.current.push(t1);
  }, [transitionKey, scrollToTop]);

  const isPendingExit = transitionKey !== displayKey;

  if (phase === 'gap') {
    return (
      <div
        key="page-transition-gap"
        aria-hidden="true"
        className={`page-transition-stage page-transition-gap ${className}`}
      />
    );
  }

  if (phase === 'exiting' || isPendingExit) {
    return (
      <div
        key={displayKey}
        data-transition-phase="exiting"
        className={`page-transition-stage page-transition-exit ${className}`}
      >
        {frozenChildren ?? latestActiveChildrenRef.current}
      </div>
    );
  }

  const phaseClass =
    phase === 'entering' ? 'page-transition-enter' : 'page-transition-idle';

  return (
    <div
      key={displayKey}
      data-transition-phase={phase}
      className={`page-transition-stage ${phaseClass} ${className}`}
    >
      {children}
    </div>
  );
};
