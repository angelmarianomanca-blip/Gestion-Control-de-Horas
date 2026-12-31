import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { TableroCliente } from '@/components/tablero/TableroCliente';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarBorradoresHorarios } from '@/lib/servicios/importaciones-horarios';
import { obtenerTableroMensual } from '@/lib/servicios/tablero';

export const dynamic = 'force-dynamic';

export default async function PaginaTablero({
  searchParams
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const sp = await searchParams;
  const mes =
    sp.mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes)
      ? sp.mes
      : obtenerMesActualArgentina();

  const [datos, borradores] = await Promise.all([
    obtenerTableroMensual(usuario, mes),
    listarBorradoresHorarios(usuario)
  ]);

  return (
    <Contenedor>
      <TableroCliente datos={datos} borradorActivo={borradores[0] ?? null} />
    </Contenedor>
  );
}
