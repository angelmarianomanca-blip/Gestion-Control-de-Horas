import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { FeriadosCliente } from '@/components/feriados/FeriadosCliente';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarFeriadosPorAnio } from '@/lib/servicios/feriados';

export const dynamic = 'force-dynamic';

export default async function PaginaFeriados({
  searchParams
}: {
  searchParams: Promise<{ anio?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const sp = await searchParams;
  const anioNum = Number(sp.anio);
  const anio = Number.isInteger(anioNum) && anioNum >= 2020 && anioNum <= 2100 ? anioNum : 2026;

  const feriados = await listarFeriadosPorAnio(anio);

  return (
    <Contenedor>
      <FeriadosCliente anio={anio} feriados={feriados} esAdmin={usuario.rol === 'admin'} />
    </Contenedor>
  );
}
