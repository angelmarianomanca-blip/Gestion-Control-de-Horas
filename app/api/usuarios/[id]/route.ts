import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { editarUsuario } from '@/lib/servicios/usuarios';

export const runtime = 'nodejs';

export const PATCH = conRuta<{ id: string }>({ rol: 'admin' }, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }
  const body = await leerJsonBody(req);
  const editado = await editarUsuario(usuario!, id, body);
  return NextResponse.json(editado, { status: 200 });
});
