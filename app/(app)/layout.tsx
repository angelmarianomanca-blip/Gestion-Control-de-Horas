import React from 'react';
import { redirect } from 'next/navigation';
import { obtenerUsuarioActual } from '@/lib/http/sesion';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { calcularAlertasUsuario } from '@/lib/servicios/alertas';
import { AppShellCliente } from '@/components/navegacion/AppShellCliente';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) {
    redirect('/login');
  }

  const alertas = await calcularAlertasUsuario(usuario, obtenerMesActualArgentina());

  return (
    <AppShellCliente usuario={usuario} alertas={alertas}>
      {children}
    </AppShellCliente>
  );
}
