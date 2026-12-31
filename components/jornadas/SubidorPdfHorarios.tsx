'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarRange,
  FileImage,
  FileUp,
  FolderOpen,
  Layers,
  Loader2,
  UserSearch
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario } from '@/components/compartidos/Estados';
import { formatearFecha } from '@/lib/formato';
import type { ResumenBorradorHorarios } from '@/lib/servicios/importaciones-horarios';

export function SubidorPdfHorarios({
  nombreDefault,
  mesDefault,
  borradoresAbiertos = [],
  historialConfirmadas = []
}: {
  nombreDefault: string;
  mesDefault: string;
  borradoresAbiertos?: ResumenBorradorHorarios[];
  historialConfirmadas?: ResumenBorradorHorarios[];
}) {
  const router = useRouter();
  const [nombreObjetivo, setNombreObjetivo] = useState(nombreDefault);
  const [mesSugerido, setMesSugerido] = useState(mesDefault);
  const [borradorDestino, setBorradorDestino] = useState<string>(
    borradoresAbiertos[0] ? String(borradoresAbiertos[0].id) : 'nuevo'
  );
  const [archivo, setArchivo] = useState<File | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const [empleadosDetectados, setEmpleadosDetectados] = useState<string[]>([]);
  const [iaNoConfigurada, setIaNoConfigurada] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const enviar = async (nombreOverride?: string) => {
    const objetivo = (nombreOverride ?? nombreObjetivo).trim();
    if (!archivo) {
      setErrorMsg('Seleccioná un PDF o una foto/captura de tus horarios (máx. 6 MB).');
      return;
    }
    if (!objetivo) {
      setErrorMsg('Ingresá el nombre de la persona a buscar en la planilla.');
      return;
    }

    setProcesando(true);
    setErrorMsg('');
    setIaNoConfigurada(false);
    setEmpleadosDetectados([]);

    try {
      const fd = new FormData();
      fd.append('archivo', archivo);
      fd.append('nombreObjetivo', objetivo);
      if (mesSugerido) fd.append('mesSugerido', mesSugerido);
      if (borradorDestino !== 'nuevo') {
        fd.append('importacionId', borradorDestino);
      }

      const res = await fetch('/api/jornadas/importar', {
        method: 'POST',
        body: fd
      });
      const json = await res.json().catch(() => null);

      if (!res.ok) {
        const code = json?.error?.code;
        if (code === 'IA_NO_CONFIGURADA') {
          setIaNoConfigurada(true);
          setErrorMsg(
            json?.error?.message ||
            'El lector automático no está configurado en el servidor. Podés cargar tus jornadas manualmente.'
          );
          return;
        }
        if (code === 'EMPLEADO_NO_ENCONTRADO_EN_PDF') {
          const lista = (json?.error?.details?.empleadosDetectados as string[] | undefined) ?? [];
          setEmpleadosDetectados(lista);
          setErrorMsg(
            json?.error?.message ||
            `No encontramos a «${objetivo}» en el archivo. Elegí uno de los nombres detectados abajo.`
          );
          return;
        }
        const detalles = Array.isArray(json?.error?.details)
          ? (json.error.details as Array<{ campo?: string; mensaje?: string }>)
            .slice(0, 3)
            .map((d) => `${d.campo ? `${d.campo}: ` : ''}${d.mensaje ?? ''}`)
            .join(' · ')
          : '';
        setErrorMsg(
          (json?.error?.message || 'Error al analizar el archivo de horarios.') +
          (detalles ? ` (${detalles})` : '')
        );
        return;
      }

      const impId = json?.id ?? json?.data?.importacion?.id ?? json?.data?.id;
      if (!impId) {
        setErrorMsg('No se recibió el identificador del borrador.');
        return;
      }

      toast.success(
        borradorDestino !== 'nuevo'
          ? 'Semana sumada a tu borrador de quincena. Revisá tus turnos y extras.'
          : res.status === 200
            ? 'Se abrió tu borrador guardado para este archivo.'
            : 'Turnos extraídos correctamente. Podés sumar más semanas o confirmar.'
      );
      router.push(`/jornadas/importar/${impId}`);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Carga semanal · PDF o Foto"
        titulo="Cargar Horarios"
        descripcion="Subí tu planilla en PDF o una foto/captura de pantalla. Como los horarios son semanales, podés ir acumulando semanas en un borrador de quincena antes de emitir tu recibo."
        acciones={
          <Button asChild variant="banner">
            <Link href="/jornadas">
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a jornadas
            </Link>
          </Button>
        }
      />

      {/* Borradores de quincena abiertos en líneas compactas */}
      {borradoresAbiertos.length > 0 && (
        <Card className="p-4">
          <span className="micro-label mb-2.5 flex items-center gap-1.5 text-[var(--amber-glow)]">
            <Layers className="h-3.5 w-3.5" />
            Borradores de quincena en curso
          </span>
          <div className="divide-y divide-[var(--border-hairline)] rounded-xl bg-[var(--bg-deep)]">
            {borradoresAbiertos.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs hover:bg-[var(--bg-elevated)]/60"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold text-[var(--ink-primary)]">{b.nombreDetectado}</span>
                  <span className="flex items-center gap-1 text-[var(--ink-secondary)]">
                    <CalendarRange className="h-3.5 w-3.5" />
                    {b.desde && b.hasta
                      ? `${formatearFecha(b.desde)} – ${formatearFecha(b.hasta)}`
                      : b.archivoNombre}
                  </span>
                  <Badge variant="amber">{b.cantidadTurnos} días</Badge>
                  <Badge variant="teal">
                    {b.archivosAgregados.length} {b.archivosAgregados.length === 1 ? 'sem.' : 'sems.'}
                  </Badge>
                </div>
                <Button asChild size="sm" variant="primary">
                  <Link href={`/jornadas/importar/${b.id}`}>
                    <FolderOpen className="h-3.5 w-3.5" /> Abrir
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-5 sm:p-7">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <CampoFormulario
            label="Nombre a buscar en el horario *"
            hint="Tal como figura en la planilla o foto"
          >
            <div className="relative">
              <UserSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--amber-glow)]" />
              <Input
                className="pl-10"
                placeholder="Ingresá tu nombre o apellido..."
                value={nombreObjetivo}
                onChange={(e) => setNombreObjetivo(e.target.value)}
              />
            </div>
          </CampoFormulario>

          <CampoFormulario label="Mes de referencia" hint="Ayuda si el archivo no trae el año">
            <Input
              type="month"
              value={mesSugerido}
              onChange={(e) => setMesSugerido(e.target.value)}
            />
          </CampoFormulario>

          <CampoFormulario
            label="Destino del escaneo"
            hint="Acumulá semanas en el mismo borrador"
          >
            <SelectNative
              value={borradorDestino}
              onChange={(e) => setBorradorDestino(e.target.value)}
            >
              <option value="nuevo">Crear un borrador nuevo</option>
              {borradoresAbiertos.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  Sumar al borrador #{b.id} ({b.cantidadTurnos} días)
                </option>
              ))}
            </SelectNative>
          </CampoFormulario>
        </div>

        {/* Zona Drag & Drop para PDF e Imágenes */}
        <motion.label
          whileHover={{ scale: 1.005 }}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastrando(false);
            const f = e.dataTransfer.files?.[0];
            if (f) {
              setArchivo(f);
              setErrorMsg('');
            }
          }}
          className={`mt-5 flex min-h-[195px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${arrastrando
              ? 'border-[var(--amber-glow)] bg-[var(--amber-soft)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-deep)] hover:border-[var(--amber-glow)]'
            }`}
        >
          <input
            type="file"
            accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setArchivo(f);
              setErrorMsg('');
            }}
          />
          {archivo?.type.startsWith('image/') ? (
            <FileImage className="mb-3 h-9 w-9 text-[var(--amber-glow)]" />
          ) : (
            <FileUp className="mb-3 h-9 w-9 text-[var(--amber-glow)]" />
          )}
          {archivo ? (
            <>
              <Badge variant="amber">
                {archivo.type.startsWith('image/') ? 'Imagen seleccionada' : 'PDF seleccionado'}
              </Badge>
              <p className="mt-2 font-medium text-[var(--ink-primary)]">{archivo.name}</p>
              <p className="font-mono-num mt-1 text-xs text-[var(--ink-secondary)]">
                {(archivo.size / 1024).toFixed(1)} KB · Tocá para cambiar archivo
              </p>
            </>
          ) : (
            <>
              <p className="font-editorial text-2xl uppercase tracking-[0.04em]">
                Subí tu PDF o foto de horarios
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Acepta PDF, JPG, PNG o WebP (hasta 6 MB). Podés sacar una foto o captura desde el celular.
              </p>
            </>
          )}
        </motion.label>

        {errorMsg && (
          <div className="mt-4 rounded-xl bg-[var(--danger)]/12 p-4 text-sm text-[var(--accent-danger)]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-2">
                <p>{errorMsg}</p>
                {iaNoConfigurada && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button asChild size="sm" variant="amber">
                      <Link href="/jornadas">Cargar jornadas manualmente</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {empleadosDetectados.length > 0 && (
          <div className="mt-4 rounded-2xl bg-[var(--amber-soft)] p-4 ring-1 ring-[var(--border-amber)]">
            <span className="micro-label text-[var(--amber-glow)]">
              Personas detectadas · Tocá tu nombre para volver a extraer
            </span>
            <div className="mt-3 flex flex-wrap gap-2">
              {empleadosDetectados.map((nom) => (
                <Button
                  key={nom}
                  size="sm"
                  variant="primary"
                  disabled={procesando}
                  onClick={() => {
                    setNombreObjetivo(nom);
                    enviar(nom);
                  }}
                >
                  {nom}
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
          <p className="text-xs text-[var(--ink-muted)]">
            Se guarda como borrador editable: podés seguir sumando semanas y extras antes de emitir tu recibo.
          </p>
          <Button
            variant="amber"
            size="lg"
            disabled={procesando || !archivo}
            onClick={() => enviar()}
          >
            {procesando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Leyendo horarios...
              </>
            ) : borradorDestino !== 'nuevo' ? (
              'Sumar semana al borrador'
            ) : (
              'Extraer horarios'
            )}
          </Button>
        </div>
      </Card>

      {/* Historial de quincenas ya confirmadas para control permanente */}
      {historialConfirmadas.length > 0 && (
        <Card className="p-4">
          <span className="micro-label mb-2.5 block text-[var(--ink-secondary)]">
            Quincenas ya confirmadas (control histórico)
          </span>
          <div className="divide-y divide-[var(--border-hairline)] rounded-xl bg-[var(--bg-deep)]">
            {historialConfirmadas.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs hover:bg-[var(--bg-elevated)]/60"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-medium text-[var(--ink-primary)]">{h.nombreDetectado}</span>
                  <span className="text-[var(--ink-secondary)]">
                    {h.desde && h.hasta
                      ? `${formatearFecha(h.desde)} – ${formatearFecha(h.hasta)}`
                      : h.archivoNombre}
                  </span>
                  <Badge variant="emerald">{h.cantidadTurnos} días confirmados</Badge>
                </div>
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/jornadas/importar/${h.id}`}>Ver detalle →</Link>
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </PaginaAnimada>
  );
}
