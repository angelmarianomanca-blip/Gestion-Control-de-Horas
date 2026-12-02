'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Edit3, KeyRound, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  accionCrearUsuario,
  accionEditarUsuario,
  accionRestablecerPassword
} from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario, Paginador } from '@/components/compartidos/Estados';
import { formatearFechaHora } from '@/lib/formato';

interface UsuarioFila {
  id: number;
  email: string;
  nombre: string;
  rol: 'admin' | 'trabajador';
  activo: boolean;
  createdAt: string;
}

export function UsuariosCliente({
  usuarios,
  page,
  pageSize,
  total,
  adminActualId
}: {
  usuarios: UsuarioFila[];
  page: number;
  pageSize: number;
  total: number;
  adminActualId: number;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<UsuarioFila | null>(null);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<'admin' | 'trabajador'>('trabajador');
  const [activo, setActivo] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [claveTemp, setClaveTemp] = useState<{ email: string; clave: string } | null>(null);

  const abrirNuevo = () => {
    setEditando(null);
    setNombre('');
    setEmail('');
    setPassword('');
    setRol('trabajador');
    setActivo(true);
    setModalOpen(true);
  };

  const abrirEditar = (u: UsuarioFila) => {
    setEditando(u);
    setNombre(u.nombre);
    setEmail(u.email);
    setPassword('');
    setRol(u.rol);
    setActivo(u.activo);
    setModalOpen(true);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const res = editando
        ? await accionEditarUsuario(editando.id, {
            nombre: nombre.trim(),
            email: email.trim(),
            rol,
            activo
          })
        : await accionCrearUsuario({
            nombre: nombre.trim(),
            email: email.trim(),
            password,
            rol,
            activo
          });

      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(editando ? 'Usuario actualizado.' : 'Usuario creado correctamente.');
      setModalOpen(false);
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  const resetearClave = async (u: UsuarioFila) => {
    const res = await accionRestablecerPassword(u.id);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setClaveTemp({ email: u.email, clave: res.data.passwordTemporal });
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Administración del sistema · Solo Admin"
        titulo="Gestión de Usuarios"
        descripcion="Administrá cuentas de trabajadores y administradores, restablecé contraseñas y consultá la auditoría inmutable."
        acciones={
          <>
            <Button asChild variant="default">
              <Link href="/usuarios/auditoria">
                <ShieldCheck className="h-3.5 w-3.5" /> Registro de auditoría
              </Link>
            </Button>
            <Button variant="amber" onClick={abrirNuevo}>
              <Plus className="h-3.5 w-3.5" /> Nuevo usuario
            </Button>
          </>
        }
      />

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Alta</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {usuarios.map((u) => (
              <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/65">
                <td className="px-4 py-3.5">
                  <div className="font-medium">
                    {u.nombre}
                    {u.id === adminActualId && (
                      <Badge variant="white" className="ml-2">
                        Vos
                      </Badge>
                    )}
                  </div>
                  <div className="font-mono-num text-xs text-[var(--ink-muted)]">{u.email}</div>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={u.rol === 'admin' ? 'amber' : 'teal'}>{u.rol}</Badge>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={u.activo ? 'emerald' : 'danger'}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </td>
                <td className="font-mono-num px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                  {formatearFechaHora(u.createdAt)}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => abrirEditar(u)}>
                      <Edit3 className="h-3.5 w-3.5" /> Editar
                    </Button>
                    <Button size="sm" variant="default" onClick={() => resetearClave(u)}>
                      <KeyRound className="h-3.5 w-3.5" /> Reset clave
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Paginador
        page={page}
        pageSize={pageSize}
        total={total}
        onCambiarPagina={(p) => router.push(`/usuarios?page=${p}`)}
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent
          titulo={editando ? 'Editar Usuario' : 'Nuevo Usuario'}
          subtitulo="Gestión de credenciales y roles"
        >
          <form onSubmit={guardar} className="space-y-4">
            <CampoFormulario label="Nombre completo *">
              <Input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </CampoFormulario>
            <CampoFormulario label="Email *">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </CampoFormulario>
            {!editando && (
              <CampoFormulario
                label="Contraseña inicial *"
                hint="Mínimo 8 caracteres, una mayúscula y un número"
              >
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </CampoFormulario>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoFormulario label="Rol">
                <SelectNative
                  value={rol}
                  onChange={(e) => setRol(e.target.value as 'admin' | 'trabajador')}
                >
                  <option value="trabajador">Trabajador</option>
                  <option value="admin">Administrador</option>
                </SelectNative>
              </CampoFormulario>
              <label className="flex items-center gap-2 self-end border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 py-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 accent-[var(--amber-glow)]"
                />
                Cuenta activa
              </label>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="amber" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar usuario'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(claveTemp)} onOpenChange={(v) => !v && setClaveTemp(null)}>
        <DialogContent
          titulo="Contraseña Temporal Generada"
          subtitulo="Se muestra una única vez — entregala al usuario"
        >
          {claveTemp && (
            <div className="space-y-4">
              <p className="text-sm text-[var(--ink-secondary)]">
                Se restableció la contraseña de <strong>{claveTemp.email}</strong>:
              </p>
              <div className="flex items-center justify-between gap-3 border border-[var(--border-amber)] bg-[var(--amber-soft)] px-4 py-3">
                <code className="font-mono-num text-lg font-bold text-[var(--amber-glow)]">
                  {claveTemp.clave}
                </code>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    navigator.clipboard?.writeText(claveTemp.clave);
                    toast.success('Contraseña copiada al portapapeles.');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copiar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PaginaAnimada>
  );
}
