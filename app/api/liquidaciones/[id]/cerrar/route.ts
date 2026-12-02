import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { cerrarLiquidacion } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }
  const cerrada = await cerrarLiquidacion(usuario!, id);
  return NextResponse.json(cerrada, { status: 200 });
});
