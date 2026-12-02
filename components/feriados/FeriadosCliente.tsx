'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Edit3, Plus, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { accionCrearFeriado, accionEditarFeriado } from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario } from '@/components/compartidos/Estados';
import { formatearFecha, nombreDiaSemana } from '@/lib/formato';
import type { FeriadoDominio } from '@/lib/dominio/feriados-reglas';

export function FeriadosCliente({
  anio,
  feriados,
  esAdmin
}: {
  anio: number;
  feriados: FeriadoDominio[];
  esAdmin: boolean;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<FeriadoDominio | null>(null);
  const [fecha, setFecha] = useState(`${anio}-01-01`);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<FeriadoDominio['tipo']>('nacional');
  const [aplicaRecargo, setAplicaRecargo] = useState(true);
  const [activo, setActivo] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const abrirNuevo = () => {
    setEditando(null);
    setFecha(`${anio}-05-01`);
    setNombre('');
    setTipo('nacional');
    setAplicaRecargo(true);
    setActivo(true);
    setModalOpen(true);
  };

  const abrirEditar = (f: FeriadoDominio) => {
    setEditando(f);
    setFecha(f.fecha);
    setNombre(f.nombre);
    setTipo(f.tipo);
    setAplicaRecargo(f.aplicaRecargo);
    setActivo(f.activo);
    setModalOpen(true);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const payload = {
        fecha,
        nombre: nombre.trim(),
        tipo,
        aplicaRecargo,
        activo
      };
      const res =
        editando && typeof editando.id === 'number' && editando.id > 0
          ? await accionEditarFeriado(editando.id, payload)
          : await accionCrearFeriado(payload);

      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      const cant = res.data.jornadasReclasificadas;
      toast.success(
        cant > 0
          ? `Feriado guardado · Se reclasificaron ${cant} jornada(s) abiertas.`
          : 'Feriado guardado correctamente.'
      );
      setModalOpen(false);
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Calendario CCT 329/2000 · Recargo +150 % y Día del Gremio"
        titulo={`Feriados ${anio}`}
        descripcion="Los feriados nacionales con recargo y el Día del Gremio (4.º domingo de agosto) se aplican automáticamente a tus jornadas."
        acciones={
          <>
            <div className="flex items-center border border-[var(--stark-white)] bg-[var(--stark-white)] text-[var(--ink-dark)]">
              <button
                type="button"
                aria-label="Año anterior"
                onClick={() => router.push(`/feriados?anio=${anio - 1}`)}
                className="grid h-10 w-10 cursor-pointer place-items-center hover:bg-[var(--amber-glow)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num min-w-[70px] border-x border-[#10181a]/15 px-3 text-center text-xs font-semibold">
                {anio}
              </span>
              <button
                type="button"
                aria-label="Año siguiente"
                onClick={() => router.push(`/feriados?anio=${anio + 1}`)}
                className="grid h-10 w-10 cursor-pointer place-items-center hover:bg-[var(--amber-glow)]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {esAdmin && (
              <Button variant="amber" onClick={abrirNuevo}>
                <Plus className="h-3.5 w-3.5" /> Nuevo feriado
              </Button>
            )}
          </>
        }
      />

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Recargo</th>
              <th className="px-4 py-3">Estado</th>
              {esAdmin && <th className="px-4 py-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {feriados.map((f) => {
              const esGremioAuto = typeof f.id !== 'number' || f.id < 0;
              return (
                <tr key={`${f.id}-${f.fecha}`} className="hover:bg-[var(--bg-elevated)]/65">
                  <td className="px-4 py-3">
                    <span className="font-mono-num font-medium">{formatearFecha(f.fecha)}</span>
                    <span className="ml-2 text-xs capitalize text-[var(--ink-muted)]">
                      ({nombreDiaSemana(f.fecha)})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {f.nombre}
                    {esGremioAuto && (
                      <Badge variant="amber" className="ml-2">
                        <Sparkles className="h-3 w-3" /> Automático Art. 32
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={f.tipo === 'gremio' ? 'amber' : 'teal'}>{f.tipo}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={f.aplicaRecargo ? 'emerald' : 'default'}>
                      {f.aplicaRecargo ? '+150 % (Art. 32)' : 'Sin recargo'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={f.activo ? 'emerald' : 'danger'}>
                      {f.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </td>
                  {esAdmin && (
                    <td className="px-4 py-3 text-right">
                      {!esGremioAuto ? (
                        <Button size="sm" variant="ghost" onClick={() => abrirEditar(f)}>
                          <Edit3 className="h-3.5 w-3.5" /> Editar
                        </Button>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">Regla fija</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          titulo={editando ? 'Editar Feriado' : 'Nuevo Feriado'}
          subtitulo="Reclasifica automáticamente jornadas en períodos abiertos"
        >
          <form onSubmit={guardar} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoFormulario label="Fecha *">
                <Input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  required
                />
              </CampoFormulario>
              <CampoFormulario label="Tipo *">
                <SelectNative
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as FeriadoDominio['tipo'])}
                >
                  <option value="nacional">Nacional</option>
                  <option value="puente">Puente turístico</option>
                  <option value="gremio">Día del Gremio</option>
                  <option value="no_laborable">Día no laborable</option>
                </SelectNative>
              </CampoFormulario>
            </div>
            <CampoFormulario label="Nombre del feriado *">
              <Input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Día de la Independencia"
                required
              />
            </CampoFormulario>
            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={aplicaRecargo}
                  onChange={(e) => setAplicaRecargo(e.target.checked)}
                  className="h-4 w-4 accent-[var(--amber-glow)]"
                />
                Aplica recargo +150 % (Art. 32)
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 accent-[var(--amber-glow)]"
                />
                Activo
              </label>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="amber" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar feriado'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PaginaAnimada>
  );
}
