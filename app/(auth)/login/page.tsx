import React from 'react';
import { redirect } from 'next/navigation';
import { obtenerUsuarioActual } from '@/lib/http/sesion';
import { LoginEditorial } from '@/components/auth/LoginEditorial';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const usuario = await obtenerUsuarioActual();
  if (usuario) {
    redirect('/');
  }
  return <LoginEditorial />;
}
