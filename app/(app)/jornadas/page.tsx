import React from 'react';
import { redirect } from 'next/navigation';
import { Contenedor } from '@/components/ui/layout';
import { JornadasCliente } from '@/components/jornadas/JornadasCliente';
import { obtenerDb } from '@/lib/db';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { resolverEscalaVigente } from '@/lib/servicios/escalas';
import { listarJornadas } from '@/lib/servicios/jornadas';
import { obtenerPerfil } from '@/lib/servicios/perfiles';

export const dynamic = 'force-dynamic';

export default async function PaginaJornadas({
  searchParams
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const sp = await searchParams;
  const mes = sp.mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes) ? sp.mes : '2026-11';

  const db = obtenerDb();
  const [{ data, resumen }, perfil, escala] = await Promise.all([
    listarJornadas(usuario, { mes }),
    obtenerPerfil(usuario, mes),
    resolverEscalaVigente(db, mes).catch(() => null)
  ]);

  const valoresHoraMc: Record<number, number> = {};
  if (escala) {
    for (const fila of escala.filas) {
      for (const p of fila.puestos) {
        valoresHoraMc[p.codigo] = fila.valorHora;
      }
    }
  }

  return (
    <Contenedor>
      <JornadasCliente
        mes={mes}
        jornadas={data}
        resumen={resumen}
        perfilCompleto={
          perfil
            ? {
                nombrePlanilla: perfil.nombrePlanilla,
                aliasPlanilla: perfil.aliasPlanilla,
                legajo: perfil.legajo,
                cuil: perfil.cuil,
                codigoPuesto: perfil.codigoPuesto,
                fechaIngreso: perfil.fechaIngreso,
                jornada: perfil.jornada,
                obraSocial: perfil.obraSocial
              }
            : null
        }
        valoresHoraMc={valoresHoraMc}
      />
    </Contenedor>
  );
}
