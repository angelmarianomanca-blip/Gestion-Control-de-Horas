import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { EstadoVacio } from '@/components/compartidos/Estados';
import { TablaEscala } from '@/components/convenio/TablaEscala';
import { obtenerDb } from '@/lib/db';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { resolverEscalaVigente } from '@/lib/servicios/escalas';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaConvenio() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const db = obtenerDb();
  const [escala, perfil] = await Promise.all([
    resolverEscalaVigente(db, obtenerMesActualArgentina()).catch(() => null),
    obtenerPerfil(usuario)
  ]);

  return (
    <Contenedor>
      {escala ? (
        <TablaEscala
          escala={escala}
          codigoPuestoUsuario={perfil?.codigoPuesto ?? null}
          esAdmin={usuario.rol === 'admin'}
        />
      ) : (
        <EstadoVacio
          titulo="Sin escala salarial vigente"
          descripcion="Aún no se cargó una escala CCT 329/2000 activa."
        />
      )}
    </Contenedor>
  );
}
