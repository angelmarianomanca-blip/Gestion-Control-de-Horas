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
          return {
            ok: false as const,
            error: `Día ${diaTexto} (Entrada): ${eNorm.error}`
          };
        }
        const sNorm = normalizarHora24Input(t.salida ?? '');
        if (!sNorm.ok) {
          return {
            ok: false as const,
            error: `Día ${diaTexto} (Salida): ${sNorm.error}`
          };
        }
        entrada = eNorm.hora;
        salida = sNorm.hora;

        const pA = parsearDuracionExtra(t.extrasAntesStr);
        if (!pA.ok) {
          return {
            ok: false as const,
            error: `Día ${diaTexto} (Entré antes): ${pA.error}`
          };
        }
        const pD = parsearDuracionExtra(t.extrasDespuesStr);
        if (!pD.ok) {
          return {
            ok: false as const,
            error: `Día ${diaTexto} (Me quedé después): ${pD.error}`
          };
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
    // Guardar cambios locales antes de sumar la nueva semana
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

  const confirmar = async () => {
    setConfirmando(true);
    try {
      const ok = await guardarCambios(true);
      if (!ok) return;

      const res = await fetch(`/api/importaciones/${importacion.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ politicaConflicto: politica })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo confirmar el borrador.');
        return;
      }
      const d = json?.data ?? json;
      toast.success(
        `Jornadas confirmadas (${d.creadas} cargadas${d.omitidas ? `, ${d.omitidas} omitidas` : ''}). Ya podés emitir tu recibo quincenal.`
      );
      router.push('/liquidaciones');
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
      router.push('/jornadas');
      router.refresh();
    } finally {
      setDescartando(false);
    }
  };

  const hayConflictos = turnos.some((t) => t.conflicto);
  const hayCerrados = turnos.some((t) => t.periodoCerrado);

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker={`Borrador de quincena #${importacion.id} · Paso previo al recibo`}
        titulo={importacion.propuesta.nombreDetectado || 'Revisión de Horarios'}
        descripcion={`Archivos acumulados: ${archivos.join(' · ')}. Podés seguir sumando semanas (PDF o fotos), anotar horas extras (ej. 1:30 o 45) y el gerente antes de confirmar.`}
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
                  disabled={sumandoSemana}
                  onClick={() => fileAddRef.current?.click()}
                >
                  {sumandoSemana ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sumando semana...
                    </>
                  ) : (
                    <>
                      <FilePlus2 className="h-3.5 w-3.5" /> + Sumar otra semana (PDF / Foto)
                    </>
                  )}
                </Button>
              </>
            )}
            <Button asChild variant="banner">
              <Link href="/jornadas/importar">
                <ArrowLeft className="h-3.5 w-3.5" /> Borradores
              </Link>
            </Button>
          </>
        }
      />

      {hayCerrados && (
        <Card className="flex items-start gap-3 bg-[var(--danger)]/12 p-4 text-sm text-[var(--accent-danger)]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Algunas fechas pertenecen a una liquidación cerrada. Quitalas de la tabla antes de confirmar.
          </p>
        </Card>
      )}

      {importacion.propuesta.advertencias.length > 0 && (
        <Card className="bg-[var(--amber-soft)] p-4 ring-1 ring-[var(--border-amber)]">
          <span className="micro-label text-[var(--amber-glow)]">Observaciones del archivo</span>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--ink-primary)]">
            {importacion.propuesta.advertencias.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* Barra de controles */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="micro-label">Si ya existe jornada en esa fecha:</span>
          <SelectNative
            className="w-auto min-w-[210px]"
            disabled={!esBorrador}
            value={politica}
            onChange={(e) => setPolitica(e.target.value as 'omitir' | 'reemplazar')}
          >
            <option value="omitir">Omitir fechas existentes</option>
            <option value="reemplazar">Reemplazar con este borrador</option>
          </SelectNative>
          {hayConflictos && (
            <Badge variant="amber">
              <AlertTriangle className="h-3 w-3" /> Hay fechas ya cargadas
            </Badge>
          )}
        </div>

        {esBorrador && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={agregarFila}>
              <Plus className="h-3.5 w-3.5" /> Agregar día
            </Button>
            <Button size="sm" variant="default" disabled={guardando} onClick={() => guardarCambios()}>
              <Save className="h-3.5 w-3.5" /> {guardando ? 'Guardando...' : 'Guardar borrador'}
            </Button>
          </div>
        )}
      </Card>

      {/* Tabla escritorio */}
      <Card className="hidden overflow-x-auto p-0 lg:block">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              <th className="px-3 py-3">Fecha</th>
              <th className="px-3 py-3">Entrada (24h)</th>
              <th className="px-3 py-3">Salida (24h)</th>
              <th className="px-3 py-3 text-center">Franco</th>
              <th className="px-3 py-3">Entré antes</th>
              <th className="px-3 py-3">Me quedé desp.</th>
              <th className="px-3 py-3">Gerente que pidió</th>
              <th className="px-3 py-3 text-right">Real / Est.</th>
              <th className="px-3 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {turnos.map((t, idx) => {
              const pA = parsearDuracionExtra(t.extrasAntesStr);
              const pD = parsearDuracionExtra(t.extrasDespuesStr);
              return (
                <tr
                  key={`${t.fecha}-${idx}`}
                  className={t.periodoCerrado ? 'bg-[var(--danger)]/10' : ''}
                >
                  <td className="px-3 py-2.5">
                    <Input
                      type="date"
                      disabled={!esBorrador}
                      value={t.fecha}
                      onChange={(e) => actualizar(idx, { fecha: e.target.value })}
                      className="min-h-[36px] w-[142px] font-mono-num text-xs"
                    />
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="text-[10.5px] text-[var(--ink-muted)]">
                        {nombreDiaCorto(t.fecha)} {formatearFecha(t.fecha)}
                      </span>
                      {t.esFeriado && <Badge variant="amber">★</Badge>}
                      {t.conflicto && <Badge variant="indigo">Existe</Badge>}
                      {t.periodoCerrado && <Badge variant="danger">Cerrado</Badge>}
                    </div>
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      maxLength={5}
                      placeholder="16:30"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : (t.entrada ?? '')}
                      onChange={(e) => actualizar(idx, { entrada: e.target.value })}
                      className="min-h-[36px] w-[78px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      maxLength={5}
                      placeholder="21:00"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : (t.salida ?? '')}
                      onChange={(e) => actualizar(idx, { salida: e.target.value })}
                      className="min-h-[36px] w-[78px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={!esBorrador}
                      checked={t.esFranco}
                      onChange={(e) => actualizar(idx, { esFranco: e.target.checked })}
                      className="h-4 w-4 accent-[var(--amber-glow)]"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      placeholder="0:00"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : t.extrasAntesStr}
                      onChange={(e) => actualizar(idx, { extrasAntesStr: e.target.value })}
                      className={`min-h-[36px] w-[82px] font-mono-num text-xs ${
                        !pA.ok && !t.esFranco ? 'ring-2 ring-[var(--danger)]' : ''
                      }`}
                    />
                    {!pA.ok && !t.esFranco && (
                      <span className="mt-1 block max-w-[140px] text-[10px] text-[var(--accent-danger)]">
                        {pA.error}
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      placeholder="0:00"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : t.extrasDespuesStr}
                      onChange={(e) => actualizar(idx, { extrasDespuesStr: e.target.value })}
                      className={`min-h-[36px] w-[82px] font-mono-num text-xs ${
                        !pD.ok && !t.esFranco ? 'ring-2 ring-[var(--danger)]' : ''
                      }`}
                    />
                    {!pD.ok && !t.esFranco && (
                      <span className="mt-1 block max-w-[140px] text-[10px] text-[var(--accent-danger)]">
                        {pD.error}
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      placeholder="Nombre gerente"
                      disabled={!esBorrador || t.esFranco}
                      value={t.gerenteAutoriza ?? ''}
                      onChange={(e) => actualizar(idx, { gerenteAutoriza: e.target.value })}
                      className="min-h-[36px] min-w-[140px] text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5 text-right font-mono-num">
                    {t.esFranco ? (
                      <span className="text-xs text-[var(--ink-muted)]">Franco</span>
                    ) : (
                      <>
                        <div className="text-xs">
                          {t.inicioReal || t.entrada}–{t.finReal || t.salida}
                        </div>
                        <div className="text-xs font-semibold text-[var(--amber-glow)]">
                          {formatearPesos(t.importeEstimado)}
                        </div>
                      </>
                    )}
                  </td>

                  <td className="px-3 py-2.5 text-right">
                    {esBorrador && (
                      <Button
                        size="icon"
                        variant="danger"
                        aria-label="Quitar fila"
                        onClick={() => eliminarFila(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Tarjetas táctiles móvil */}
      <div className="space-y-3 lg:hidden">
        {turnos.map((t, idx) => {
          const pA = parsearDuracionExtra(t.extrasAntesStr);
          const pD = parsearDuracionExtra(t.extrasDespuesStr);
          return (
            <Card key={`${t.fecha}-${idx}`} className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-sm font-semibold">
                    {nombreDiaCorto(t.fecha)} {formatearFecha(t.fecha)}
                  </span>
                  {t.esFeriado && <Badge variant="amber">★</Badge>}
                  {t.conflicto && <Badge variant="indigo">Existe</Badge>}
                </div>
                {esBorrador && (
                  <Button size="icon" variant="danger" onClick={() => eliminarFila(idx)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="micro-label block">Fecha</span>
                  <Input
                    type="date"
                    disabled={!esBorrador}
                    value={t.fecha}
                    onChange={(e) => actualizar(idx, { fecha: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 self-end rounded-xl bg-[var(--bg-deep)] px-3 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    disabled={!esBorrador}
                    checked={t.esFranco}
                    onChange={(e) => actualizar(idx, { esFranco: e.target.checked })}
                    className="h-4 w-4 accent-[var(--amber-glow)]"
                  />
                  Es Franco / Libre
                </label>
              </div>

              {!t.esFranco && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="micro-label block">Entrada (24h)</span>
                      <Input
                        type="text"
                        maxLength={5}
                        disabled={!esBorrador}
                        className="font-mono-num"
                        value={t.entrada ?? ''}
                        onChange={(e) => actualizar(idx, { entrada: e.target.value })}
                      />
                    </div>
                    <div>
                      <span className="micro-label block">Salida (24h)</span>
                      <Input
                        type="text"
                        maxLength={5}
                        disabled={!esBorrador}
                        className="font-mono-num"
                        value={t.salida ?? ''}
                        onChange={(e) => actualizar(idx, { salida: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[var(--amber-soft)] p-3 ring-1 ring-[var(--border-amber)]">
                    <div>
                      <span className="micro-label block text-[var(--amber-glow)]">
                        Entré antes (ej. 1:30)
                      </span>
                      <Input
                        type="text"
                        placeholder="0:00"
                        disabled={!esBorrador}
                        className="font-mono-num"
                        value={t.extrasAntesStr}
                        onChange={(e) => actualizar(idx, { extrasAntesStr: e.target.value })}
                      />
                      {!pA.ok && (
                        <span className="mt-1 block text-[10.5px] text-[var(--accent-danger)]">
                          {pA.error}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="micro-label block text-[var(--amber-glow)]">
                        Me quedé desp. (ej. 0:45)
                      </span>
                      <Input
                        type="text"
                        placeholder="0:00"
                        disabled={!esBorrador}
                        className="font-mono-num"
                        value={t.extrasDespuesStr}
                        onChange={(e) => actualizar(idx, { extrasDespuesStr: e.target.value })}
                      />
                      {!pD.ok && (
                        <span className="mt-1 block text-[10.5px] text-[var(--accent-danger)]">
                          {pD.error}
                        </span>
                      )}
                    </div>
                    <div className="col-span-2">
                      <span className="micro-label block text-[var(--amber-glow)]">
                        Gerente que lo pidió
                      </span>
                      <Input
                        disabled={!esBorrador}
                        placeholder="Nombre del gerente"
                        value={t.gerenteAutoriza ?? ''}
                        onChange={(e) => actualizar(idx, { gerenteAutoriza: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}
            </Card>
          );
        })}
      </div>

      {esBorrador && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button variant="danger" onClick={() => setDescartarOpen(true)}>
            <XCircle className="h-4 w-4" /> Descartar borrador
          </Button>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="default" disabled={guardando} onClick={() => guardarCambios()}>
              <Save className="h-4 w-4" /> Guardar y seguir después
            </Button>
            <Button
              variant="amber"
              size="lg"
              disabled={confirmando || turnos.length === 0 || hayCerrados}
              onClick={confirmar}
            >
              <CheckCircle2 className="h-4 w-4" />
              {confirmando
                ? 'Confirmando...'
                : `Confirmar ${turnos.length} jornadas e ir a recibos`}
            </Button>
          </div>
        </div>
      )}

      <DialogoConfirmacion
        open={descartarOpen}
        onOpenChange={setDescartarOpen}
        titulo="Descartar borrador"
        mensaje="¿Seguro que querés descartar este borrador de quincena? No se guardará ninguna jornada."
        confirmarTexto="Descartar"
        peligro
        cargando={descartando}
        onConfirmar={descartar}
      />
    </PaginaAnimada>
  );
}
