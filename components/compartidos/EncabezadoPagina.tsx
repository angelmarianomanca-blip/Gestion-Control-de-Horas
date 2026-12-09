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
      className="sigch-banner-bg no-print mb-5 flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-2xl px-5 py-6 shadow-lg sm:px-8 sm:py-7"
    >
      <div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e0b063]">
          {kicker}
        </span>
        <h1 className="font-editorial mt-1.5 text-2xl sm:text-4xl font-normal uppercase tracking-[0.05em] text-[#f4f5f2] leading-tight">
          {titulo}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-[#cfdadb]">{descripcion}</p>
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2.5">{acciones}</div>}
    </motion.section>
  );
}
