import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { TablaEscala } from '@/components/convenio/TablaEscala';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { obtenerEscalaPorId } from '@/lib/servicios/escalas';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaDetalleEscala({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  let escala;
  try {
    escala = await obtenerEscalaPorId(numId);
  } catch {
    notFound();
  }

  const perfil = await obtenerPerfil(usuario);

  return (
    <Contenedor>
      <TablaEscala
        escala={escala}
        codigoPuestoUsuario={perfil?.codigoPuesto ?? null}
        esAdmin={usuario.rol === 'admin'}
        tituloKicker={`Versión histórica #${escala.id} · CCT ${escala.convenio}`}
      />
    </Contenedor>
  );
}
