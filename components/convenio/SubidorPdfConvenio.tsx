'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, FileUp, Loader2, Sparkles } from 'lucide-react';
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
      setErrorMsg('Seleccioná un PDF oficial de escala salarial CCT 329/2000.');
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
        setErrorMsg(json?.error?.message || 'No se pudo analizar el PDF de convenio.');
        return;
      }
      const impId = json?.id ?? json?.data?.importacion?.id ?? json?.data?.id;
      if (!impId) {
        setErrorMsg('No se recibió el identificador de borrador.');
        return;
      }
      toast.success('Escala salarial extraída. Revisá la comparativa Antes vs. Después.');
      router.push(`/convenio/importar/${impId}`);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Solo Administrador · Extracción Gemini PDF"
        titulo="Importar Escala Salarial PDF"
        descripcion="Subí el acuerdo paritario oficial en PDF (FTPSRCHPyA). SIGCH extraerá categorías, básicos, valor hora y nocturnidad para comparar contra la escala vigente."
        acciones={
          <Button asChild variant="ghost">
            <Link href="/convenio">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a convenio
            </Link>
          </Button>
        }
      />

      <Card className="p-6">
        <label className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--bg-deep)] p-6 text-center transition-colors hover:border-[var(--amber-glow)]">
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              setArchivo(e.target.files?.[0] ?? null);
              setErrorMsg('');
            }}
          />
          <FileUp className="mb-3 h-9 w-9 text-[var(--amber-glow)]" />
          {archivo ? (
            <>
              <Badge variant="amber">PDF listo</Badge>
              <p className="mt-2 font-medium">{archivo.name}</p>
              <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                {(archivo.size / 1024).toFixed(1)} KB
              </p>
            </>
          ) : (
            <>
              <p className="font-editorial text-2xl uppercase tracking-[0.06em]">
                Seleccioná el PDF de escala salarial
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Formato PDF oficial de convenio (máximo 4 MB).
              </p>
            </>
          )}
        </label>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 border border-[#c9645b]/60 bg-[#c9645b]/12 p-4 text-sm text-[#f2b5af]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>{errorMsg}</p>
              <Button asChild size="sm" variant="default" className="mt-3">
                <Link href="/convenio">Crear nueva escala manualmente</Link>
              </Button>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button variant="amber" size="lg" disabled={procesando || !archivo} onClick={subir}>
            {procesando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Extrayendo escala...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Analizar PDF y comparar
              </>
            )}
          </Button>
        </div>
      </Card>
    </PaginaAnimada>
  );
}
