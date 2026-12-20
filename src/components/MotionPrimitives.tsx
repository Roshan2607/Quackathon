import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { Check, Search, X } from 'lucide-react';

/* ============================================================================
 * 1. TOGGLE SQUASH
 * Thumb stretches horizontally (scaleX) as it translates along the track, then
 * springs back to a circle on arrival using a short, damped spring.
 * ============================================================================ */
interface SquashToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  testId?: string;
  className?: string;
}

export const SquashToggle: React.FC<SquashToggleProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  testId,
  className = '',
}) => {
  const autoId = useId();
  const toggleId = id ?? autoId;
  const [stretching, setStretching] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleToggle = () => {
    if (disabled) return;
    setStretching(true);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setStretching(false), 120);
    onChange(!checked);
  };

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <button
        id={toggleId}
        data-testid={testId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={handleToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd920c] ${
          checked
            ? 'border-[#e5be35] bg-[#ffd84d]'
            : 'border-[#d6cfc2] bg-[#ece7de]'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{
            x: checked ? 20 : 0,
            scaleX: stretching ? 1.42 : 1,
            scaleY: stretching ? 0.82 : 1,
          }}
          transition={{
            x: { type: 'spring', stiffness: 500, damping: 30, mass: 0.7 },
            scaleX: { type: 'spring', stiffness: 560, damping: 22, mass: 0.5 },
            scaleY: { type: 'spring', stiffness: 560, damping: 22, mass: 0.5 },
          }}
          style={{ originX: checked ? 0.25 : 0.75 }}
          className="block h-[18px] w-[18px] rounded-full bg-white shadow-xs"
        />
      </button>
      {(label || description) && (
        <label
          htmlFor={toggleId}
          className={`select-none text-left ${disabled ? 'opacity-60' : 'cursor-pointer'}`}
        >
          {label && (
            <span className="block text-[11px] font-medium text-[#4d4634] leading-snug">
              {label}
            </span>
          )}
          {description && (
            <span className="block text-[10px] text-[#746e65] leading-snug">
              {description}
            </span>
          )}
        </label>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. HOLD TO CONFIRM
 * Destructive action button that fills a radial progress ring (and subtle
 * horizontal track) while pressed and held; releasing early reverse-drains
 * smoothly back to 0% without firing onConfirm.
 * ============================================================================ */
interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  holdDurationMs?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
  label?: string;
  holdingLabel?: string;
  ariaLabel?: string;
  title?: string;
  variant?: 'pill' | 'icon';
  testId?: string;
  className?: string;
}

export const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  onConfirm,
  holdDurationMs = 800,
  disabled = false,
  icon,
  label,
  holdingLabel = 'Hold...',
  ariaLabel,
  title,
  variant = 'pill',
  testId,
  className = '',
}) => {
  const [holding, setHolding] = useState(false);
  const progress = useMotionValue(0);
  const firedRef = useRef(false);
  const completedResetRef = useRef<number | null>(null);
  const radius = variant === 'icon' ? 11 : 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = useTransform(
    progress,
    [0, 1],
    [circumference, 0]
  );
  const fillScaleX = useTransform(progress, [0, 1], [0, 1]);

  useEffect(() => {
    return () => {
      if (completedResetRef.current) window.clearTimeout(completedResetRef.current);
    };
  }, []);

  useAnimationFrame((_time, delta) => {
    if (disabled) return;
    const current = progress.get();
    if (holding && !firedRef.current) {
      const next = Math.min(1, current + delta / Math.max(200, holdDurationMs));
      progress.set(next);
      if (next >= 1) {
        firedRef.current = true;
        setHolding(false);
        void onConfirm();
        completedResetRef.current = window.setTimeout(() => {
          progress.set(0);
          firedRef.current = false;
        }, 180);
      }
    } else if (!holding && current > 0) {
      // Smooth reverse-drain (slightly quicker than fill for snappy feel)
      const drainSpeed = holdDurationMs * 0.5;
      const next = Math.max(0, current - delta / Math.max(120, drainSpeed));
      progress.set(next);
      if (next === 0) firedRef.current = false;
    }
  });

  const startHold = () => {
    if (disabled || firedRef.current) return;
    setHolding(true);
  };

  const stopHold = () => {
    setHolding(false);
  };

  const svgSize = variant === 'icon' ? 28 : 18;
  const center = svgSize / 2;

  return (
    <motion.button
      type="button"
      data-testid={testId}
      aria-label={ariaLabel ?? (label ? `${label} (press and hold to confirm)` : 'Hold to confirm')}
      title={title ?? 'Press and hold to confirm'}
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          stopHold();
        }
      }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`relative overflow-hidden select-none touch-none inline-flex items-center justify-center ${
        variant === 'icon'
          ? 'w-7 h-7 rounded-lg text-[#746e65] hover:text-rose-600 hover:bg-rose-50'
          : 'gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-xs'
      } transition-colors duration-150 ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      {/* Subtle horizontal drain fill */}
      <motion.span
        aria-hidden="true"
        style={{ scaleX: fillScaleX, originX: 0 }}
        className="pointer-events-none absolute inset-0 bg-rose-500/15"
      />

      {/* Radial progress ring */}
      <span className="relative inline-flex items-center justify-center shrink-0">
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className={variant === 'icon' ? '' : '-ml-0.5'}
          aria-hidden="true"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.18}
            strokeWidth={variant === 'icon' ? 2 : 1.8}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#e11d48"
            strokeWidth={variant === 'icon' ? 2 : 1.8}
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{ strokeDashoffset }}
            transform={`rotate(-90 ${center} ${center})`}
          />
        </svg>
        {icon && (
          <span
            className={
              variant === 'icon'
                ? 'absolute inset-0 flex items-center justify-center'
                : 'absolute inset-0 flex items-center justify-center scale-[0.72]'
            }
          >
            {icon}
          </span>
        )}
      </span>

      {variant !== 'icon' && label && (
        <span className="relative whitespace-nowrap">
          {holding ? holdingLabel : label}
        </span>
      )}
    </motion.button>
  );
};

/* ============================================================================
 * 3. MAGNETIC BUTTON
 * Pulls subtly toward the cursor within a 48px outer proximity radius using
 * spring physics, while the inner label translates 1.4× further for depth.
 * ============================================================================ */
interface MagneticButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
  innerClassName?: string;
  radius?: number;
  strength?: number;
  ariaLabel?: string;
  title?: string;
  testId?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  innerClassName = '',
  radius = 48,
  strength = 0.24,
  ariaLabel,
  title,
  testId,
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springCfg = { stiffness: 260, damping: 20, mass: 0.45 };
  const x = useSpring(rawX, springCfg);
  const y = useSpring(rawY, springCfg);
  // Inner label translates 1.4× further for depth parallax
  const labelX = useTransform(x, (v) => v * 0.4);
  const labelY = useTransform(y, (v) => v * 0.4);

  useEffect(() => {
    if (disabled) {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nearestX = Math.max(rect.left, Math.min(e.clientX, rect.right));
      const nearestY = Math.max(rect.top, Math.min(e.clientY, rect.bottom));
      const dist = Math.hypot(e.clientX - nearestX, e.clientY - nearestY);

      if (dist <= radius) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const pull = 1 - Math.min(1, dist / (radius + Math.max(rect.width, rect.height) * 0.5));
        const dx = (e.clientX - cx) * strength * (0.65 + pull * 0.35);
        const dy = (e.clientY - cy) * strength * (0.65 + pull * 0.35);
        rawX.set(Math.max(-10, Math.min(10, dx)));
        rawY.set(Math.max(-7, Math.min(7, dy)));
      } else if (rawX.get() !== 0 || rawY.get() !== 0) {
        rawX.set(0);
        rawY.set(0);
      }
    };
    const handleLeave = () => {
      rawX.set(0);
      rawY.set(0);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [disabled, radius, strength, rawX, rawY]);

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      data-testid={testId}
      style={{ x, y }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={className}
    >
      <motion.span
        style={{ x: labelX, y: labelY }}
        className={`inline-flex items-center justify-center gap-1.5 ${innerClassName}`}
      >
        {children}
      </motion.span>
    </motion.button>
  );
};

/* ============================================================================
 * 4. TAB PILL GLIDE (Leading edge leads, trailing edge catches up with lag)
 * Measures the active tab button inside its relative container and animates
 * start/end edges on two distinct spring stiffnesses so the pill stretches
 * fluidly toward the destination and snaps back into shape on arrival.
 * ============================================================================ */
interface GlideTabPillProps {
  containerRef: React.RefObject<HTMLElement | null>;
  activeKey: string;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export const GlideTabPill: React.FC<GlideTabPillProps> = ({
  containerRef,
  activeKey,
  orientation = 'horizontal',
  className = 'bg-[#ffd84d] border border-[#e5be35] rounded-full shadow-2xs',
}) => {
  const prevStartRef = useRef<number | null>(null);
  const startMv = useMotionValue(0);
  const endMv = useMotionValue(0);
  const crossPosMv = useMotionValue(0);
  const crossSizeMv = useMotionValue(0);
  const [visible, setVisible] = useState(false);
  const [movingForward, setMovingForward] = useState(true);

  const fastSpring = { stiffness: 520, damping: 32, mass: 0.6 };
  const slowSpring = { stiffness: 250, damping: 24, mass: 0.85 };

  const startFast = useSpring(startMv, fastSpring);
  const startSlow = useSpring(startMv, slowSpring);
  const endFast = useSpring(endMv, fastSpring);
  const endSlow = useSpring(endMv, slowSpring);

  const animStart = movingForward ? startSlow : startFast;
  const animEnd = movingForward ? endFast : endSlow;
  const size = useTransform([animStart, animEnd], ([s, e]) =>
    Math.max(0, (e as number) - (s as number))
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(
      `[data-glide-key="${CSS.escape(activeKey)}"]`
    );
    if (!activeEl) {
      setVisible(false);
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    const isHoriz = orientation === 'horizontal';
    const nextStart = isHoriz
      ? aRect.left - cRect.left + container.scrollLeft
      : aRect.top - cRect.top + container.scrollTop;
    const nextEnd = nextStart + (isHoriz ? aRect.width : aRect.height);
    const nextCrossPos = isHoriz ? aRect.top - cRect.top : aRect.left - cRect.left;
    const nextCrossSize = isHoriz ? aRect.height : aRect.width;

    if (prevStartRef.current === null) {
      startMv.jump(nextStart);
      endMv.jump(nextEnd);
      crossPosMv.jump(nextCrossPos);
      crossSizeMv.jump(nextCrossSize);
    } else {
      setMovingForward(nextStart >= prevStartRef.current);
      startMv.set(nextStart);
      endMv.set(nextEnd);
      crossPosMv.set(nextCrossPos);
      crossSizeMv.set(nextCrossSize);
    }
    prevStartRef.current = nextStart;
    setVisible(true);
  }, [activeKey, containerRef, orientation, startMv, endMv, crossPosMv, crossSizeMv]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, measure]);

  if (!visible) return null;

  return (
    <motion.span
      aria-hidden="true"
      style={
        orientation === 'horizontal'
          ? {
              left: animStart,
              width: size,
              top: crossPosMv,
              height: crossSizeMv,
            }
          : {
              top: animStart,
              height: size,
              left: crossPosMv,
              width: crossSizeMv,
            }
      }
      className={`pointer-events-none absolute z-0 ${className}`}
    />
  );
};

/* ============================================================================
 * 5. SKELETON HANDOFF
 * Cross-fades skeleton placeholders into real content by sweeping a diagonal
 * shimmer highlight across both layers so the highlight uncovers the final UI.
 * ============================================================================ */
interface SkeletonHandoffProps {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SkeletonHandoff: React.FC<SkeletonHandoffProps> = ({
  loading,
  skeleton,
  children,
  className = '',
}) => {
  const [showSweep, setShowSweep] = useState(false);
  const wasLoadingRef = useRef(loading);

  useEffect(() => {
    if (wasLoadingRef.current && !loading) {
      setShowSweep(true);
      const t = window.setTimeout(() => setShowSweep(false), 620);
      wasLoadingRef.current = loading;
      return () => window.clearTimeout(t);
    }
    wasLoadingRef.current = loading;
  }, [loading]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.24, ease: 'easeOut' } }}
            className="relative"
          >
            {skeleton}
            <motion.div
              aria-hidden="true"
              initial={{ x: '-110%' }}
              animate={{ x: '110%' }}
              transition={{ repeat: Infinity, duration: 1.35, ease: 'linear' }}
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(112deg, transparent 20%, rgba(255,255,255,0.68) 48%, transparent 76%)',
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>

      {showSweep && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-110%' }}
          animate={{ x: '125%' }}
          transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'linear-gradient(112deg, transparent 15%, rgba(255,248,220,0.72) 48%, transparent 80%)',
          }}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 6. BUTTON TO PROGRESS
 * Morphs a submit button directly into an inline progress bar on click, then
 * morphs into a checkmark state before returning cleanly to the idle label.
 * ============================================================================ */
export type ProgressButtonStatus = 'idle' | 'loading' | 'success';

interface ProgressSubmitButtonProps {
  status: ProgressButtonStatus;
  idleLabel: React.ReactNode;
  successLabel?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  testId?: string;
  className?: string;
}

export const ProgressSubmitButton: React.FC<ProgressSubmitButtonProps> = ({
  status,
  idleLabel,
  successLabel = 'Saved',
  onClick,
  type = 'button',
  disabled = false,
  testId,
  className = '',
}) => {
  const isLoading = status === 'loading';
  const isSuccess = status === 'success';

  return (
    <motion.button
      type={type}
      data-testid={testId}
      disabled={disabled || isLoading}
      onClick={onClick}
      layout
      animate={{
        borderRadius: isLoading ? 999 : 12,
        paddingLeft: isLoading ? 18 : 20,
        paddingRight: isLoading ? 18 : 20,
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`relative overflow-hidden inline-flex items-center justify-center min-h-[40px] border text-xs sm:text-sm font-bold shadow-xs transition-colors duration-150 ${
        isSuccess
          ? 'bg-emerald-500 border-emerald-600 text-white'
          : 'bg-[#ffd84d] hover:bg-[#ffe06b] border-[#e5be35] text-[#1c1b1b]'
      } ${disabled && !isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.span
            key="progress"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center justify-center w-[96px] h-[6px] rounded-full bg-[#1c1b1b]/15 overflow-hidden"
            aria-label="Working..."
          >
            <motion.span
              className="block h-full w-1/2 rounded-full bg-[#1c1b1b]"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ repeat: Infinity, duration: 0.85, ease: 'easeInOut' }}
            />
          </motion.span>
        ) : isSuccess ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>{successLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-2 whitespace-nowrap"
          >
            {idleLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

/* ============================================================================
 * 7. ORIGIN-AWARE MENU
 * Anchors a dropdown/context menu's transform-origin to the exact click
 * coordinates so it scales & fades out directly from the trigger point.
 * ============================================================================ */
interface OriginAwareMenuProps {
  open: boolean;
  origin: { x: string; y: string };
  className?: string;
  role?: string;
  id?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export const OriginAwareMenu: React.FC<OriginAwareMenuProps> = ({
  open,
  origin,
  className = '',
  role = 'menu',
  id,
  ariaLabel,
  children,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id={id}
          role={role}
          aria-label={ariaLabel}
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: `${origin.x} ${origin.y}` }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* Helper: compute percentage transform-origin inside a menu from a click event */
export function computeMenuOrigin(
  clickEvent: React.MouseEvent<HTMLElement> | null,
  triggerEl: HTMLElement | null,
  menuAlign: 'left' | 'right' = 'left',
  vertical: 'top' | 'bottom' = 'top'
): { x: string; y: string } {
  if (clickEvent && triggerEl) {
    const rect = triggerEl.getBoundingClientRect();
    if (rect.width > 0 && clickEvent.clientX > 0) {
      const pctX = Math.max(
        6,
        Math.min(94, ((clickEvent.clientX - rect.left) / rect.width) * 100)
      );
      return {
        x: `${Math.round(pctX)}%`,
        y: vertical === 'top' ? '0%' : '100%',
      };
    }
  }
  return {
    x: menuAlign === 'right' ? '92%' : '8%',
    y: vertical === 'top' ? '0%' : '100%',
  };
}

/* ============================================================================
 * 8. SEARCH EXPAND
 * Expands a search icon button into an input field by unrolling the container
 * and smoothly shifting adjacent items aside with Framer Motion layout.
 * ============================================================================ */
interface ExpandableSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export const ExpandableSearch: React.FC<ExpandableSearchProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  className = '',
}) => {
  const [expanded, setExpanded] = useState(Boolean(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const isOpen = expanded || value.trim().length > 0;

  useEffect(() => {
    if (isOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`relative flex items-center h-[40px] rounded-xl border bg-white overflow-hidden transition-colors duration-150 ${
        isOpen
          ? 'flex-1 min-w-[200px] border-[#d0c6ae] ring-1 ring-[#ffd84d]/60'
          : 'w-[40px] shrink-0 border-[#e9e5dd] hover:border-[#d0c6ae]'
      } ${className}`}
    >
      <button
        type="button"
        aria-label={isOpen ? ariaLabel : `Open ${ariaLabel}`}
        onClick={() => {
          setExpanded(true);
          inputRef.current?.focus();
        }}
        className="flex items-center justify-center w-[38px] h-[38px] shrink-0 text-[#746e65] hover:text-[#1c1b1b] cursor-pointer"
      >
        <Search className="w-4 h-4" />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="search-input-wrap"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="flex-1 flex items-center min-w-0 pr-1.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onBlur={() => {
                if (!value.trim()) setExpanded(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (value) {
                    onChange('');
                  } else {
                    setExpanded(false);
                    inputRef.current?.blur();
                  }
                }
              }}
              placeholder={placeholder}
              aria-label={ariaLabel}
              className="w-full min-w-0 py-1.5 pr-1 text-sm bg-transparent text-[#1c1b1b] placeholder:text-[#746e65] focus:outline-none"
            />
            <button
              type="button"
              aria-label={value ? 'Clear search' : 'Close search'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (value) {
                  onChange('');
                  inputRef.current?.focus();
                } else {
                  setExpanded(false);
                }
              }}
              className="p-1 rounded-lg text-[#746e65] hover:text-[#1c1b1b] hover:bg-[#f6f3eb] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ============================================================================
 * 10. LIQUID HEART
 * Heart icon with a clipped rising liquid fill, brief sine-wave slosh on
 * completion, and a tiny settle bounce.
 * ============================================================================ */
interface LiquidHeartProps {
  filled: boolean;
  size?: number;
  fillColor?: string;
  strokeColor?: string;
  className?: string;
}

const HEART_PATH =
  'M12 20.5s-7.2-4.35-9.2-8.7C1.2 8.2 3.3 4.5 7 4.5c2.1 0 3.7 1.15 5 2.85 1.3-1.7 2.9-2.85 5-2.85 3.7 0 5.8 3.7 4.2 7.3-2 4.35-9.2 8.7-9.2 8.7z';

export const LiquidHeart: React.FC<LiquidHeartProps> = ({
  filled,
  size = 18,
  fillColor = '#e11d48',
  strokeColor = 'currentColor',
  className = '',
}) => {
  const clipId = useId();
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (filled) setPulseKey((k) => k + 1);
  }, [filled]);

  return (
    <motion.svg
      key={pulseKey}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      initial={filled ? { scale: 1 } : false}
      animate={
        filled
          ? { scale: [1, 1.24, 0.93, 1.04, 1] }
          : { scale: 1 }
      }
      transition={{ duration: 0.48, times: [0, 0.28, 0.56, 0.8, 1], ease: 'easeOut' }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={HEART_PATH} />
        </clipPath>
      </defs>

      {/* Clipped rising liquid fill with sine-wave slosh */}
      <g clipPath={`url(#${clipId})`}>
        <motion.g
          initial={false}
          animate={{
            y: filled ? 0 : 21,
            x: filled ? [0, -2.5, 2, -1, 0] : 0,
          }}
          transition={{
            y: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
            x: { duration: 0.55, times: [0, 0.25, 0.5, 0.75, 1], ease: 'easeInOut' },
          }}
        >
          {/* Sine-wave crest along top edge */}
          <path
            d="M-6 5 Q-1 2.2 4 5 T14 5 T24 5 T34 5 V26 H-6 Z"
            fill={fillColor}
          />
        </motion.g>
      </g>

      {/* Crisp heart outline */}
      <path
        d={HEART_PATH}
        stroke={filled ? fillColor : strokeColor}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </motion.svg>
  );
};
