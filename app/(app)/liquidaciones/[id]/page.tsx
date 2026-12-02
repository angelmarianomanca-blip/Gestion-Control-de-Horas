import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Contenedor, Pila } from '@/components/ui/layout';
import { Button } from '@/components/ui/button';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { VistaEspejoRecibo } from '@/components/liquidaciones/VistaEspejoRecibo';
import { formatearPeriodo } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { obtenerLiquidacionPorId } from '@/lib/servicios/liquidaciones';

export const dynamic = 'force-dynamic';

export default async function PaginaDetalleLiquidacion({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  let detalle;
  try {
    detalle = await obtenerLiquidacionPorId(usuario, numId);
  } catch {
    notFound();
  }

  return (
    <Contenedor>
      <Pila>
        <EncabezadoPagina
          kicker={`Pre-Recibo #${detalle.id} · CCT 329/2000`}
          titulo={formatearPeriodo(detalle.periodo, detalle.tipo)}
          descripcion="Vista espejo de tu liquidación con todos los conceptos remunerativos, no remunerativos, retenciones y anexo de extras."
          acciones={
            <Button asChild variant="ghost">
              <Link href="/liquidaciones">
                <ArrowLeft className="h-3.5 w-3.5" /> Volver a liquidaciones
              </Link>
            </Button>
          }
        />
        <VistaEspejoRecibo detalle={detalle} />
      </Pila>
    </Contenedor>
  );
}
