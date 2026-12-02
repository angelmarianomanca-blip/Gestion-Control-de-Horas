import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Eye, FileUp, Lock } from 'lucide-react';
import { Contenedor, Fila, Pila, Texto } from '@/components/ui/layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { formatearFecha } from '@/lib/formato';
import { obtenerUsuarioSesion } from '@/lib/http/sesion';
import { listarEscalas } from '@/lib/servicios/escalas';

export const dynamic = 'force-dynamic';

export default async function PaginaVersionesConvenio() {
  const usuario = await obtenerUsuarioSesion();
  if (!usuario) redirect('/login');

  const escalas = await listarEscalas();

  return (
    <Contenedor>
      <Pila>
        <EncabezadoPagina
          kicker="Historial paritario CCT 329/2000"
          titulo="Versiones de Escala Salarial"
          descripcion="Cada versión conserva su vigencia histórica para respetar los cálculos cerrados."
          acciones={
            <>
              <Button asChild variant="ghost">
                <Link href="/convenio">
                  <ArrowLeft className="h-3.5 w-3.5" /> Escala vigente
                </Link>
              </Button>
              {usuario.rol === 'admin' && (
                <Button asChild variant="amber">
                  <Link href="/convenio/importar">
                    <FileUp className="h-3.5 w-3.5" /> Importar PDF
                  </Link>
                </Button>
              )}
            </>
          }
        />

        <Pila className="gap-3">
          {escalas.map((e) => (
            <Card key={e.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <Pila className="gap-1.5">
                <Fila className="gap-2">
                  <Texto variante="cuerpo" className="font-medium">
                    {e.nombre}
                  </Texto>
                  <Badge variant={e.activa ? 'emerald' : 'danger'}>
                    {e.activa ? 'Activa' : 'Inactiva'}
                  </Badge>
                  <Badge variant="amber">Vigencia {e.vigenciaDesde}</Badge>
                  <Badge variant="indigo">{e.origen}</Badge>
                  {e.enUsoPorLiquidacionCerrada && (
                    <Badge variant="teal">
                      <Lock className="h-3 w-3" /> En uso
                    </Badge>
                  )}
                </Fila>
                <Texto variante="secundario">
                  {e.cantidadFilas} categorías · {e.cantidadPuestos} puestos · Creada el{' '}
                  {formatearFecha(e.createdAt)}
                  {e.creadoPor ? ` por ${e.creadoPor}` : ''}
                </Texto>
              </Pila>

              <Button asChild variant="default" size="sm">
                <Link href={`/convenio/versiones/${e.id}`}>
                  <Eye className="h-3.5 w-3.5" /> Ver detalle
                </Link>
              </Button>
            </Card>
          ))}
        </Pila>
      </Pila>
    </Contenedor>
  );
}
