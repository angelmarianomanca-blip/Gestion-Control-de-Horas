import React from 'react';
import { redirect } from 'next/navigation';
import { obtenerUsuarioActual } from '@/lib/http/sesion';
import { AppShellCliente } from '@/components/navegacion/AppShellCliente';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) {
    redirect('/login');
  }

  return <AppShellCliente usuario={usuario}>{children}</AppShellCliente>;
}
