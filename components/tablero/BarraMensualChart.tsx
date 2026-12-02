'use client';

import React, { useMemo, useState } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartOptions,
  type Plugin
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { List, BarChart3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatearFecha, formatearPesos } from '@/lib/formato';
import type { DiaTablero } from '@/lib/servicios/tablero';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export function BarraMensualChart({
  diasMes,
  mesLabel,
  onSelectDia
}: {
  diasMes: DiaTablero[];
  mesLabel: string;
  onSelectDia: (dia: DiaTablero) => void;
}) {
  const [modoAccesible, setModoAccesible] = useState(false);

  const q1DividerPlugin: Plugin<'bar'> = useMemo(
    () => ({
      id: 'q1DividerSigch',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        if (!scales.x || !chartArea || diasMes.length < 16) return;
        const x15 = scales.x.getPixelForValue(14);
        const x16 = scales.x.getPixelForValue(15);
        const xMid = (x15 + x16) / 2;

        ctx.save();
        ctx.strokeStyle = 'rgba(224, 176, 99, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(xMid, chartArea.top);
        ctx.lineTo(xMid, chartArea.bottom);
        ctx.stroke();

        ctx.fillStyle = '#e0b063';
        ctx.font = '600 9.5px Montserrat, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1.ª Q  |  2.ª Q', xMid, chartArea.top - 7);
        ctx.restore();
      }
    }),
    [diasMes.length]
  );

  const data = useMemo(
    () => ({
      labels: diasMes.map((d) => `${d.dia}${d.esFeriado ? ' ★' : ''}`),
      datasets: [
        {
          label: 'Comunes',
          data: diasMes.map((d) => d.horasComunes),
          backgroundColor: '#5f949b',
          hoverBackgroundColor: '#76aeb5',
          borderRadius: 1,
          stack: 'horas'
        },
        {
          label: 'Nocturnas',
          data: diasMes.map((d) => d.horasNocturnas),
          backgroundColor: '#8c7db8',
          hoverBackgroundColor: '#a696d1',
          borderRadius: 1,
          stack: 'horas'
        },
        {
          label: 'Feriado',
          data: diasMes.map((d) => d.horasFeriado),
          backgroundColor: '#e0b063',
          hoverBackgroundColor: '#ecc37c',
          borderRadius: 1,
          stack: 'horas'
        },
        {
          label: 'Adicionales',
          data: diasMes.map((d) => d.horasAdicionales),
          backgroundColor: '#5ca684',
          hoverBackgroundColor: '#72be9b',
          borderRadius: 1,
          stack: 'horas'
        }
      ]
    }),
    [diasMes]
  );

  const options: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 20 }
      },
      onClick: (_event, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          const dia = diasMes[idx];
          if (dia) onSelectDia(dia);
        }
      },
      onHover: (event, elements) => {
        const canvas = event.native?.target as HTMLCanvasElement | undefined;
        if (canvas) {
          canvas.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#10191c',
          borderColor: 'rgba(224,176,99,0.5)',
          borderWidth: 1,
          titleColor: '#f4f5f2',
          bodyColor: '#b4c2c3',
          padding: 12,
          callbacks: {
            title(items) {
              const dia = diasMes[items[0].dataIndex];
              if (!dia) return '';
              const fer = dia.esFeriado ? ` · ★ ${dia.nombreFeriado ?? 'Feriado'}` : '';
              return `${dia.diaCorto} ${formatearFecha(dia.fecha)}${fer}`;
            },
            afterBody(items) {
              const dia = diasMes[items[0].dataIndex];
              if (!dia) return [];
              const extraMin = dia.jornadas.reduce(
                (s, j) => s + j.extrasAntesMin + j.extrasDespuesMin,
                0
              );
              const lineas = [
                `Total día: ${dia.horasTotal.toFixed(2).replace('.', ',')} h`,
                `Importe estimado: ${formatearPesos(dia.importeEstimado)}`
              ];
              if (extraMin > 0) {
                lineas.push(`Extras solicitadas: +${extraMin} min`);
              }
              lineas.push('Clic para ver / editar jornada');
              return lineas;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: {
            color: (ctx) => (diasMes[ctx.index]?.esFeriado ? '#e0b063' : '#7f9194'),
            font: { family: 'JetBrains Mono, monospace', size: 10 },
            maxRotation: 0,
            autoSkip: false
          }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          suggestedMax: 9,
          grid: { color: 'rgba(244, 245, 242, 0.06)' },
          ticks: {
            color: '#7f9194',
            font: { family: 'JetBrains Mono, monospace', size: 10 },
            callback: (val) => `${val} h`
          }
        }
      }
    }),
    [diasMes, onSelectDia]
  );

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="micro-label text-[var(--amber-glow)]">
            Gráfico mensual interactivo · {mesLabel}
          </span>
          <h2 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.06em]">
            Horas trabajadas por día
          </h2>
          <p className="text-[12px] text-[var(--ink-secondary)]">
            Tocá cualquier barra para abrir el detalle del día, agregar extras o editar tu turno.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#5f949b]" /> Comunes
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#8c7db8]" /> Nocturnas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#e0b063]" /> Feriado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#5ca684]" /> Adicionales
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setModoAccesible((v) => !v)}
            title="Alternar lista accesible por teclado"
          >
            {modoAccesible ? <BarChart3 className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
            {modoAccesible ? 'Ver gráfico' : 'Lista de días'}
          </Button>
        </div>
      </div>

      {!modoAccesible ? (
        <div className="overflow-x-auto pb-2">
          <div className="h-[280px] min-w-[680px] sm:h-[310px] sm:min-w-0">
            <Bar data={data} options={options} plugins={[q1DividerPlugin]} />
          </div>
        </div>
      ) : (
        <div className="grid max-h-[320px] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-7">
          {diasMes.map((d) => (
            <button
              key={d.fecha}
              type="button"
              onClick={() => onSelectDia(d)}
              className={`cursor-pointer border p-2.5 text-left transition-colors hover:border-[var(--amber-glow)] ${
                d.horasTotal > 0
                  ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-deep)] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-xs font-semibold">
                  {d.diaCorto} {String(d.dia).padStart(2, '0')}
                </span>
                {d.esFeriado && <Badge variant="amber">★</Badge>}
              </div>
              <div className="font-mono-num mt-1.5 text-xs text-[var(--ink-primary)]">
                {d.horasTotal > 0 ? `${d.horasTotal.toFixed(2).replace('.', ',')} h` : 'Sin turnos'}
              </div>
              {d.importeEstimado > 0 && (
                <div className="font-mono-num text-[11px] text-[var(--amber-glow)]">
                  {formatearPesos(d.importeEstimado)}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
