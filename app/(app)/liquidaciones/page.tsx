import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { LiquidacionesCliente } from '@/components/liquidaciones/LiquidacionesCliente';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarLiquidaciones } from '@/lib/servicios/liquidaciones';

export const dynamic = 'force-dynamic';

export default async function PaginaLiquidaciones() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const items = await listarLiquidaciones(usuario);

  return (
    <Contenedor>
      <LiquidacionesCliente items={items} />
    </Contenedor>
  );
}
