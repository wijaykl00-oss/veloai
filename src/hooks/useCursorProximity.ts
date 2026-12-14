import { useEffect, useRef } from 'react';

interface ProximityTarget {
  el: HTMLElement;
  currentScale: number;
  targetScale: number;
  currentShadow: number;
  targetShadow: number;
  isActive: boolean;
}

const DETECTION_RADIUS_PX = 160;
const MAX_SCALE = 1.06;
const LERP_FACTOR = 0.06; // Smooth, weighty motion (0.05 - 0.07)
const BASE_SHADOW_PX = 6;
const MAX_SHADOW_PX = 10;

// Shared singleton registry so all product cards run in ONE requestAnimationFrame loop
const targets = new Set<ProximityTarget>();
let pointerX = -9999;
let pointerY = -9999;
let pointerInsideWindow = false;
let rafId: number | null = null;
let listenersAttached = false;

function isFinePointerEnabled(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return fine && !reduced;
}

function distanceToRect(px: number, py: number, rect: DOMRect): number {
  const dx = Math.max(rect.left - px, 0, px - rect.right);
  const dy = Math.max(rect.top - py, 0, py - rect.bottom);
  return Math.hypot(dx, dy);
}

function tick() {
  let needsMoreFrames = false;

  targets.forEach((t) => {
    if (!t.el.isConnected) {
      targets.delete(t);
      return;
    }

    if (pointerInsideWindow) {
      const rect = t.el.getBoundingClientRect();
      // Skip cards far outside viewport for performance
      if (rect.bottom < -DETECTION_RADIUS_PX || rect.top > window.innerHeight + DETECTION_RADIUS_PX) {
        t.targetScale = 1;
        t.targetShadow = BASE_SHADOW_PX;
      } else {
        const dist = distanceToRect(pointerX, pointerY, rect);
        if (dist <= DETECTION_RADIUS_PX) {
          // Ease-out proximity curve: 0 at edge of radius, 1 on direct hover (dist === 0)
          const rawProximity = 1 - dist / DETECTION_RADIUS_PX;
          const eased = rawProximity * rawProximity * (3 - 2 * rawProximity);
          t.targetScale = 1 + (MAX_SCALE - 1) * eased;
          t.targetShadow = BASE_SHADOW_PX + (MAX_SHADOW_PX - BASE_SHADOW_PX) * eased;
        } else {
          t.targetScale = 1;
          t.targetShadow = BASE_SHADOW_PX;
        }
      }
    } else {
      t.targetScale = 1;
      t.targetShadow = BASE_SHADOW_PX;
    }

    t.currentScale += (t.targetScale - t.currentScale) * LERP_FACTOR;
    t.currentShadow += (t.targetShadow - t.currentShadow) * LERP_FACTOR;

    const scaleDiff = Math.abs(t.targetScale - t.currentScale);
    const shadowDiff = Math.abs(t.targetShadow - t.currentShadow);

    if (scaleDiff < 0.0004 && shadowDiff < 0.02) {
      t.currentScale = t.targetScale;
      t.currentShadow = t.targetShadow;
    } else {
      needsMoreFrames = true;
    }

    const active = t.currentScale > 1.003;
    if (active) {
      const s = t.currentShadow.toFixed(1);
      t.el.style.transform = `scale3d(${t.currentScale.toFixed(4)}, ${t.currentScale.toFixed(4)}, 1)`;
      t.el.style.boxShadow = `${s}px ${s}px 0px #C8FF00`;
      t.el.style.borderColor = '#C8FF00';
      if (!t.isActive) {
        t.isActive = true;
        t.el.setAttribute('data-proximity-active', 'true');
      }
    } else if (t.isActive) {
      t.isActive = false;
      t.el.style.transform = '';
      t.el.style.boxShadow = '';
      t.el.style.borderColor = '';
      t.el.removeAttribute('data-proximity-active');
    }
  });

  if (needsMoreFrames || (pointerInsideWindow && targets.size > 0)) {
    rafId = window.requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
}

function ensureLoopRunning() {
  if (rafId === null && targets.size > 0) {
    rafId = window.requestAnimationFrame(tick);
  }
}

function onPointerMove(e: MouseEvent) {
  pointerX = e.clientX;
  pointerY = e.clientY;
  pointerInsideWindow = true;
  ensureLoopRunning();
}

function onPointerLeave() {
  pointerInsideWindow = false;
  pointerX = -9999;
  pointerY = -9999;
  ensureLoopRunning();
}

function attachGlobalListeners() {
  if (listenersAttached || typeof window === 'undefined') return;
  window.addEventListener('mousemove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', onPointerLeave, { passive: true });
  window.addEventListener('blur', onPointerLeave, { passive: true });
  listenersAttached = true;
}

function detachGlobalListenersIfIdle() {
  if (!listenersAttached || targets.size > 0 || typeof window === 'undefined') return;
  window.removeEventListener('mousemove', onPointerMove);
  document.removeEventListener('mouseleave', onPointerLeave);
  window.removeEventListener('blur', onPointerLeave);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  listenersAttached = false;
}

/**
 * Attaches smooth cursor-proximity scale-up (1.0 -> 1.06) + Electric Lime shadow expansion
 * on fine-pointer devices only. Uses a shared RAF + lerp loop for 60fps across large grids.
 */
export function useCursorProximity<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointerEnabled()) return;

    const target: ProximityTarget = {
      el,
      currentScale: 1,
      targetScale: 1,
      currentShadow: BASE_SHADOW_PX,
      targetShadow: BASE_SHADOW_PX,
      isActive: false,
    };

    targets.add(target);
    attachGlobalListeners();

    return () => {
      targets.delete(target);
      el.style.transform = '';
      el.style.boxShadow = '';
      el.style.borderColor = '';
      el.removeAttribute('data-proximity-active');
      detachGlobalListenersIfIdle();
    };
  }, []);

  return ref;
}
