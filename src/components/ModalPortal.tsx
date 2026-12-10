import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const MODAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface ModalPortalProps {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  overlayClassName?: string;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
}

export const ModalPortal: React.FC<ModalPortalProps> = ({
  isOpen,
  onClose,
  children,
  overlayClassName = '',
  closeOnBackdropClick = true,
  closeOnEscape = true,
}) => {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-overlay"
          className={`fixed inset-0 w-full h-[100dvh] flex items-center justify-center z-[99999] overflow-y-auto bg-black/70 p-3 sm:p-4 backdrop-blur-[4px] ${overlayClassName}`}
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: { duration: prefersReduced ? 0.12 : 0.28, ease: MODAL_EASE },
          }}
          exit={{
            opacity: 0,
            transition: { duration: prefersReduced ? 0.1 : 0.26, ease: MODAL_EASE },
          }}
          onClick={(e) => {
            if (closeOnBackdropClick && e.target === e.currentTarget && onClose) {
              onClose();
            }
          }}
        >
          <motion.div
            key="modal-stage"
            className="w-full flex items-center justify-center"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 14, filter: 'blur(10px)' }
            }
            animate={{
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: { duration: prefersReduced ? 0.15 : 0.52, ease: MODAL_EASE },
            }}
            exit={
              prefersReduced
                ? { opacity: 0, transition: { duration: 0.1 } }
                : {
                    opacity: 0,
                    y: -8,
                    filter: 'blur(8px)',
                    transition: { duration: 0.26, ease: MODAL_EASE },
                  }
            }
            style={{ willChange: 'opacity, transform, filter' }}
            onClick={(e) => {
              if (closeOnBackdropClick && e.target === e.currentTarget && onClose) {
                onClose();
              }
            }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
