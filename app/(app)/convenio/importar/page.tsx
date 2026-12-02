import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { SubidorPdfConvenio } from '@/components/convenio/SubidorPdfConvenio';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';

export const dynamic = 'force-dynamic';

export default async function PaginaImportarConvenio() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');
  if (usuario.rol !== 'admin') redirect('/convenio');

  return (
    <Contenedor>
      <SubidorPdfConvenio />
    </Contenedor>
  );
}
