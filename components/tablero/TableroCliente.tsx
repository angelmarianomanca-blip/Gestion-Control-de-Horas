'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  Plus,
  Receipt,
  Sparkles,
  UserCircle2
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  ItemAnimado,
  ListaEscalonada,
  PaginaAnimada,
  TarjetaInteractiva
} from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { ModalJornada } from '@/components/jornadas/ModalJornada';
import { BarraMensualChart } from './BarraMensualChart';
import { BarraAnualChart } from './BarraAnualChart';
import { DetalleDiaSheet } from './DetalleDiaSheet';
import {
  formatearFecha,
  formatearHoras,
  formatearPeriodo,
  formatearPesos,
  formatearPorcentajeBp
} from '@/lib/formato';
import type { ResumenBorradorHorarios } from '@/lib/servicios/importaciones-horarios';
import type { JornadaPublica } from '@/lib/servicios/jornadas';
import type { DatosTablero, DiaTablero } from '@/lib/servicios/tablero';

function cambiarMesISO(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function TableroCliente({
  datos,
  borradorActivo = null
}: {
  datos: DatosTablero;
  borradorActivo?: ResumenBorradorHorarios | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mesOptimista, setMesOptimista] = useState(datos.mes);
  const [diaSeleccionado, setDiaSeleccionado] = useState<DiaTablero | null>(null);
  const [modalJornadaOpen, setModalJornadaOpen] = useState(false);
  const [jornadaEditar, setJornadaEditar] = useState<JornadaPublica | null>(null);
  const [fechaModal, setFechaModal] = useState<string>(`${datos.mes}-01`);

  useEffect(() => {
    setMesOptimista(datos.mes);
    router.prefetch(`/?mes=${cambiarMesISO(datos.mes, -1)}`);
    router.prefetch(`/?mes=${cambiarMesISO(datos.mes, 1)}`);
  }, [datos.mes, router]);

  const navegarMes = (nuevoMes: string) => {
    setMesOptimista(nuevoMes);
    startTransition(() => {
      router.push(`/?mes=${nuevoMes}`);
    });
  };

  const mesLabel = formatearPeriodo(datos.mes);
  const { indicadores, ultimoRecibo } = datos;

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Tablero Mensual"
        titulo={mesLabel}
        descripcion={
          datos.escalaVigente
            ? `${datos.escalaVigente.nombre} · Valor hora: ${
                datos.perfil.valorHora ? formatearPesos(datos.perfil.valorHora) : 'Sin perfil'
              }`
            : 'Sin escala salarial vigente para este mes.'
        }
        acciones={
          <>
            <div className="flex items-center overflow-hidden rounded-xl bg-[#f7f7f4] text-[#10181a] shadow-sm">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => navegarMes(cambiarMesISO(mesOptimista, -1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[#e0b063]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num min-w-[88px] border-x border-[#10181a]/15 px-3 text-center text-xs font-semibold">
                {mesOptimista}
                {isPending ? ' …' : ''}
              </span>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => navegarMes(cambiarMesISO(mesOptimista, 1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[#e0b063]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <Button
              variant="amber"
              onClick={() => {
                setJornadaEditar(null);
                setFechaModal(`${datos.mes}-01`);
                setModalJornadaOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva jornada
            </Button>
            <Button asChild variant="banner">
              <Link href="/jornadas/importar">
                <FileUp className="h-3.5 w-3.5" />
                Cargar PDF / Foto
              </Link>
            </Button>
          </>
        }
      />

      {/* Aviso si el perfil laboral está incompleto */}
      {!datos.perfil.completo && (
        <Card className="flex flex-wrap items-center justify-between gap-3 bg-[var(--amber-soft)] ring-1 ring-[var(--border-amber)]">
          <div className="flex items-center gap-3">
            <UserCircle2 className="h-5 w-5 text-[var(--amber-glow)]" />
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Completá tu perfil laboral para habilitar tus cálculos y recibos
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Elegí tu categoría (Empleado Principal, A o B) y fecha de ingreso.
              </p>
            </div>
          </div>
          <Button asChild variant="amber" size="sm">
            <Link href="/perfil">Completar perfil</Link>
          </Button>
        </Card>
      )}

      {/* Aviso de borrador de quincena en progreso */}
      {borradorActivo && (
        <Card className="flex flex-wrap items-center justify-between gap-3 bg-[var(--amber-soft)] p-4 ring-1 ring-[var(--border-amber)]">
          <div>
            <span className="micro-label text-[var(--amber-glow)]">
              Borrador de quincena en curso
            </span>
            <p className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
              Tenés {borradorActivo.cantidadTurnos} días cargados ({borradorActivo.archivosAgregados.length}{' '}
              {borradorActivo.archivosAgregados.length === 1 ? 'semana' : 'semanas'}) listos para seguir sumando horarios o emitir tu recibo.
            </p>
          </div>
          <Button asChild variant="amber" size="sm">
            <Link href={`/jornadas/importar/${borradorActivo.id}`}>
              <FolderOpen className="h-3.5 w-3.5" /> Continuar borrador
            </Link>
          </Button>
        </Card>
      )}

      {/* KPIs principales */}
      <ListaEscalonada className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ItemAnimado>
          <TarjetaInteractiva className="h-full p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label">Horas del mes</span>
              <Badge variant="teal">{indicadores.diasTrabajados} días</Badge>
            </div>
            <p className="font-mono-num mt-2 text-3xl font-medium text-[var(--ink-primary)]">
              {formatearHoras(indicadores.centesimasTotales)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11.5px] text-[var(--ink-secondary)]">
              <span>Noct: {formatearHoras(indicadores.centesimasNocturnas)}</span>
              <span>·</span>
              <span className="text-[var(--amber-glow)]">
                Fer: {formatearHoras(indicadores.centesimasFeriado)}
              </span>
              {indicadores.centesimasAdicionales > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[var(--accent-emerald)]">
                    Ext: {formatearHoras(indicadores.centesimasAdicionales)}
                  </span>
                </>
              )}
            </div>
          </TarjetaInteractiva>
        </ItemAnimado>

        <ItemAnimado>
          <TarjetaInteractiva className="h-full p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label text-[var(--amber-glow)]">1.ª Quincena (01–15)</span>
              <Badge variant={indicadores.q1.cerrada ? 'emerald' : 'amber'}>
                {indicadores.q1.cerrada ? 'Cerrada' : 'Estimado'}
              </Badge>
            </div>
            <p className="font-mono-num mt-2 text-3xl font-medium text-[var(--amber-glow)]">
              {formatearPesos(indicadores.q1.neto)}
            </p>
            <div className="mt-3 flex items-center justify-between text-[11.5px] text-[var(--ink-secondary)]">
              <span>Bruto: {formatearPesos(indicadores.q1.bruto)}</span>
              <Link
                href={
                  indicadores.q1.liquidacionId
                    ? `/liquidaciones/${indicadores.q1.liquidacionId}`
                    : `/liquidaciones/simulador?periodo=${datos.mes}&tipo=q1`
                }
                className="font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)] underline-offset-4 hover:text-[var(--amber-glow)] hover:underline"
              >
                Ver recibo →
              </Link>
            </div>
          </TarjetaInteractiva>
        </ItemAnimado>

        <ItemAnimado>
          <TarjetaInteractiva className="h-full p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label text-[var(--accent-teal)]">2.ª Quincena (16–fin)</span>
              <Badge variant={indicadores.q2.cerrada ? 'emerald' : 'teal'}>
                {indicadores.q2.cerrada ? 'Cerrada' : 'Estimado'}
              </Badge>
            </div>
            <p className="font-mono-num mt-2 text-3xl font-medium text-[var(--ink-primary)]">
              {formatearPesos(indicadores.q2.neto)}
            </p>
            <div className="mt-3 flex items-center justify-between text-[11.5px] text-[var(--ink-secondary)]">
              <span>Bruto: {formatearPesos(indicadores.q2.bruto)}</span>
              <Link
                href={
                  indicadores.q2.liquidacionId
                    ? `/liquidaciones/${indicadores.q2.liquidacionId}`
                    : `/liquidaciones/simulador?periodo=${datos.mes}&tipo=q2`
                }
                className="font-medium uppercase tracking-[0.12em] text-[var(--ink-primary)] underline-offset-4 hover:text-[var(--amber-glow)] hover:underline"
              >
                Ver recibo →
              </Link>
            </div>
          </TarjetaInteractiva>
        </ItemAnimado>

        <ItemAnimado>
          <TarjetaInteractiva className="h-full bg-[var(--bg-elevated)] p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label">Neto mensual est.</span>
              {indicadores.presentismoOk ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Presentismo OK
                </Badge>
              ) : (
                <Badge variant="danger">
                  <AlertTriangle className="h-3 w-3" /> Sin pres.
                </Badge>
              )}
            </div>
            <p className="font-mono-num mt-2 text-3xl font-semibold text-[var(--ink-primary)]">
              {formatearPesos(indicadores.mensual.neto)}
            </p>
            <p className="mt-3 text-[11.5px] text-[var(--ink-secondary)]">
              {indicadores.motivoPresentismo ||
                `Antigüedad: ${datos.antiguedad.aniosCumplidos} años (${formatearPorcentajeBp(datos.antiguedad.porcentajeBp)})`}
            </p>
          </TarjetaInteractiva>
        </ItemAnimado>
      </ListaEscalonada>

      {/* Tarjeta de Último Recibo Emitido + Accesos útiles */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col justify-between gap-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
                <Receipt className="h-3.5 w-3.5" />
                Último recibo emitido
              </span>
              {ultimoRecibo ? (
                <>
                  <h2 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.04em]">
                    {formatearPeriodo(ultimoRecibo.periodo, ultimoRecibo.tipo)}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Emitido el {formatearFecha(ultimoRecibo.cerradaAt ?? ultimoRecibo.createdAt)} ·
                    Bruto: {formatearPesos(ultimoRecibo.bruto)}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.04em]">
                    Todavía no emitiste recibos
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Cargá tus horarios semanales (PDF o foto), anotá tus horas extras y emití tu primer pre-recibo quincenal.
                  </p>
                </>
              )}
            </div>

            {ultimoRecibo && (
              <div className="text-right">
                <Badge variant={ultimoRecibo.estado === 'cerrada' ? 'emerald' : 'amber'}>
                  {ultimoRecibo.estado === 'cerrada' ? 'Cerrado' : 'Borrador'}
                </Badge>
                <p className="font-mono-num mt-1.5 text-2xl font-semibold text-[var(--amber-glow)]">
                  {formatearPesos(ultimoRecibo.neto)}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[var(--border-hairline)] pt-4">
            {ultimoRecibo ? (
              <>
                <Button asChild variant="primary" size="sm">
                  <Link href={`/liquidaciones/${ultimoRecibo.id}`}>
                    <FileText className="h-3.5 w-3.5" /> Abrir recibo
                  </Link>
                </Button>
                <Button asChild variant="default" size="sm">
                  <a href={`/api/liquidaciones/${ultimoRecibo.id}/pdf`} download>
                    <Download className="h-3.5 w-3.5" /> Descargar PDF
                  </a>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/liquidaciones">Ver historial completo →</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="amber" size="sm">
                  <Link href="/jornadas/importar">
                    <FileUp className="h-3.5 w-3.5" /> Subir horarios (PDF / Foto)
                  </Link>
                </Button>
                <Button asChild variant="default" size="sm">
                  <Link href={`/liquidaciones/simulador?periodo=${datos.mes}&tipo=q1`}>
                    <Sparkles className="h-3.5 w-3.5" /> Simular recibo
                  </Link>
                </Button>
              </>
            )}
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4 p-5">
          <div>
            <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
              <Award className="h-3.5 w-3.5" />
              Tu categoría y antigüedad
            </span>
            <h3 className="font-editorial mt-1.5 text-2xl font-normal uppercase tracking-[0.04em]">
              {datos.perfil.puestoNombre || 'Sin categoría'}
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {datos.antiguedad.aniosCumplidos} años · Adicional:{' '}
              <strong className="text-[var(--amber-glow)]">
                {formatearPorcentajeBp(datos.antiguedad.porcentajeBp)}
              </strong>
              {datos.antiguedad.proximoSaltoFecha && (
                <> · Próximo aumento: {formatearFecha(datos.antiguedad.proximoSaltoFecha)}</>
              )}
            </p>
          </div>

          <div className="space-y-2">
            <Button asChild variant="primary" className="w-full justify-start">
              <Link href={`/liquidaciones/simulador?periodo=${datos.mes}&tipo=q1`}>
                <Sparkles className="h-3.5 w-3.5" />
                Simular pre-recibo quincenal
              </Link>
            </Button>
            <Button asChild variant="default" className="w-full justify-start">
              <Link href="/perfil">Cambiar categoría en Mi Perfil</Link>
            </Button>
          </div>
        </Card>
      </div>

      {/* Gráfico principal mensual */}
      <BarraMensualChart
        diasMes={datos.diasMes}
        mesLabel={mesLabel}
        onSelectDia={(d) => setDiaSeleccionado(d)}
      />

      {/* Gráfico anual */}
      <BarraAnualChart
        resumenAnual={datos.resumenAnual}
        mesActivo={datos.mes}
        anio={datos.mes.slice(0, 4)}
        onSelectMes={navegarMes}
      />

      <DetalleDiaSheet
        dia={diaSeleccionado}
        open={Boolean(diaSeleccionado)}
        onOpenChange={(v) => !v && setDiaSeleccionado(null)}
        onAgregarEnFecha={(f) => {
          setJornadaEditar(null);
          setFechaModal(f);
          setModalJornadaOpen(true);
        }}
        onEditarJornada={(j) => {
          setJornadaEditar(j);
          setFechaModal(j.fecha);
          setModalJornadaOpen(true);
        }}
      />

      <ModalJornada
        open={modalJornadaOpen}
        onOpenChange={setModalJornadaOpen}
        jornadaEditar={jornadaEditar}
        fechaInicial={fechaModal}
      />
    </PaginaAnimada>
  );
}
