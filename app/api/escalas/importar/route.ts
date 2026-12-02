import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { importarPdfConvenio } from '@/lib/servicios/importaciones-convenio';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const formData = await req.formData();
  const archivo = formData.get('archivo');
  if (!(archivo instanceof File)) {
    throw new ApiError(422, 'ARCHIVO_INVALIDO', 'Adjuntá un archivo PDF en el campo "archivo".');
  }

  const buffer = Buffer.from(await archivo.arrayBuffer());
  const res = await importarPdfConvenio(usuario!, {
    archivoBuffer: buffer,
    archivoNombre: archivo.name,
    mimeType: archivo.type
  });
  return NextResponse.json(res.importacion, { status: res.reutilizada ? 200 : 201 });
});
