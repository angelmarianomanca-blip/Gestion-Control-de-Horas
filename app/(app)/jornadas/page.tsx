import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { JornadasCliente } from '@/components/jornadas/JornadasCliente';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarJornadas } from '@/lib/servicios/jornadas';

export const dynamic = 'force-dynamic';

export default async function PaginaJornadas({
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

  const { data, resumen } = await listarJornadas(usuario, { mes });

  return (
    <Contenedor>
      <JornadasCliente mes={mes} jornadas={data} resumen={resumen} />
    </Contenedor>
  );
}
