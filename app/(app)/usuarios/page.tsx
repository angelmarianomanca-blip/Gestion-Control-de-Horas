import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { UsuariosCliente } from '@/components/usuarios/UsuariosCliente';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarUsuarios } from '@/lib/servicios/usuarios';

export const dynamic = 'force-dynamic';

export default async function PaginaUsuarios({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');
  if (usuario.rol !== 'admin') redirect('/');

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const res = await listarUsuarios(usuario, { page, pageSize: 20 });

  return (
    <Contenedor>
      <UsuariosCliente
        usuarios={res.data}
        page={res.page}
        pageSize={res.pageSize}
        total={res.total}
        adminActualId={usuario.id}
      />
    </Contenedor>
  );
}
