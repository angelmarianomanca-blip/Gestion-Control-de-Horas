import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { obtenerLiquidacionPorId } from '@/lib/servicios/liquidaciones';
import { DocumentoPdfRecibo } from '@/components/liquidaciones/DocumentoPdfRecibo';

export const runtime = 'nodejs';

export const GET = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }
  const detalle = await obtenerLiquidacionPorId(usuario!, id);
  const buffer = await renderToBuffer(React.createElement(DocumentoPdfRecibo, { data: detalle }));
  const nombre = `prerecibo-${detalle.periodo}-${detalle.tipo}.pdf`;

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${nombre}"`,
      'Cache-Control': 'no-store'
    }
  });
});
