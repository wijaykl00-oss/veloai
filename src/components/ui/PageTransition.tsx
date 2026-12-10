import React, { useEffect, useRef, useState } from 'react';

type TransitionPhase = 'idle' | 'exiting' | 'gap' | 'entering';

const EXIT_DURATION_MS = 280;
const GAP_DURATION_MS = 55;
const ENTER_DURATION_MS = 560;

interface PageTransitionProps {
  /** Unique key identifying the current page, tab, product, or checkout step */
  transitionKey: string;
  children: React.ReactNode;
  className?: string;
  /** Scroll cleanly to top during the blank pause between exit and enter */
  scrollToTop?: boolean;
}

/**
 * Deterministic 4-phase Fade + Blur Page Transition for Desktop & Mobile:
 * 1. exiting (280ms): old content fades + blurs out (opacity 1->0, blur 0->10px, y 0->-8px)
 * 2. gap (55ms): clean background pause + window.scrollTo(0, 0)
 * 3. entering (550ms): new content fades + sharpens in (opacity 0->1, blur 12px->0, y 18px->0)
 * 4. idle: clears transform/filter/will-change so position:sticky and form state stay 100% native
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

  // Keep latest live children for the currently active displayKey so exit freezes the exact outgoing view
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
