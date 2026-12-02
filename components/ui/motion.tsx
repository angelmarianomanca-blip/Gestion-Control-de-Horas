'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Animaciones editoriales GPU suaves con Framer Motion para transiciones de página,
 * entrada escalonada de KPIs y tarjetas, y micro-interacciones táctiles.
 */
export function PaginaAnimada({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: EASE_EDITORIAL }}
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
          transition: { staggerChildren: 0.055 }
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
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.36, ease: EASE_EDITORIAL }
        }
      }}
      className={className}
    >
      {children}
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
    <motion.div
      whileHover={{ y: -2, transition: { duration: 0.18, ease: EASE_EDITORIAL } }}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      onClick={onClick}
      className={cn(
        'border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]',
        className
      )}
    >
      {children}
    </motion.div>
  );
}
