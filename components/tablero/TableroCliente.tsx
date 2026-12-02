'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  FileUp,
  Plus,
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
import { SelectorCategoriaMc } from '@/components/compartidos/SelectorCategoriaMc';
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
import type { JornadaPublica } from '@/lib/servicios/jornadas';
import type { DatosTablero, DiaTablero } from '@/lib/servicios/tablero';

interface PerfilPlano {
  nombrePlanilla: string;
  aliasPlanilla: string[];
  legajo: string | null;
  cuil: string | null;
  codigoPuesto: number;
  fechaIngreso: string;
  jornada: 'completa' | 'parcial';
  obraSocial: string;
}

function cambiarMesISO(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function TableroCliente({
  datos,
  perfilCompleto,
  valoresHoraMc
}: {
  datos: DatosTablero;
  perfilCompleto: PerfilPlano | null;
  valoresHoraMc: Record<number, number>;
}) {
  const router = useRouter();
  const [diaSeleccionado, setDiaSeleccionado] = useState<DiaTablero | null>(null);
  const [modalJornadaOpen, setModalJornadaOpen] = useState(false);
  const [jornadaEditar, setJornadaEditar] = useState<JornadaPublica | null>(null);
  const [fechaModal, setFechaModal] = useState<string>(`${datos.mes}-01`);

  const navegarMes = (nuevoMes: string) => {
    router.push(`/?mes=${nuevoMes}`);
  };

  const mesLabel = formatearPeriodo(datos.mes);
  const { indicadores } = datos;

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Tablero mensual · CCT 329/2000"
        titulo={mesLabel}
        descripcion={
          datos.escalaVigente
            ? `Escala vigente: ${datos.escalaVigente.nombre} · Valor hora actual: ${
                datos.perfil.valorHora ? formatearPesos(datos.perfil.valorHora) : 'Sin perfil'
              }`
            : 'Sin escala salarial vigente para este mes.'
        }
        acciones={
          <>
            {/* Bloque arquitectónico blanco ← → inspirado en el diseño editorial */}
            <div className="flex items-center border border-[var(--stark-white)] bg-[var(--stark-white)] text-[var(--ink-dark)]">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => navegarMes(cambiarMesISO(datos.mes, -1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[var(--amber-glow)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num min-w-[92px] border-x border-[#10181a]/15 px-3 text-center text-xs font-semibold">
                {datos.mes}
              </span>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => navegarMes(cambiarMesISO(datos.mes, 1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[var(--amber-glow)]"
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
            <Button asChild variant="default">
              <Link href="/jornadas/importar">
                <FileUp className="h-3.5 w-3.5" />
                Importar PDF
              </Link>
            </Button>
          </>
        }
      />

      {/* Aviso si el perfil laboral está incompleto */}
      {!datos.perfil.completo && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-[var(--border-amber)] bg-[var(--amber-soft)]">
          <div className="flex items-center gap-3">
            <UserCircle2 className="h-5 w-5 text-[var(--amber-glow)]" />
            <div>
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Completá tu perfil laboral para habilitar los cálculos y pre-recibos
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Indicá tu nombre de planilla, categoría McDonald&apos;s y fecha de ingreso.
              </p>
            </div>
          </div>
          <Button asChild variant="amber" size="sm">
            <Link href="/perfil">Completar perfil</Link>
          </Button>
        </Card>
      )}

      {/* Selector rápido de categoría McDonald's */}
      <SelectorCategoriaMc perfil={perfilCompleto} valoresHoraPorCodigo={valoresHoraMc} />

      {/* KPIs principales con entrada escalonada */}
      <ListaEscalonada className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <ItemAnimado>
          <TarjetaInteractiva className="h-full p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label">Horas del mes</span>
              <Badge variant="teal">{indicadores.diasTrabajados} días</Badge>
            </div>
            <p className="font-mono-num mt-2 text-3xl font-medium text-[var(--ink-primary)]">
              {formatearHoras(indicadores.centesimasTotales)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[var(--ink-secondary)]">
              <span>Noct: {formatearHoras(indicadores.centesimasNocturnas)}</span>
              <span>·</span>
              <span className="text-[var(--amber-glow)]">
                Fer: {formatearHoras(indicadores.centesimasFeriado)}
              </span>
              {indicadores.centesimasAdicionales > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[#8ad1af]">
                    Adic: {formatearHoras(indicadores.centesimasAdicionales)}
                  </span>
                </>
              )}
            </div>
          </TarjetaInteractiva>
        </ItemAnimado>

        <ItemAnimado>
          <TarjetaInteractiva className="h-full border-l-2 border-l-[var(--amber-glow)] p-5">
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
                className="uppercase tracking-[0.14em] text-[var(--ink-primary)] underline-offset-4 hover:text-[var(--amber-glow)] hover:underline"
              >
                Ver recibo →
              </Link>
            </div>
          </TarjetaInteractiva>
        </ItemAnimado>

        <ItemAnimado>
          <TarjetaInteractiva className="h-full border-l-2 border-l-[#5f949b] p-5">
            <div className="flex items-center justify-between">
              <span className="micro-label text-[#94c7ce]">2.ª Quincena (16–fin)</span>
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
                className="uppercase tracking-[0.14em] text-[var(--ink-primary)] underline-offset-4 hover:text-[var(--amber-glow)] hover:underline"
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
            <p className="font-mono-num mt-2 text-3xl font-semibold text-[#f4f5f2]">
              {formatearPesos(indicadores.mensual.neto)}
            </p>
            <p className="mt-3 text-[11.5px] text-[var(--ink-secondary)]">
              {indicadores.motivoPresentismo ||
                `Antigüedad Art. 51: ${datos.antiguedad.aniosCumplidos} años (${formatearPorcentajeBp(datos.antiguedad.porcentajeBp)})`}
            </p>
          </TarjetaInteractiva>
        </ItemAnimado>
      </ListaEscalonada>

      {/* Gráfico principal mensual */}
      <BarraMensualChart
        diasMes={datos.diasMes}
        mesLabel={mesLabel}
        onSelectDia={(d) => setDiaSeleccionado(d)}
      />

      {/* Fila inferior: Gráfico anual + Acciones y Antigüedad */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BarraAnualChart
            resumenAnual={datos.resumenAnual}
            mesActivo={datos.mes}
            anio={datos.mes.slice(0, 4)}
            onSelectMes={navegarMes}
          />
        </div>

        <Card className="flex flex-col justify-between gap-4 p-5">
          <div>
            <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
              <Award className="h-3.5 w-3.5" />
              Antigüedad y accesos rápidos
            </span>
            <h3 className="font-editorial mt-1.5 text-2xl font-normal uppercase tracking-[0.06em]">
              {datos.perfil.puestoNombre || 'Puesto sin asignar'}
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {datos.antiguedad.aniosCumplidos} años de antigüedad · Adicional vigente:{' '}
              <strong className="text-[var(--amber-glow)]">
                {formatearPorcentajeBp(datos.antiguedad.porcentajeBp)}
              </strong>
              {datos.antiguedad.proximoSaltoFecha && (
                <> · Próximo salto: {formatearFecha(datos.antiguedad.proximoSaltoFecha)}</>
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
              <Link href={`/jornadas?mes=${datos.mes}`}>
                <FileText className="h-3.5 w-3.5" />
                Ver todas las jornadas del mes
              </Link>
            </Button>
            <Button asChild variant="ghost" className="w-full justify-start">
              <Link href="/convenio">Ver escala CCT 329/2000 vigente</Link>
            </Button>
          </div>
        </Card>
      </div>

      {/* Sheet de detalle del día */}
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

      {/* Modal crear / editar jornada */}
      <ModalJornada
        open={modalJornadaOpen}
        onOpenChange={setModalJornadaOpen}
        jornadaEditar={jornadaEditar}
        fechaInicial={fechaModal}
      />
    </PaginaAnimada>
  );
}
