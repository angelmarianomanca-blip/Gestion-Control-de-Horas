import { NextResponse } from 'next/server';
import { conRuta } from '@/lib/http/ruta';
import { listarAuditoria } from '@/lib/servicios/auditoria';

export const runtime = 'nodejs';

export const GET = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const entidad = req.nextUrl.searchParams.get('entidad') || undefined;
  const page = Number(req.nextUrl.searchParams.get('page') || '1');
  const pageSize = Number(req.nextUrl.searchParams.get('pageSize') || '20');
  const data = await listarAuditoria(usuario!, { entidad, page, pageSize });
  return NextResponse.json(data, { status: 200 });
});
