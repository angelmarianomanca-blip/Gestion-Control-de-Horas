'use client';

import React from 'react';
import { motion } from 'framer-motion';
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
      whileHover={{ y: -2, transition: { duration: 0.12, ease: EASE_SNAPPY } }}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      onClick={onClick}
      className={cn(
        'rounded-2xl bg-[var(--bg-surface)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border-hairline)] transition-all duration-150 hover:ring-[var(--border-strong)]',
        className
      )}
    >
      {children}
    </motion.div>
  );
}
