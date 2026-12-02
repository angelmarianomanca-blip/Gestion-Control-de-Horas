'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { CATEGORIAS_MCDONALDS } from '@/lib/dominio/motor-liquidacion';
import { formatearPesos } from '@/lib/formato';

interface PerfilBase {
  nombrePlanilla: string;
  aliasPlanilla: string[];
  legajo: string | null;
  cuil: string | null;
  codigoPuesto: number;
  fechaIngreso: string;
  jornada: 'completa' | 'parcial';
  obraSocial: string;
}

export function SelectorCategoriaMc({
  perfil,
  valoresHoraPorCodigo
}: {
  perfil: PerfilBase | null;
  valoresHoraPorCodigo: Record<number, number>;
}) {
  const router = useRouter();
  const [guardando, setGuardando] = useState<number | null>(null);

  if (!perfil) return null;

  const seleccionar = async (codigo: number) => {
    if (perfil.codigoPuesto === codigo || guardando !== null) return;
    setGuardando(codigo);
    try {
      const res = await fetch('/api/perfil', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombrePlanilla: perfil.nombrePlanilla,
          aliasPlanilla: perfil.aliasPlanilla,
          legajo: perfil.legajo,
          cuil: perfil.cuil,
          codigoPuesto: codigo,
          fechaIngreso: perfil.fechaIngreso,
          jornada: perfil.jornada,
          obraSocial: perfil.obraSocial
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error?.message || 'No se pudo cambiar la categoría.');
        return;
      }
      const cat = CATEGORIAS_MCDONALDS.find((c) => c.codigo === codigo);
      toast.success(`Categoría actualizada a ${cat?.etiqueta ?? `Cód. ${codigo}`}.`);
      router.refresh();
    } finally {
      setGuardando(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="no-print mb-5 flex flex-col justify-between gap-3.5 border border-[var(--border-hairline)] border-l-[3px] border-l-[var(--amber-glow)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center"
    >
      <div>
        <span className="micro-label text-[var(--amber-glow)]">
          Mi Categoría McDonald&apos;s · CCT 329/2000
        </span>
        <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
          Elegí tu categoría para recalcular valor hora y tus recibos quincenales al instante.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {CATEGORIAS_MCDONALDS.map((cat) => {
          const active = Number(perfil.codigoPuesto) === cat.codigo;
          const rate = valoresHoraPorCodigo[cat.codigo];
          return (
            <motion.button
              key={cat.codigo}
              type="button"
              whileTap={{ scale: 0.98 }}
              disabled={guardando !== null}
              onClick={() => seleccionar(cat.codigo)}
              className={`flex min-h-[46px] cursor-pointer flex-row items-center justify-between gap-2 border px-3.5 py-2 text-left transition-all duration-200 sm:flex-col sm:items-start ${
                active
                  ? 'border-[var(--stark-white)] bg-[var(--stark-white)] text-[var(--ink-dark)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">
                {cat.etiqueta}
              </span>
              <span
                className={`font-mono-num text-[12px] ${
                  active ? 'font-semibold text-[#5b441a]' : 'text-[var(--amber-glow)]'
                }`}
              >
                {rate ? `${formatearPesos(rate)}/h` : `Cód. ${cat.codigo}`}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
