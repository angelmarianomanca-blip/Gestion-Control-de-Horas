'use client';

import React from 'react';
import { motion } from 'framer-motion';

export function EncabezadoPagina({
  kicker,
  titulo,
  descripcion,
  acciones
}: {
  kicker: string;
  titulo: string;
  descripcion: string;
  acciones?: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sigch-banner-bg no-print mb-5 flex flex-wrap items-end justify-between gap-4 border border-[var(--border-hairline)] px-5 py-6 sm:px-8 sm:py-7"
    >
      <div>
        <span className="micro-label text-[var(--amber-glow)]">{kicker}</span>
        <h1 className="font-editorial mt-1.5 text-2xl sm:text-4xl font-normal uppercase tracking-[0.06em] text-[#f4f5f2] leading-tight">
          {titulo}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-[#b4c2c3]">{descripcion}</p>
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2.5">{acciones}</div>}
    </motion.section>
  );
}
