import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const TRANSITION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PageTransitionProps {
  /** Unique key identifying the current page, tab, or checkout step */
  transitionKey: string;
  children: React.ReactNode;
  className?: string;
  /** Scroll to top cleanly after exit completes and before new view enters */
  scrollToTop?: boolean;
  /** Whether to run the enter animation on very first mount */
  animateOnMount?: boolean;
}

/**
 * Mode="wait" Fade + Blur Page Transition wrapper powered by motion/react.
 * - Exit: opacity 1 -> 0, blur 0 -> 8px, translateY 0 -> -8px (280ms)
 * - Clean gap + window.scrollTo(0, 0) on exit complete
 * - Enter: opacity 0 -> 1, blur 10px -> 0, translateY 14px -> 0 (550ms)
 * - Respects prefers-reduced-motion automatically.
 */
export const PageTransition: React.FC<PageTransitionProps> = ({
  transitionKey,
  children,
  className = '',
  scrollToTop = true,
  animateOnMount = false,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence
      mode="wait"
      initial={animateOnMount}
      onExitComplete={() => {
        if (scrollToTop && typeof window !== 'undefined') {
          window.scrollTo(0, 0);
        }
      }}
    >
      <motion.div
        key={transitionKey}
        className={className}
        initial={
          prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, y: 14, filter: 'blur(10px)' }
        }
        animate={{
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: {
            duration: prefersReduced ? 0.15 : 0.55,
            ease: TRANSITION_EASE,
          },
        }}
        exit={
          prefersReduced
            ? { opacity: 0, transition: { duration: 0.12 } }
            : {
                opacity: 0,
                y: -8,
                filter: 'blur(8px)',
                transition: {
                  duration: 0.28,
                  ease: TRANSITION_EASE,
                },
              }
        }
        style={{ willChange: 'opacity, transform, filter' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
