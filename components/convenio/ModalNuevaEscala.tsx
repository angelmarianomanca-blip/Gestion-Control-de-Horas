'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { accionCrearEscala } from '@/lib/acciones';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CampoFormulario } from '@/components/compartidos/Estados';
import type { EscalaDetalle } from '@/lib/servicios/escalas';

export function ModalNuevaEscala({
  open,
  onOpenChange,
  escalaBase
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  escalaBase: EscalaDetalle;
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(`Escala Paritaria — Nueva Vigencia`);
  const [vigenciaDesde, setVigenciaDesde] = useState('2026-12');
  const [porcentajeAumento, setPorcentajeAumento] = useState('5');
  const [guardando, setGuardando] = useState(false);

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(porcentajeAumento.replace(',', '.'));
    if (!Number.isFinite(pct) || pct < -50 || pct > 200) {
      toast.error('Porcentaje de ajuste inválido.');
      return;
    }

    const factor = 1 + pct / 100;
    const filas = escalaBase.filas.map((f) => ({
      orden: f.orden,
      puestos: f.puestos,
      basicoMensual: Math.round(f.basicoMensual * factor),
      noRemMensual: Math.round(f.noRemMensual * factor),
      valorHora: Math.round(f.valorHora * factor),
      noRemHora: Math.round(f.noRemHora * factor),
      baseObraSocialMensual: Math.round(f.baseObraSocialMensual * factor)
    }));

    const parametros = {
      ...escalaBase.parametros,
      adicNocturnoHora: Math.round(escalaBase.parametros.adicNocturnoHora * factor),
      adicNocturnoNoRemHora: Math.round(escalaBase.parametros.adicNocturnoNoRemHora * factor)
    };

    setGuardando(true);
    try {
      const res = await accionCrearEscala({
        nombre: nombre.trim(),
        convenio: escalaBase.convenio,
        rama: escalaBase.rama,
        vigenciaDesde,
        parcial: false,
        parametros,
        filas
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(`Nueva escala creada con vigencia ${vigenciaDesde}.`);
      onOpenChange(false);
      router.push(`/convenio/versiones/${res.data.id}`);
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        titulo="Nueva Versión de Escala"
        subtitulo="Clona la escala vigente aplicando ajuste paritario"
      >
        <form onSubmit={crear} className="space-y-4">
          <CampoFormulario label="Nombre de la versión *">
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </CampoFormulario>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CampoFormulario label="Vigencia desde (AAAA-MM) *">
              <Input
                type="month"
                value={vigenciaDesde}
                onChange={(e) => setVigenciaDesde(e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario
              label="Ajuste porcentual sobre base (%)"
              hint="Ej. 5 para +5 % o 0 para copiar igual"
            >
              <Input
                className="font-mono-num"
                value={porcentajeAumento}
                onChange={(e) => setPorcentajeAumento(e.target.value)}
              />
            </CampoFormulario>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            Las liquidaciones ya cerradas mantendrán inmutable su escala original. Esta versión aplicará automáticamente a los períodos desde <strong>{vigenciaDesde}</strong>.
          </p>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="amber" disabled={guardando}>
              {guardando ? 'Creando...' : 'Crear versión'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
