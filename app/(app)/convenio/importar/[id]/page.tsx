import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { ComparadorEscala } from '@/components/convenio/ComparadorEscala';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import type { PropuestaConvenio } from '@/lib/servicios/importaciones-convenio';
import { obtenerImportacionPorId } from '@/lib/servicios/importaciones-horarios';

export const dynamic = 'force-dynamic';

export default async function PaginaRevisionImportacionConvenio({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');
  if (usuario.rol !== 'admin') redirect('/convenio');

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  let imp;
  try {
    imp = await obtenerImportacionPorId(usuario, numId);
  } catch {
    notFound();
  }

  if (imp.tipo !== 'convenio') notFound();

  return (
    <Contenedor>
      <ComparadorEscala
        importacion={
          imp as {
            id: number;
            archivoNombre: string;
            estado: 'borrador' | 'confirmada' | 'descartada';
            modelo: string;
            propuesta: PropuestaConvenio;
          }
        }
      />
    </Contenedor>
  );
}
