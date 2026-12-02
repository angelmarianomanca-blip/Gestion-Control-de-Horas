import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { restablecerPassword } from '@/lib/servicios/usuarios';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({ rol: 'admin' }, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }
  const res = await restablecerPassword(usuario!, id);
  return NextResponse.json(res, { status: 200 });
});
