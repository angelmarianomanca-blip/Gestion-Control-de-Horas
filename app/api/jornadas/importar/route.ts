import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { importarPdfHorarios } from '@/lib/servicios/importaciones-horarios';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = conRuta({}, async ({ req, usuario }) => {
  const formData = await req.formData();
  const archivo = formData.get('archivo');
  if (!(archivo instanceof File)) {
    throw new ApiError(422, 'ARCHIVO_INVALIDO', 'Adjuntá un archivo PDF en el campo "archivo".');
  }
  const mesSugerido = formData.get('mesSugerido');
  const nombreObjetivo = formData.get('nombreObjetivo');
  const impIdRaw = formData.get('importacionId');
  const importacionId =
    typeof impIdRaw === 'string' && /^\d+$/.test(impIdRaw) ? Number(impIdRaw) : undefined;

  const buffer = Buffer.from(await archivo.arrayBuffer());
  const res = await importarPdfHorarios(usuario!, {
    archivoBuffer: buffer,
    archivoNombre: archivo.name,
    mimeType: archivo.type,
    mesSugerido: typeof mesSugerido === 'string' && mesSugerido ? mesSugerido : undefined,
    nombreObjetivo: typeof nombreObjetivo === 'string' && nombreObjetivo ? nombreObjetivo : undefined,
    importacionId
  });

  return NextResponse.json(res.importacion, { status: res.reutilizada ? 200 : 201 });
});
