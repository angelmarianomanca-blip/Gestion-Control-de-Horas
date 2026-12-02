'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  FileUp,
  Loader2,
  Sparkles,
  UserSearch
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario } from '@/components/compartidos/Estados';

export function SubidorPdfHorarios({
  nombreDefault,
  mesDefault
}: {
  nombreDefault: string;
  mesDefault: string;
}) {
  const router = useRouter();
  const [nombreObjetivo, setNombreObjetivo] = useState(nombreDefault);
  const [mesSugerido, setMesSugerido] = useState(mesDefault);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const [empleadosDetectados, setEmpleadosDetectados] = useState<string[]>([]);
  const [iaNoConfigurada, setIaNoConfigurada] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const enviar = async (nombreOverride?: string) => {
    const objetivo = (nombreOverride ?? nombreObjetivo).trim();
    if (!archivo) {
      setErrorMsg('Seleccioná un archivo PDF de horarios (máx. 4 MB).');
      return;
    }
    if (!objetivo) {
      setErrorMsg('Ingresá el nombre de la persona a buscar en la planilla PDF.');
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
              'La clave de Gemini no está configurada en el servidor. Podés cargar tus jornadas manualmente.'
          );
          return;
        }
        if (code === 'EMPLEADO_NO_ENCONTRADO_EN_PDF') {
          const lista = (json?.error?.details?.empleadosDetectados as string[] | undefined) ?? [];
          setEmpleadosDetectados(lista);
          setErrorMsg(
            json?.error?.message ||
              `No encontramos a «${objetivo}» en el PDF. Elegí uno de los nombres detectados abajo.`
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
          (json?.error?.message || 'Error al analizar el PDF de horarios.') +
            (detalles ? ` (${detalles})` : '')
        );
        return;
      }

      const impId = json?.id ?? json?.data?.importacion?.id ?? json?.data?.id;
      if (!impId) {
        setErrorMsg('No se recibió el identificador de borrador.');
        return;
      }

      toast.success(
        res.status === 200 || json?.data?.reutilizada
          ? 'Se abrió tu borrador existente para este PDF.'
          : 'Turnos extraídos correctamente. Revisalos antes de confirmar.'
      );
      router.push(`/jornadas/importar/${impId}`);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Importación inteligente · Gemini PDF"
        titulo="Importar Planilla de Horarios"
        descripcion="Indicá el nombre exacto de la persona a buscar en el PDF. Luego podrás editar minutos extra (antes/después) y anotar el gerente que te los pidió."
        acciones={
          <Button asChild variant="ghost">
            <Link href="/jornadas">
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a jornadas
            </Link>
          </Button>
        }
      />

      <Card className="p-5 sm:p-7">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <CampoFormulario
            label="Persona a buscar en el PDF *"
            hint="Ej. GONZALEZ LUCAS o como figura en la planilla"
            className="md:col-span-2"
          >
            <div className="relative">
              <UserSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--amber-glow)]" />
              <Input
                className="pl-10"
                placeholder="Ingresá tu nombre o apellido..."
                value={nombreObjetivo}
                onChange={(e) => setNombreObjetivo(e.target.value)}
              />
            </div>
          </CampoFormulario>

          <CampoFormulario label="Mes de referencia" hint="Ayuda si el PDF no trae el año">
            <Input
              type="month"
              value={mesSugerido}
              onChange={(e) => setMesSugerido(e.target.value)}
            />
          </CampoFormulario>
        </div>

        {/* Zona Drag & Drop */}
        <motion.label
          whileHover={{ borderColor: 'rgba(224, 176, 99, 0.7)' }}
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
          className={`mt-5 flex min-h-[190px] cursor-pointer flex-col items-center justify-center border border-dashed p-6 text-center transition-colors ${
            arrastrando
              ? 'border-[var(--amber-glow)] bg-[var(--amber-soft)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-deep)]'
          }`}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setArchivo(f);
              setErrorMsg('');
            }}
          />
          <FileUp className="mb-3 h-9 w-9 text-[var(--amber-glow)]" />
          {archivo ? (
            <>
              <Badge variant="amber">PDF seleccionado</Badge>
              <p className="mt-2 font-medium text-[var(--ink-primary)]">{archivo.name}</p>
              <p className="font-mono-num mt-1 text-xs text-[var(--ink-secondary)]">
                {(archivo.size / 1024).toFixed(1)} KB · Tocá para cambiar archivo
              </p>
            </>
          ) : (
            <>
              <p className="font-editorial text-2xl uppercase tracking-[0.06em]">
                Arrastrá tu PDF de horarios acá
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                O hacé clic para elegir el archivo desde tu celular o PC (hasta 4 MB). Compatible con planillas semanales de McDonald&apos;s.
              </p>
            </>
          )}
        </motion.label>

        {errorMsg && (
          <div className="mt-4 border border-[#c9645b]/60 bg-[#c9645b]/12 p-4 text-sm text-[#f2b5af]">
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
          <div className="mt-4 border border-[var(--border-amber)] bg-[var(--amber-soft)] p-4">
            <span className="micro-label text-[var(--amber-glow)]">
              Personas detectadas en el PDF · Tocá tu nombre para reprocesar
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
            Nada se guarda definitivamente hasta que revises cada fila y presiones «Confirmar jornadas».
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
                Analizando PDF con IA...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Extraer horarios del PDF
              </>
            )}
          </Button>
        </div>
      </Card>
    </PaginaAnimada>
  );
}
