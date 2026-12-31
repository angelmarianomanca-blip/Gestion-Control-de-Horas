'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FilePlus2,
  Loader2,
  Lock,
  Plus,
  Receipt,
  Save,
  Trash2,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { DialogoConfirmacion, InsigniaEstado } from '@/components/compartidos/Estados';
import {
  formatearExtraParaInput,
  formatearFecha,
  formatearPesos,
  nombreDiaCorto,
  normalizarHora24Input,
  parsearDuracionExtra
} from '@/lib/formato';
import type { TurnoPropuestaEnriquecido } from '@/lib/servicios/importaciones-horarios';

interface DatosImportacion {
  id: number;
  archivoNombre: string;
  estado: 'borrador' | 'confirmada' | 'descartada';
  modelo: string;
  propuesta: {
    nombreDetectado: string;
    coincidencia: number;
    politicaConflicto: 'omitir' | 'reemplazar';
    turnos: TurnoPropuestaEnriquecido[];
    advertencias: string[];
    archivosAgregados?: string[];
  };
}

interface TurnoEditable extends TurnoPropuestaEnriquecido {
  extrasAntesStr: string;
  extrasDespuesStr: string;
}

function enriquecerConStrings(lista: TurnoPropuestaEnriquecido[]): TurnoEditable[] {
  return lista.map((t) => ({
    ...t,
    extrasAntesStr: formatearExtraParaInput(t.extrasAntesMin),
    extrasDespuesStr: formatearExtraParaInput(t.extrasDespuesMin)
  }));
}

export function TablaRevisionHorarios({
  importacion
}: {
  importacion: DatosImportacion;
}) {
  const router = useRouter();
  const fileAddRef = useRef<HTMLInputElement | null>(null);

  const [turnos, setTurnos] = useState<TurnoEditable[]>(() =>
    enriquecerConStrings(importacion.propuesta.turnos)
  );
  const [archivos, setArchivos] = useState<string[]>(
    importacion.propuesta.archivosAgregados?.length
      ? importacion.propuesta.archivosAgregados
      : [importacion.archivoNombre]
  );
  const [politica, setPolitica] = useState<'omitir' | 'reemplazar'>(
    importacion.propuesta.politicaConflicto
  );
  const [guardando, setGuardando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [sumandoSemana, setSumandoSemana] = useState(false);
  const [descartarOpen, setDescartarOpen] = useState(false);
  const [descartando, setDescartando] = useState(false);

  const esBorrador = importacion.estado === 'borrador';

  const actualizar = (idx: number, patch: Partial<TurnoEditable>) => {
    setTurnos((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const eliminarFila = (idx: number) => {
    setTurnos((prev) => prev.filter((_, i) => i !== idx));
  };

  const agregarFila = () => {
    const ultimaFecha = turnos[turnos.length - 1]?.fecha ?? '2026-11-01';
    setTurnos((prev) => [
      ...prev,
      {
        fecha: ultimaFecha,
        entrada: '16:30',
        salida: '21:00',
        esFranco: false,
        esVacaciones: false,
        extrasAntesMin: 0,
        extrasDespuesMin: 0,
        extrasAntesStr: '',
        extrasDespuesStr: '',
        gerenteAutoriza: '',
        confianza: 1,
        textoOriginal: 'Manual',
        inicioReal: '16:30',
        finReal: '21:00',
        minutosTotales: 270,
        minutosNocturnos: 0,
        minutosFeriado: 0,
        minutosAdicionales: 0,
        esFeriado: false,
        nombreFeriado: null,
        importeEstimado: 0,
        conflicto: false,
        periodoCerrado: false
      }
    ]);
  };

  const validarYSerializar = () => {
    const serializados = [];
    for (let i = 0; i < turnos.length; i++) {
      const t = turnos[i];
      const diaTexto = formatearFecha(t.fecha);
      let entrada: string | null = null;
      let salida: string | null = null;
      let extA = 0;
      let extD = 0;

      if (!t.esFranco) {
        const eNorm = normalizarHora24Input(t.entrada ?? '');
        if (!eNorm.ok) {
          return { ok: false as const, error: `Día ${diaTexto} (Entrada): ${eNorm.error}` };
        }
        const sNorm = normalizarHora24Input(t.salida ?? '');
        if (!sNorm.ok) {
          return { ok: false as const, error: `Día ${diaTexto} (Salida): ${sNorm.error}` };
        }
        entrada = eNorm.hora;
        salida = sNorm.hora;

        const pA = parsearDuracionExtra(t.extrasAntesStr);
        if (!pA.ok) {
          return { ok: false as const, error: `Día ${diaTexto} (Entré antes): ${pA.error}` };
        }
        const pD = parsearDuracionExtra(t.extrasDespuesStr);
        if (!pD.ok) {
          return { ok: false as const, error: `Día ${diaTexto} (Me quedé desp.): ${pD.error}` };
        }
        extA = pA.minutos;
        extD = pD.minutos;
      }

      serializados.push({
        fecha: t.fecha,
        entrada,
        salida,
        esFranco: Boolean(t.esFranco),
        esVacaciones: Boolean(t.esVacaciones),
        extrasAntesMin: extA,
        extrasDespuesMin: extD,
        gerenteAutoriza: t.gerenteAutoriza?.trim() || '',
        confianza: t.confianza ?? 1,
        textoOriginal: t.textoOriginal ?? ''
      });
    }
    return { ok: true as const, turnos: serializados };
  };

  const guardarCambios = async (silencioso = false) => {
    const valid = validarYSerializar();
    if (!valid.ok) {
      toast.error(valid.error);
      return false;
    }

    setGuardando(true);
    try {
      const res = await fetch(`/api/importaciones/${importacion.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          politicaConflicto: politica,
          turnos: valid.turnos
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudieron guardar los cambios.');
        return false;
      }
      const nuevosTurnos = json?.propuesta?.turnos ?? json?.data?.propuesta?.turnos;
      if (nuevosTurnos) {
        setTurnos(enriquecerConStrings(nuevosTurnos));
      }
      if (!silencioso) toast.success('Borrador guardado y recalculado.');
      return true;
    } finally {
      setGuardando(false);
    }
  };

  const sumarOtraSemana = async (file: File) => {
    const ok = await guardarCambios(true);
    if (!ok) return;

    setSumandoSemana(true);
    try {
      const fd = new FormData();
      fd.append('archivo', file);
      fd.append('nombreObjetivo', importacion.propuesta.nombreDetectado);
      fd.append('importacionId', String(importacion.id));
      const mesRef = turnos[0]?.fecha?.slice(0, 7);
      if (mesRef) fd.append('mesSugerido', mesRef);

      const res = await fetch('/api/jornadas/importar', {
        method: 'POST',
        body: fd
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo leer la nueva semana.');
        return;
      }
      const prop = json?.propuesta ?? json?.data?.importacion?.propuesta;
      if (prop?.turnos) {
        setTurnos(enriquecerConStrings(prop.turnos));
        if (prop.archivosAgregados) setArchivos(prop.archivosAgregados);
        toast.success(`Semana agregada desde «${file.name}» al mismo borrador.`);
        router.refresh();
      }
    } finally {
      setSumandoSemana(false);
      if (fileAddRef.current) fileAddRef.current.value = '';
    }
  };

  const confirmar = async (emitirRecibo: boolean) => {
    setConfirmando(true);
    try {
      const ok = await guardarCambios(true);
      if (!ok) return;

      const res = await fetch(`/api/importaciones/${importacion.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ politicaConflicto: politica, emitirRecibo })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo confirmar el borrador.');
        return;
      }
      const d = json?.data ?? json;
      if (emitirRecibo && d.liquidacionId) {
        toast.success(
          `Recibo emitido y ${d.creadas} jornadas guardadas para tu control.`
        );
        router.push(`/liquidaciones/${d.liquidacionId}`);
      } else {
        toast.success(
          `Jornadas guardadas (${d.creadas} cargadas${d.omitidas ? `, ${d.omitidas} omitidas` : ''}).`
        );
        router.push('/jornadas');
      }
      router.refresh();
    } finally {
      setConfirmando(false);
    }
  };

  const descartar = async () => {
    setDescartando(true);
    try {
      const res = await fetch(`/api/importaciones/${importacion.id}/descartar`, {
        method: 'POST'
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        toast.error(json?.error?.message || 'No se pudo descartar.');
        return;
      }
      toast.success('Borrador descartado.');
      router.push('/jornadas/importar');
      router.refresh();
    } finally {
      setDescartando(false);
    }
  };

  const hayConflictos = turnos.some((t) => t.conflicto);
  const hayCerrados = turnos.some((t) => t.periodoCerrado);
  const totalEstimado = turnos.reduce((s, t) => s + (t.esFranco ? 0 : t.importeEstimado), 0);

  return (
    <PaginaAnimada className="space-y-4">
      <EncabezadoPagina
        kicker={`Borrador de quincena #${importacion.id} · ${turnos.length} días`}
        titulo={importacion.propuesta.nombreDetectado || 'Revisión de Horarios'}
        descripcion={`Archivos: ${archivos.join(' · ')} · Al emitir el recibo, todas estas horas quedan guardadas en tu recibo y en Jornadas para controlarlas siempre.`}
        acciones={
          <>
            <InsigniaEstado estado={importacion.estado} />
            {esBorrador && (
              <>
                <input
                  ref={fileAddRef}
                  type="file"
                  accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) sumarOtraSemana(f);
                  }}
                />
                <Button
                  variant="amber"
                  size="sm"
                  disabled={sumandoSemana}
                  onClick={() => fileAddRef.current?.click()}
                >
                  {sumandoSemana ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sumando...
                    </>
                  ) : (
                    <>
                      <FilePlus2 className="h-3.5 w-3.5" /> + Sumar semana (PDF/Foto)
                    </>
                  )}
                </Button>
              </>
            )}
            <Button asChild variant="banner" size="sm">
              <Link href="/jornadas/importar">
                <ArrowLeft className="h-3.5 w-3.5" /> Borradores
              </Link>
            </Button>
          </>
        }
      />

      {hayCerrados && (
        <div className="flex items-center gap-2.5 rounded-xl bg-[var(--danger)]/12 px-4 py-3 text-xs text-[var(--accent-danger)]">
          <Lock className="h-4 w-4 shrink-0" />
          Algunas fechas pertenecen a un recibo cerrado. Quitalas antes de confirmar.
        </div>
      )}

      {/* Barra compacta superior */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-soft)] ring-1 ring-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="text-[var(--ink-secondary)]">Si ya existe la fecha:</span>
          <SelectNative
            className="min-h-[34px] w-auto py-1 text-xs"
            disabled={!esBorrador}
            value={politica}
            onChange={(e) => setPolitica(e.target.value as 'omitir' | 'reemplazar')}
          >
            <option value="omitir">Omitir existentes</option>
            <option value="reemplazar">Reemplazar existentes</option>
          </SelectNative>
          {hayConflictos && (
            <Badge variant="amber">
              <AlertTriangle className="h-3 w-3" /> Fechas ya cargadas
            </Badge>
          )}
          <span className="font-mono-num ml-1 font-semibold text-[var(--amber-glow)]">
            Est. acumulado: {formatearPesos(totalEstimado)}
          </span>
        </div>

        {esBorrador && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={agregarFila}>
              <Plus className="h-3.5 w-3.5" /> Agregar día
            </Button>
            <Button size="sm" variant="default" disabled={guardando} onClick={() => guardarCambios()}>
              <Save className="h-3.5 w-3.5" /> {guardando ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        )}
      </div>

      {/* Lista sencilla en líneas horizontales compactas */}
      <Card className="overflow-x-auto p-0">
        <div className="min-w-[820px] divide-y divide-[var(--border-hairline)]">
          {/* Cabecera compacta */}
          <div className="grid grid-cols-[150px_76px_76px_54px_78px_78px_1fr_115px_36px] items-center gap-2 bg-[var(--bg-deep)] px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            <span>Fecha</span>
            <span>Entrada</span>
            <span>Salida</span>
            <span className="text-center">Franco</span>
            <span>Antes</span>
            <span>Después</span>
            <span>Gerente</span>
            <span className="text-right">Real / Est.</span>
            <span />
          </div>

          {turnos.map((t, idx) => {
            const pA = parsearDuracionExtra(t.extrasAntesStr);
            const pD = parsearDuracionExtra(t.extrasDespuesStr);
            return (
              <div
                key={`${t.fecha}-${idx}`}
                className={`grid grid-cols-[150px_76px_76px_54px_78px_78px_1fr_115px_36px] items-center gap-2 px-3 py-2 text-xs transition-colors hover:bg-[var(--bg-elevated)]/50 ${
                  t.periodoCerrado ? 'bg-[var(--danger)]/10' : ''
                }`}
              >
                <div>
                  <Input
                    type="date"
                    disabled={!esBorrador}
                    value={t.fecha}
                    onChange={(e) => actualizar(idx, { fecha: e.target.value })}
                    className="min-h-[34px] px-2 py-1 font-mono-num text-[11.5px]"
                  />
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--ink-muted)]">
                    <span>
                      {nombreDiaCorto(t.fecha)} {formatearFecha(t.fecha).slice(0, 5)}
                    </span>
                    {t.esFeriado && <span className="text-[var(--amber-glow)]">★</span>}
                    {t.conflicto && <span className="text-[var(--accent-indigo)]">• existe</span>}
                  </div>
                </div>

                <Input
                  type="text"
                  maxLength={5}
                  placeholder="16:30"
                  disabled={!esBorrador || t.esFranco}
                  value={t.esFranco ? '' : (t.entrada ?? '')}
                  onChange={(e) => actualizar(idx, { entrada: e.target.value })}
                  className="min-h-[34px] px-2 py-1 font-mono-num text-xs"
                />

                <Input
                  type="text"
                  maxLength={5}
                  placeholder="21:00"
                  disabled={!esBorrador || t.esFranco}
                  value={t.esFranco ? '' : (t.salida ?? '')}
                  onChange={(e) => actualizar(idx, { salida: e.target.value })}
                  className="min-h-[34px] px-2 py-1 font-mono-num text-xs"
                />

                <div className="flex justify-center">
                  <input
                    type="checkbox"
                    disabled={!esBorrador}
                    checked={t.esFranco}
                    onChange={(e) => actualizar(idx, { esFranco: e.target.checked })}
                    className="h-4 w-4 accent-[var(--amber-glow)]"
                  />
                </div>

                <Input
                  type="text"
                  placeholder="0:00"
                  title={!pA.ok && !t.esFranco ? pA.error : 'Ej. 1:30 o 30'}
                  disabled={!esBorrador || t.esFranco}
                  value={t.esFranco ? '' : t.extrasAntesStr}
                  onChange={(e) => actualizar(idx, { extrasAntesStr: e.target.value })}
                  className={`min-h-[34px] px-2 py-1 font-mono-num text-xs ${
                    !pA.ok && !t.esFranco ? 'ring-2 ring-[var(--danger)]' : ''
                  }`}
                />

                <Input
                  type="text"
                  placeholder="0:00"
                  title={!pD.ok && !t.esFranco ? pD.error : 'Ej. 0:45 o 45'}
                  disabled={!esBorrador || t.esFranco}
                  value={t.esFranco ? '' : t.extrasDespuesStr}
                  onChange={(e) => actualizar(idx, { extrasDespuesStr: e.target.value })}
                  className={`min-h-[34px] px-2 py-1 font-mono-num text-xs ${
                    !pD.ok && !t.esFranco ? 'ring-2 ring-[var(--danger)]' : ''
                  }`}
                />

                <Input
                  placeholder="Gerente"
                  disabled={!esBorrador || t.esFranco}
                  value={t.gerenteAutoriza ?? ''}
                  onChange={(e) => actualizar(idx, { gerenteAutoriza: e.target.value })}
                  className="min-h-[34px] px-2.5 py-1 text-xs"
                />

                <div className="text-right font-mono-num leading-tight">
                  {t.esFranco ? (
                    <span className="text-[11px] text-[var(--ink-muted)]">Franco</span>
                  ) : (
                    <>
                      <div className="text-[11px]">
                        {t.inicioReal || t.entrada}–{t.finReal || t.salida}
                      </div>
                      <div className="text-[11.5px] font-semibold text-[var(--amber-glow)]">
                        {formatearPesos(t.importeEstimado)}
                      </div>
                    </>
                  )}
                </div>

                <div className="flex justify-end">
                  {esBorrador && (
                    <button
                      type="button"
                      aria-label="Quitar día"
                      onClick={() => eliminarFila(idx)}
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--danger)]/15 hover:text-[var(--accent-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {esBorrador && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button variant="danger" size="sm" onClick={() => setDescartarOpen(true)}>
            <XCircle className="h-3.5 w-3.5" /> Descartar
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              size="sm"
              disabled={confirmando || turnos.length === 0 || hayCerrados}
              onClick={() => confirmar(false)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Solo guardar horas
            </Button>
            <Button
              variant="amber"
              disabled={confirmando || turnos.length === 0 || hayCerrados}
              onClick={() => confirmar(true)}
            >
              <Receipt className="h-4 w-4" />
              {confirmando ? 'Emitiendo...' : 'Confirmar y emitir recibo'}
            </Button>
          </div>
        </div>
      )}

      <DialogoConfirmacion
        open={descartarOpen}
        onOpenChange={setDescartarOpen}
        titulo="Descartar borrador"
        mensaje="¿Seguro que querés descartar este borrador? No se guardará ninguna jornada."
        confirmarTexto="Descartar"
        peligro
        cargando={descartando}
        onConfirmar={descartar}
      />
    </PaginaAnimada>
  );
}
