import React from 'react';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { Contenedor, Pila, Texto, Titulo } from '@/components/ui/layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function OfflinePage() {
  return (
    <Contenedor className="flex min-h-screen items-center justify-center py-12">
      <Card className="max-w-md text-center">
        <Pila className="items-center gap-4">
          <WifiOff className="h-10 w-10 text-[var(--amber-glow)]" />
          <Titulo nivel={1}>Sin conexión</Titulo>
          <Texto variante="secundario">
            No pudimos conectar con el servidor de SIGCH y no hay una copia en caché para esta
            pantalla. Volvé a intentarlo cuando recuperes señal.
          </Texto>
          <Button asChild variant="amber">
            <Link href="/">Reintentar conexión</Link>
          </Button>
        </Pila>
      </Card>
    </Contenedor>
  );
}
