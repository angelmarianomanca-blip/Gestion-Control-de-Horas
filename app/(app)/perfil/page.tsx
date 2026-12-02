import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { PerfilCliente } from '@/components/perfil/PerfilCliente';
import { obtenerDb } from '@/lib/db';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { resolverEscalaVigente } from '@/lib/servicios/escalas';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaPerfil() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const db = obtenerDb();
  const [perfil, escala] = await Promise.all([
    obtenerPerfil(usuario),
    resolverEscalaVigente(db, obtenerMesActualArgentina()).catch(() => null)
  ]);

  const puestosDisponibles: Array<{ codigo: number; nombre: string; valorHora: number }> = [];
  if (escala) {
    for (const fila of escala.filas) {
      for (const p of fila.puestos) {
        puestosDisponibles.push({
          codigo: p.codigo,
          nombre: p.nombre,
          valorHora: fila.valorHora
        });
      }
    }
  }

  return (
    <Contenedor>
      <PerfilCliente
        perfil={perfil}
        emailUsuario={usuario.email}
        puestosDisponibles={puestosDisponibles}
      />
    </Contenedor>
  );
}
