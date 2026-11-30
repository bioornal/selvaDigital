import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';

/**
 * ExpandableScreen (Cult UI), adaptado a Selva Digital:
 * - motion -> framer-motion; radios rectos; colores del sistema (ice / petróleo).
 * - Accesible: role="dialog", aria-modal, Escape, trap de Tab, foco al abrir y
 *   restaurado al disparador al cerrar, movimiento reducido respetado.
 */

interface ExpandableScreenContextValue {
  isExpanded: boolean;
  expand: (returnFocusTo?: HTMLElement | null) => void;
  collapse: (options?: { restoreFocus?: boolean }) => void;
  layoutId: string;
  triggerRadius: string;
  contentRadius: string;
  animationDuration: number;
}

const ExpandableScreenContext = createContext<ExpandableScreenContextValue | null>(null);

function useExpandableScreen() {
  const context = useContext(ExpandableScreenContext);
  if (!context) throw new Error('useExpandableScreen must be used within an ExpandableScreen');
  return context;
}

interface ExpandableScreenProps {
  children: ReactNode;
  defaultExpanded?: boolean;
  onExpandChange?: (expanded: boolean) => void;
  layoutId?: string;
  triggerRadius?: string;
  contentRadius?: string;
  animationDuration?: number;
  lockScroll?: boolean;
}

function ExpandableScreen({
  children,
  defaultExpanded = false,
  onExpandChange,
  layoutId = 'expandable-card',
  triggerRadius = '0px',
  contentRadius = '0px',
  animationDuration = 0.3,
  lockScroll = true,
}: ExpandableScreenProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const returnFocus = useRef<HTMLElement | null>(null);
  const wasExpanded = useRef(defaultExpanded);

  const expand = useCallback(
    (target?: HTMLElement | null) => {
      returnFocus.current = target ?? (document.activeElement as HTMLElement | null);
      setIsExpanded(true);
      onExpandChange?.(true);
    },
    [onExpandChange],
  );

  const collapse = useCallback((options?: { restoreFocus?: boolean }) => {
    // Si se cierra para ir a otra parte de la página, el foco no vuelve al disparador.
    if (options?.restoreFocus === false) returnFocus.current = null;
    setIsExpanded(false);
    onExpandChange?.(false);
  }, [onExpandChange]);

  // Bloquea el scroll del fondo y restaura el valor previo (no "unset" a ciegas).
  useEffect(() => {
    if (!lockScroll || !isExpanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isExpanded, lockScroll]);

  // Al cerrar, el foco vuelve al disparador.
  useEffect(() => {
    if (wasExpanded.current && !isExpanded) {
      returnFocus.current?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
    wasExpanded.current = isExpanded;
  }, [isExpanded]);

  return (
    <MotionConfig reducedMotion="user">
      <ExpandableScreenContext.Provider
        value={{ isExpanded, expand, collapse, layoutId, triggerRadius, contentRadius, animationDuration }}
      >
        {children}
      </ExpandableScreenContext.Provider>
    </MotionConfig>
  );
}

interface ExpandableScreenTriggerProps {
  children: ReactNode;
  className?: string;
  /** Si es false, el contenido maneja el clic (p. ej. un <summary>) y llama a expand(). */
  clickable?: boolean;
}

/**
 * Envuelve al disparador. La capa `layoutId` es la que crece hasta ser la pantalla;
 * los hijos quedan montados (así el foco puede volver a ellos) y se atenúan mientras
 * la pantalla está abierta.
 */
function ExpandableScreenTrigger({ children, className = '', clickable = true }: ExpandableScreenTriggerProps) {
  const { isExpanded, expand, layoutId, triggerRadius, animationDuration } = useExpandableScreen();
  return (
    <div className={`relative ${className}`}>
      <AnimatePresence initial={false}>
        {!isExpanded && (
          <motion.div
            style={{ borderRadius: triggerRadius, background: 'var(--ice)' }}
            layout
            layoutId={layoutId}
            transition={{ duration: animationDuration }}
            className="pointer-events-none absolute inset-0 transform-gpu will-change-transform"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <motion.div
        initial={false}
        animate={{ opacity: isExpanded ? 0 : 1 }}
        transition={{ duration: 0.15, delay: isExpanded ? 0 : animationDuration * 0.6 }}
        onClick={clickable ? (event) => expand(event.currentTarget) : undefined}
        className={`relative ${clickable ? 'cursor-pointer' : ''}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ExpandableScreenContentProps {
  children: ReactNode;
  className?: string;
  showCloseButton?: boolean;
  closeButtonClassName?: string;
  /** id del título visible que nombra al diálogo. */
  labelledBy?: string;
  /** Alternativa a labelledBy si no hay título visible. */
  ariaLabel?: string;
  closeLabel?: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function ExpandableScreenContent({
  children,
  className = '',
  showCloseButton = true,
  closeButtonClassName = '',
  labelledBy,
  ariaLabel,
  closeLabel = 'Cerrar',
}: ExpandableScreenContentProps) {
  const { isExpanded, collapse, layoutId, contentRadius, animationDuration } = useExpandableScreen();
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Escape cierra aunque el foco no esté dentro del diálogo.
  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        collapse();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isExpanded, collapse]);

  // El foco entra al diálogo al abrir.
  useEffect(() => {
    if (!isExpanded) return;
    const target = closeRef.current ?? panelRef.current;
    target?.focus({ preventScroll: true });
  }, [isExpanded]);

  const trapTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (!items.length) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence initial={false}>
      {isExpanded && (
        <div className="fixed inset-0 z-[1000]">
          <motion.div
            className="absolute inset-0"
            style={{ background: 'var(--petrol-deep)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: animationDuration }}
            aria-hidden="true"
            onClick={() => collapse()}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-label={labelledBy ? undefined : ariaLabel}
            tabIndex={-1}
            onKeyDown={trapTab}
            layoutId={layoutId}
            layout
            transition={{ duration: animationDuration }}
            style={{ borderRadius: contentRadius, background: 'var(--ice)', color: 'var(--petrol)' }}
            className={`on-ice absolute inset-0 transform-gpu overflow-hidden will-change-transform focus:outline-none ${className}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ delay: 0.15, duration: 0.3 }}
              className="h-full w-full overflow-y-auto overscroll-contain"
            >
              {children}
            </motion.div>
            {showCloseButton && (
              <button
                ref={closeRef}
                type="button"
                onClick={() => collapse()}
                className={`btn btn-ghost absolute right-4 top-4 z-30 sm:right-6 sm:top-6 ${closeButtonClassName}`}
                style={{ minHeight: 44, paddingInline: 12, background: 'var(--ice)' }}
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" /> {closeLabel}
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

interface ExpandableScreenBackgroundProps {
  trigger?: ReactNode;
  content?: ReactNode;
  className?: string;
}

function ExpandableScreenBackground({ trigger, content, className = '' }: ExpandableScreenBackgroundProps) {
  const { isExpanded } = useExpandableScreen();
  if (isExpanded && content) return <div className={className}>{content}</div>;
  if (!isExpanded && trigger) return <div className={className}>{trigger}</div>;
  return null;
}

export {
  ExpandableScreen,
  ExpandableScreenTrigger,
  ExpandableScreenContent,
  ExpandableScreenBackground,
  useExpandableScreen,
};
