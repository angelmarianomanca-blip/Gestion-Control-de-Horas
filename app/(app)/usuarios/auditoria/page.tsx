import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { AuditoriaCliente } from '@/components/usuarios/AuditoriaCliente';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarAuditoria } from '@/lib/servicios/auditoria';

export const dynamic = 'force-dynamic';

export default async function PaginaAuditoria({
  searchParams
}: {
  searchParams: Promise<{ entidad?: string; page?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');
  if (usuario.rol !== 'admin') redirect('/');

  const sp = await searchParams;
  const entidad = sp.entidad || 'todos';
  const page = Math.max(1, Number(sp.page) || 1);
  const res = await listarAuditoria(usuario, { entidad, page, pageSize: 20 });

  return (
    <Contenedor>
      <AuditoriaCliente
        registros={res.data}
        entidadActiva={entidad}
        page={res.page}
        pageSize={res.pageSize}
        total={res.total}
      />
    </Contenedor>
  );
}
