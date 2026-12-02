import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { editarLiquidacion, obtenerLiquidacionPorId } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const GET = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }
  const liq = await obtenerLiquidacionPorId(usuario!, id);
  return NextResponse.json(liq, { status: 200 });
});

export const PATCH = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }
  const body = await leerJsonBody(req);
  const editada = await editarLiquidacion(usuario!, id, body);
  return NextResponse.json(editada, { status: 200 });
});
