'use client';

import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform
} from 'framer-motion';
import { cn } from '@/lib/utils';

const EASE_SNAPPY: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PaginaAnimada({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: EASE_SNAPPY }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ListaEscalonada({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.025 }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ItemAnimado({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.16, ease: EASE_SNAPPY }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Tarjeta con efecto 3D interactivo GPU (inclinación suave + reflejo especular que sigue el cursor).
 * Sin re-renders en React (usa MotionValues nativos a 60fps).
 */
export function Tarjeta3D({
  children,
  className,
  onClick,
  intensidad = 5.5
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  intensidad?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const hover = useMotionValue(0);

  const springCfg = { stiffness: 280, damping: 24, mass: 0.6 };
  const rx = useSpring(useTransform(my, [0, 1], [intensidad, -intensidad]), springCfg);
  const ry = useSpring(useTransform(mx, [0, 1], [-intensidad, intensidad]), springCfg);
  const glareOpacity = useSpring(hover, { stiffness: 220, damping: 26 });

  const glareX = useTransform(mx, [0, 1], ['0%', '100%']);
  const glareY = useTransform(my, [0, 1], ['0%', '100%']);
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, rgba(224, 176, 99, 0.16), transparent 72%)`;

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
  };

  const onEnter = () => hover.set(1);
  const onLeave = () => {
    hover.set(0);
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onClick={onClick}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      style={{
        transformPerspective: 950,
        rotateX: rx,
        rotateY: ry,
        transformStyle: 'preserve-3d'
      }}
      className={cn(
        'relative overflow-hidden rounded-2xl bg-[var(--bg-surface)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border-hairline)] transition-shadow duration-200 hover:shadow-[0_14px_34px_rgba(0,0,0,0.22)] hover:ring-[var(--border-strong)] will-change-transform',
        className
      )}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: glareBg, opacity: glareOpacity }}
        className="pointer-events-none absolute inset-0 z-10"
      />
      <div className="relative z-20" style={{ transform: 'translateZ(12px)' }}>
        {children}
      </div>
    </motion.div>
  );
}

export function TarjetaInteractiva({
  children,
  className,
  onClick
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <Tarjeta3D onClick={onClick} className={className} intensidad={4.5}>
      {children}
    </Tarjeta3D>
  );
}
