'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, FileImage, FileUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';

export function SubidorPdfConvenio() {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const subir = async () => {
    if (!archivo) {
      setErrorMsg('Seleccioná el PDF o imagen de la nueva escala salarial del gremio.');
      return;
    }
    setProcesando(true);
    setErrorMsg('');
    try {
      const fd = new FormData();
      fd.append('archivo', archivo);
      const res = await fetch('/api/escalas/importar', { method: 'POST', body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(json?.error?.message || 'No se pudo analizar la nueva escala.');
        return;
      }
      const impId = json?.id ?? json?.data?.importacion?.id ?? json?.data?.id;
      if (!impId) {
        setErrorMsg('No se recibió el identificador de borrador.');
        return;
      }
      toast.success('Escala salarial extraída. Revisá la comparativa antes de aplicarla.');
      router.push(`/convenio/importar/${impId}`);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Actualización paritaria · PDF o Imagen"
        titulo="Actualizar Escala del Gremio"
        descripcion="Subí el nuevo PDF o captura de la escala salarial que publica el gremio. Vas a poder revisar y comparar los valores nuevos contra los actuales antes de confirmarlos."
        acciones={
          <Button asChild variant="banner">
            <Link href="/convenio">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a escala
            </Link>
          </Button>
        }
      />

      <Card className="p-6">
        <label className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-deep)] p-6 text-center transition-colors hover:border-[var(--amber-glow)]">
          <input
            type="file"
            accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              setArchivo(e.target.files?.[0] ?? null);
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
              <Badge variant="amber">Archivo listo</Badge>
              <p className="mt-2 font-medium">{archivo.name}</p>
              <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                {(archivo.size / 1024).toFixed(1)} KB
              </p>
            </>
          ) : (
            <>
              <p className="font-editorial text-2xl uppercase tracking-[0.04em]">
                Subí el PDF o foto de la nueva escala
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Acepta PDF, JPG, PNG o WebP (hasta 6 MB).
              </p>
            </>
          )}
        </label>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[var(--danger)]/12 p-4 text-sm text-[var(--accent-danger)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{errorMsg}</p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button variant="amber" size="lg" disabled={procesando || !archivo} onClick={subir}>
            {procesando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Leyendo nueva escala...
              </>
            ) : (
              'Analizar y comparar escala'
            )}
          </Button>
        </div>
      </Card>
    </PaginaAnimada>
  );
}
