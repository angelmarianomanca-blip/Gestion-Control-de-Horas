import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { descartarImportacion } from '@/lib/servicios/importaciones-horarios';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }
  const res = await descartarImportacion(usuario!, id);
  return NextResponse.json(res, { status: 200 });
});
