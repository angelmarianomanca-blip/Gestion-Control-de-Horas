import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { SimuladorCliente } from '@/components/liquidaciones/SimuladorCliente';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { simularLiquidacion } from '@/lib/servicios/liquidaciones';

export const dynamic = 'force-dynamic';

export default async function PaginaSimuladorLiquidacion({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string; tipo?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const sp = await searchParams;
  const periodo =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo) ? sp.periodo : '2026-11';
  const tipo: 'q1' | 'q2' | 'mensual' =
    sp.tipo === 'q2' || sp.tipo === 'mensual' ? sp.tipo : 'q1';

  const detalleInicial = await simularLiquidacion(usuario, { periodo, tipo }).catch(() => null);

  return (
    <Contenedor>
      <SimuladorCliente
        periodoInicial={periodo}
        tipoInicial={tipo}
        detalleInicial={detalleInicial}
      />
    </Contenedor>
  );
}
