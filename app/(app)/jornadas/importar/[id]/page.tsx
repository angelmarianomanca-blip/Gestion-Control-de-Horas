import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { TablaRevisionHorarios } from '@/components/jornadas/TablaRevisionHorarios';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import {
  obtenerImportacionPorId,
  type TurnoPropuestaEnriquecido
} from '@/lib/servicios/importaciones-horarios';

export const dynamic = 'force-dynamic';

export default async function PaginaRevisionImportacionHorarios({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  let imp;
  try {
    imp = await obtenerImportacionPorId(usuario, numId);
  } catch {
    notFound();
  }

  if (imp.tipo !== 'horarios') notFound();

  return (
    <Contenedor>
      <TablaRevisionHorarios
        importacion={
          imp as {
            id: number;
            archivoNombre: string;
            estado: 'borrador' | 'confirmada' | 'descartada';
            modelo: string;
            propuesta: {
              nombreDetectado: string;
              coincidencia: number;
              politicaConflicto: 'omitir' | 'reemplazar';
              turnos: TurnoPropuestaEnriquecido[];
              advertencias: string[];
            };
          }
        }
      />
    </Contenedor>
  );
}
