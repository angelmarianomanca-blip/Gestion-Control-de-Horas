'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, KeyRound, Plus, Save, Smartphone, X } from 'lucide-react';
import { toast } from 'sonner';
import { accionCambiarPassword, accionGuardarPerfil } from '@/lib/acciones';
import { CATEGORIAS_MCDONALDS } from '@/lib/dominio/motor-liquidacion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario } from '@/components/compartidos/Estados';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';
import {
  formatearFecha,
  formatearPesos,
  formatearPorcentajeBp,
  validarCuil
} from '@/lib/formato';
import type { PerfilPublico } from '@/lib/servicios/perfiles';

interface PuestoOpcion {
  codigo: number;
  nombre: string;
  valorHora: number;
}

export function PerfilCliente({
  perfil,
  emailUsuario,
  puestosDisponibles
}: {
  perfil: PerfilPublico | null;
  emailUsuario: string;
  puestosDisponibles: PuestoOpcion[];
}) {
  const router = useRouter();
  const [nombrePlanilla, setNombrePlanilla] = useState(perfil?.nombrePlanilla ?? '');
  const [alias, setAlias] = useState<string[]>(perfil?.aliasPlanilla ?? []);
  const [nuevoAlias, setNuevoAlias] = useState('');
  const [legajo, setLegajo] = useState(perfil?.legajo ?? '');
  const [cuil, setCuil] = useState(perfil?.cuil ?? '');
  const [codigoPuesto, setCodigoPuesto] = useState(String(perfil?.codigoPuesto ?? 29));
  const [fechaIngreso, setFechaIngreso] = useState(perfil?.fechaIngreso ?? '2022-01-15');
  const [jornada, setJornada] = useState<'completa' | 'parcial'>(perfil?.jornada ?? 'parcial');
  const [obraSocial, setObraSocial] = useState(perfil?.obraSocial ?? 'O.S.P.F. — Pasteleros');
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [guardandoClave, setGuardandoClave] = useState(false);

  const [modalAppOpen, setModalAppOpen] = useState(false);

  const codigosMc = new Set<number>(CATEGORIAS_MCDONALDS.map((c) => c.codigo));
  const otrosPuestos = puestosDisponibles.filter((p) => !codigosMc.has(p.codigo));
  const cuilValido = validarCuil(cuil);

  const agregarAlias = () => {
    const limpio = nuevoAlias.trim();
    if (!limpio) return;
    if (!alias.includes(limpio)) {
      setAlias((prev) => [...prev, limpio]);
    }
    setNuevoAlias('');
  };

  const guardarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cuilValido) {
      toast.error('El CUIL ingresado no supera la validación módulo 11.');
      return;
    }
    setGuardandoPerfil(true);
    try {
      const res = await accionGuardarPerfil({
        nombrePlanilla: nombrePlanilla.trim(),
        aliasPlanilla: alias,
        legajo: legajo.trim() || null,
        cuil: cuil.trim() || null,
        codigoPuesto: Number(codigoPuesto),
        fechaIngreso,
        jornada,
        obraSocial: obraSocial.trim()
      });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Perfil laboral guardado. Todos los cálculos se actualizaron.');
      router.refresh();
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const cambiarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardandoClave(true);
    try {
      const res = await accionCambiarPassword({ passwordActual, passwordNueva });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Contraseña actualizada correctamente.');
      setPasswordActual('');
      setPasswordNueva('');
    } finally {
      setGuardandoClave(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker={`Mi cuenta · ${emailUsuario}`}
        titulo="Perfil Laboral"
        descripcion="Configurá tu nombre exacto de planilla PDF, categoría McDonald's, fecha de ingreso y seguridad de tu cuenta."
        acciones={
          <Button variant="default" onClick={() => setModalAppOpen(true)}>
            <Smartphone className="h-3.5 w-3.5" /> Instalar App / Descargar Ícono
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Formulario principal */}
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <form onSubmit={guardarPerfil} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoFormulario
                label="Nombre exacto en la planilla PDF *"
                hint="Cómo figura tu nombre en el PDF de horarios"
              >
                <Input
                  value={nombrePlanilla}
                  onChange={(e) => setNombrePlanilla(e.target.value)}
                  placeholder="Ej. GONZALEZ LUCAS"
                  required
                />
              </CampoFormulario>

              <CampoFormulario label="Categoría / Puesto CCT 329/2000 *">
                <SelectNative
                  value={codigoPuesto}
                  onChange={(e) => setCodigoPuesto(e.target.value)}
                >
                  <optgroup label="Categorías McDonald's (Servicios Rápidos)">
                    {CATEGORIAS_MCDONALDS.map((c) => {
                      const opt = puestosDisponibles.find((p) => p.codigo === c.codigo);
                      return (
                        <option key={c.codigo} value={c.codigo}>
                          {c.etiqueta} (Cód. {c.codigo})
                          {opt ? ` — ${formatearPesos(opt.valorHora)}/h` : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                  {otrosPuestos.length > 0 && (
                    <optgroup label="Otros puestos CCT 329/2000">
                      {otrosPuestos.map((p) => (
                        <option key={p.codigo} value={p.codigo}>
                          {p.codigo} · {p.nombre} — {formatearPesos(p.valorHora)}/h
                        </option>
                      ))}
                    </optgroup>
                  )}
                </SelectNative>
              </CampoFormulario>
            </div>

            {/* Alias */}
            <CampoFormulario
              label="Alias alternativos en planilla (opcional)"
              hint="Si a veces figuran variantes de tu nombre o segundo nombre"
            >
              <div className="flex gap-2">
                <Input
                  value={nuevoAlias}
                  onChange={(e) => setNuevoAlias(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      agregarAlias();
                    }
                  }}
                  placeholder="Ej. Lucas Gonzalez"
                />
                <Button type="button" variant="default" onClick={agregarAlias}>
                  <Plus className="h-3.5 w-3.5" /> Agregar
                </Button>
              </div>
              {alias.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {alias.map((a) => (
                    <span
                      key={a}
                      className="inline-flex items-center gap-1.5 border border-[var(--border-amber)] bg-[var(--amber-soft)] px-2.5 py-1 text-xs text-[var(--amber-glow)]"
                    >
                      {a}
                      <button
                        type="button"
                        onClick={() => setAlias((prev) => prev.filter((x) => x !== a))}
                        className="cursor-pointer hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </CampoFormulario>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <CampoFormulario label="Fecha de ingreso *">
                <Input
                  type="date"
                  value={fechaIngreso}
                  onChange={(e) => setFechaIngreso(e.target.value)}
                  required
                />
              </CampoFormulario>

              <CampoFormulario
                label="CUIL (opcional)"
                error={!cuilValido ? 'CUIL inválido (módulo 11)' : undefined}
              >
                <Input
                  className="font-mono-num"
                  placeholder="20-38123456-7"
                  value={cuil}
                  onChange={(e) => setCuil(e.target.value)}
                />
              </CampoFormulario>

              <CampoFormulario label="Legajo (opcional)">
                <Input
                  className="font-mono-num"
                  placeholder="Ej. 1042"
                  value={legajo}
                  onChange={(e) => setLegajo(e.target.value)}
                />
              </CampoFormulario>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoFormulario label="Modalidad de jornada *">
                <SelectNative
                  value={jornada}
                  onChange={(e) => setJornada(e.target.value as 'completa' | 'parcial')}
                >
                  <option value="parcial">Tiempo parcial (Art. 92 ter LCT)</option>
                  <option value="completa">Jornada completa</option>
                </SelectNative>
              </CampoFormulario>

              <CampoFormulario label="Obra social *">
                <Input
                  value={obraSocial}
                  onChange={(e) => setObraSocial(e.target.value)}
                  required
                />
              </CampoFormulario>
            </div>

            <div className="flex justify-end border-t border-[var(--border-hairline)] pt-4">
              <Button type="submit" variant="amber" disabled={guardandoPerfil}>
                <Save className="h-3.5 w-3.5" />
                {guardandoPerfil ? 'Guardando...' : 'Guardar perfil laboral'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Columna derecha: Antigüedad viva + Cambio de contraseña */}
        <div className="space-y-5">
          {perfil && (
            <Card className="border-l-2 border-l-[var(--amber-glow)] p-5">
              <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
                <Award className="h-3.5 w-3.5" />
                Antigüedad Art. 51 CCT 329/2000
              </span>
              <p className="font-mono-num mt-2 text-3xl font-medium">
                {perfil.antiguedad.aniosCumplidos} años
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="amber">
                  Adicional: {formatearPorcentajeBp(perfil.antiguedad.porcentajeBp)}
                </Badge>
                {perfil.puestoActual && (
                  <Badge variant="teal">
                    {formatearPesos(perfil.puestoActual.valorHora)}/h
                  </Badge>
                )}
              </div>
              {perfil.antiguedad.proximoSaltoFecha && (
                <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                  Próximo salto de antigüedad:{' '}
                  <strong>{formatearFecha(perfil.antiguedad.proximoSaltoFecha)}</strong>
                </p>
              )}
            </Card>
          )}

          <Card className="p-5">
            <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
              <KeyRound className="h-3.5 w-3.5" />
              Seguridad de la cuenta
            </span>
            <h3 className="font-editorial mt-1 text-xl font-normal uppercase tracking-[0.06em]">
              Cambiar contraseña
            </h3>
            <form onSubmit={cambiarClave} className="mt-4 space-y-3">
              <CampoFormulario label="Contraseña actual *">
                <Input
                  type="password"
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  required
                />
              </CampoFormulario>
              <CampoFormulario
                label="Nueva contraseña *"
                hint="Mín. 8 caracteres, 1 mayúscula y 1 número"
              >
                <Input
                  type="password"
                  value={passwordNueva}
                  onChange={(e) => setPasswordNueva(e.target.value)}
                  required
                />
              </CampoFormulario>
              <Button
                type="submit"
                variant="default"
                className="w-full"
                disabled={guardandoClave}
              >
                {guardandoClave ? 'Actualizando...' : 'Actualizar contraseña'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <ModalInstalarApp open={modalAppOpen} onOpenChange={setModalAppOpen} />
    </PaginaAnimada>
  );
}
