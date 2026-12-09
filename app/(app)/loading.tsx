import React from 'react';
import { Contenedor, Grilla, Pila } from '@/components/ui/layout';
import { Card } from '@/components/ui/card';

export default function LoadingApp() {
  return (
    <Contenedor>
      <Pila>
        <Card className="sigch-shimmer h-36 rounded-2xl p-6">
          <></>
        </Card>
        <Grilla columnas={4}>
          <Card className="sigch-shimmer h-28 rounded-2xl p-5">
            <></>
          </Card>
          <Card className="sigch-shimmer h-28 rounded-2xl p-5">
            <></>
          </Card>
          <Card className="sigch-shimmer h-28 rounded-2xl p-5">
            <></>
          </Card>
          <Card className="sigch-shimmer h-28 rounded-2xl p-5">
            <></>
          </Card>
        </Grilla>
        <Card className="sigch-shimmer h-72 rounded-2xl p-6">
          <></>
        </Card>
      </Pila>
    </Contenedor>
  );
}
