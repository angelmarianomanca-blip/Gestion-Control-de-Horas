import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { crearUsuario, listarUsuarios } from '@/lib/servicios/usuarios';

export const runtime = 'nodejs';

export const GET = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const page = Number(req.nextUrl.searchParams.get('page') || '1');
  const pageSize = Number(req.nextUrl.searchParams.get('pageSize') || '20');
  const data = await listarUsuarios(usuario!, { page, pageSize });
  return NextResponse.json(data, { status: 200 });
});

export const POST = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const creado = await crearUsuario(usuario!, body);
  return NextResponse.json(creado, { status: 201 });
});
