'use client';

import React, { useMemo } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { Card } from '@/components/ui/card';
import { formatearPesos } from '@/lib/formato';
import type { ResumenMesAnual } from '@/lib/servicios/tablero';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

export function BarraAnualChart({
  resumenAnual,
  mesActivo,
  anio,
  onSelectMes
}: {
  resumenAnual: ResumenMesAnual[];
  mesActivo: string;
  anio: string;
  onSelectMes: (periodo: string) => void;
}) {
  const data = useMemo(
    () => ({
      labels: resumenAnual.map((m) => m.labelCorto),
      datasets: [
        {
          label: 'Horas del mes',
          data: resumenAnual.map((m) => m.horasTotales),
          backgroundColor: resumenAnual.map((m) =>
            m.periodo === mesActivo ? '#e0b063' : 'rgba(95, 148, 155, 0.55)'
          ),
          hoverBackgroundColor: '#f7f7f4',
          borderRadius: 1
        }
      ]
    }),
    [resumenAnual, mesActivo]
  );

  const options: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_e, els) => {
        if (els.length > 0) {
          const item = resumenAnual[els[0].index];
          if (item) onSelectMes(item.periodo);
        }
      },
      onHover: (e, els) => {
        const canvas = e.native?.target as HTMLCanvasElement | undefined;
        if (canvas) canvas.style.cursor = els.length > 0 ? 'pointer' : 'default';
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#10191c',
          borderColor: 'rgba(224,176,99,0.45)',
          borderWidth: 1,
          callbacks: {
            label(ctx) {
              const item = resumenAnual[ctx.dataIndex];
              if (!item) return '';
              const netoStr =
                item.netoEstimado > 0 ? ` · Neto: ${formatearPesos(item.netoEstimado)}` : '';
              return `${item.horasTotales.toFixed(2).replace('.', ',')} h${netoStr}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: (ctx) => (resumenAnual[ctx.index]?.periodo === mesActivo ? '#e0b063' : '#7f9194'),
            font: { family: 'Montserrat, sans-serif', size: 10, weight: 'bold' }
          }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(244, 245, 242, 0.06)' },
          ticks: {
            color: '#7f9194',
            font: { family: 'JetBrains Mono, monospace', size: 10 },
            callback: (v) => `${v} h`
          }
        }
      }
    }),
    [resumenAnual, mesActivo, onSelectMes]
  );

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="micro-label text-[var(--amber-glow)]">Resumen anual {anio}</span>
          <h2 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.06em]">
            Evolución de horas por mes
          </h2>
        </div>
        <span className="text-[11.5px] text-[var(--ink-muted)]">
          Hacé clic en un mes para cambiar el tablero
        </span>
      </div>
      <div className="h-[200px] sm:h-[220px]">
        <Bar data={data} options={options} />
      </div>
    </Card>
  );
}
