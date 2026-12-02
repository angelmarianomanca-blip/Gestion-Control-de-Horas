import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { SubidorPdfHorarios } from '@/components/jornadas/SubidorPdfHorarios';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaImportarHorarios() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const perfil = await obtenerPerfil(usuario);

  return (
    <Contenedor>
      <SubidorPdfHorarios
        nombreDefault={perfil?.nombrePlanilla || usuario.nombre}
        mesDefault={obtenerMesActualArgentina()}
      />
    </Contenedor>
  );
}
