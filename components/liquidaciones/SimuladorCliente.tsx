'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FilePlus2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { accionCrearLiquidacion } from '@/lib/acciones';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario, EstadoError } from '@/components/compartidos/Estados';
import { VistaEspejoRecibo } from './VistaEspejoRecibo';
import type { LiquidacionDetallePublica } from '@/lib/servicios/liquidaciones';

export function SimuladorCliente({
  periodoInicial,
  tipoInicial,
  detalleInicial
}: {
  periodoInicial: string;
  tipoInicial: 'q1' | 'q2' | 'mensual';
  detalleInicial: LiquidacionDetallePublica | null;
}) {
  const router = useRouter();
  const [periodo, setPeriodo] = useState(periodoInicial);
  const [tipo, setTipo] = useState<'q1' | 'q2' | 'mensual'>(tipoInicial);
  const [presentismoModo, setPresentismoModo] = useState<'auto' | 'si' | 'no'>('auto');
  const [detalle, setDetalle] = useState<LiquidacionDetallePublica | null>(detalleInicial);
  const [cargando, setCargando] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelado = false;
    const cargar = async () => {
      setCargando(true);
      setErrorMsg('');
      try {
        const res = await fetch(
          `/api/liquidaciones/simulacion?periodo=${encodeURIComponent(periodo)}&tipo=${tipo}&presentismo=${presentismoModo}`
        );
        const json = await res.json().catch(() => null);
        if (cancelado) return;
        if (!res.ok) {
          setErrorMsg(json?.error?.message || 'No se pudo simular la liquidación.');
          setDetalle(null);
          return;
        }
        setDetalle(json?.data ?? json);
      } finally {
        if (!cancelado) setCargando(false);
      }
    };
    cargar();
    return () => {
      cancelado = true;
    };
  }, [periodo, tipo, presentismoModo]);

  const emitirBorrador = async () => {
    setEmitiendo(true);
    try {
      const res = await accionCrearLiquidacion({ periodo, tipo, presentismoModo });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Borrador emitido desde el simulador.');
      router.push(`/liquidaciones/${res.data.id}`);
      router.refresh();
    } finally {
      setEmitiendo(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Motor de cálculo CCT 329/2000 en vivo"
        titulo="Simulador de Pre-Recibo"
        descripcion="Probá cómo impactan tus jornadas, horas extras con gerente y presentismo sin guardar todavía un borrador."
        acciones={
          <>
            <Button asChild variant="ghost">
              <Link href="/liquidaciones">
                <ArrowLeft className="h-3.5 w-3.5" /> Volver a liquidaciones
              </Link>
            </Button>
            <Button
              variant="amber"
              disabled={emitiendo || !detalle}
              onClick={emitirBorrador}
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              {emitiendo ? 'Emitiendo...' : 'Emitir como borrador'}
            </Button>
          </>
        }
      />

      <Card className="no-print grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
        <CampoFormulario label="Período">
          <Input
            type="month"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
          />
        </CampoFormulario>
        <CampoFormulario label="Tramo / Tipo">
          <SelectNative
            value={tipo}
            onChange={(e) => setTipo(e.target.value as 'q1' | 'q2' | 'mensual')}
          >
            <option value="q1">1.ª Quincena (01 al 15)</option>
            <option value="q2">2.ª Quincena (16 a fin de mes)</option>
            <option value="mensual">Mensual completo</option>
          </SelectNative>
        </CampoFormulario>
        <CampoFormulario label="Presentismo Art. 50">
          <SelectNative
            value={presentismoModo}
            onChange={(e) => setPresentismoModo(e.target.value as 'auto' | 'si' | 'no')}
          >
            <option value="auto">Automático</option>
            <option value="si">Con presentismo (14 %)</option>
            <option value="no">Sin presentismo</option>
          </SelectNative>
        </CampoFormulario>
      </Card>

      {cargando && (
        <Card className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--ink-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--amber-glow)]" />
          Calculando conceptos CCT 329/2000...
        </Card>
      )}

      {!cargando && errorMsg && <EstadoError mensaje={errorMsg} />}

      {!cargando && detalle && <VistaEspejoRecibo detalle={detalle} soloSimulacion />}
    </PaginaAnimada>
  );
}
