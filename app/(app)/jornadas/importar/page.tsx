import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { SubidorPdfHorarios } from '@/components/jornadas/SubidorPdfHorarios';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import {
  listarBorradoresHorarios,
  listarHistorialHorarios
} from '@/lib/servicios/importaciones-horarios';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaImportarHorarios() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const [perfil, borradores, historial] = await Promise.all([
    obtenerPerfil(usuario),
    listarBorradoresHorarios(usuario),
    listarHistorialHorarios(usuario)
  ]);

  return (
    <Contenedor>
      <SubidorPdfHorarios
        nombreDefault={perfil?.nombrePlanilla || usuario.nombre}
        mesDefault={obtenerMesActualArgentina()}
        borradoresAbiertos={borradores}
        historialConfirmadas={historial}
      />
    </Contenedor>
  );
}
