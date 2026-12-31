'use client';

import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';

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
  const ref = useRef<HTMLElement | null>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const hover = useMotionValue(0);

  const rx = useSpring(useTransform(my, [0, 1], [1.8, -1.8]), { stiffness: 220, damping: 26 });
  const ry = useSpring(useTransform(mx, [0, 1], [-1.8, 1.8]), { stiffness: 220, damping: 26 });
  const glareOpacity = useSpring(hover, { stiffness: 200, damping: 28 });
  const gx = useTransform(mx, [0, 1], ['0%', '100%']);
  const gy = useTransform(my, [0, 1], ['0%', '100%']);
  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, rgba(224, 176, 99, 0.16), transparent 70%)`;

  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onMouseEnter={() => hover.set(1)}
      onMouseLeave={() => {
        hover.set(0);
        mx.set(0.5);
        my.set(0.5);
      }}
      style={{ transformPerspective: 1200, rotateX: rx, rotateY: ry }}
      className="sigch-banner-bg no-print relative mb-4 flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-2xl px-5 py-5 shadow-lg will-change-transform sm:px-7 sm:py-6"
    >
      <motion.div
        aria-hidden="true"
        style={{ background: glareBg, opacity: glareOpacity }}
        className="pointer-events-none absolute inset-0"
      />
      <div className="relative z-10">
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e0b063]">
          {kicker}
        </span>
        <h1 className="font-editorial mt-1 text-2xl sm:text-3xl font-normal uppercase tracking-[0.05em] text-[#f4f5f2] leading-tight">
          {titulo}
        </h1>
        <p className="mt-1 max-w-2xl text-[12.5px] text-[#cfdadb]">{descripcion}</p>
      </div>
      {acciones && <div className="relative z-10 flex flex-wrap items-center gap-2">{acciones}</div>}
    </motion.section>
  );
}
