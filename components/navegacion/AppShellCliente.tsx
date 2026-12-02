'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import {
  Bell,
  CalendarDays,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  LogOut,
  Moon,
  MoreHorizontal,
  Scale,
  Shield,
  Sun,
  Upload,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ModalInstalarApp } from '@/components/compartidos/ModalInstalarApp';
import type { UsuarioSesion } from '@/lib/http/sesion';
import type { AlertaInApp } from '@/lib/servicios/alertas';

export function AppShellCliente({
  usuario,
  alertas,
  children
}: {
  usuario: UsuarioSesion;
  alertas: AlertaInApp[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [alertasAbiertas, setAlertasAbiertas] = useState(false);
  const [masMovilAbierto, setMasMovilAbierto] = useState(false);
  const [instalarAbierto, setInstalarAbierto] = useState(false);

  const navItems = [
    { href: '/', label: 'Inicio', icon: Home, match: (p: string) => p === '/' },
    { href: '/jornadas', label: 'Jornadas', icon: Clock, match: (p: string) => p.startsWith('/jornadas') },
    { href: '/liquidaciones', label: 'Liquidaciones', icon: FileText, match: (p: string) => p.startsWith('/liquidaciones') },
    { href: '/convenio', label: 'Convenio', icon: Scale, match: (p: string) => p.startsWith('/convenio') },
    { href: '/feriados', label: 'Feriados', icon: CalendarDays, match: (p: string) => p.startsWith('/feriados') },
    ...(usuario.rol === 'admin'
      ? [{ href: '/usuarios', label: 'Usuarios', icon: Shield, match: (p: string) => p.startsWith('/usuarios') }]
      : []),
    { href: '/perfil', label: 'Perfil', icon: User, match: (p: string) => p.startsWith('/perfil') }
  ];

  const salir = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.info('Sesión cerrada.');
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="sigch-bg-atmosphere flex min-h-screen flex-col">
      {/* Barra superior editorial fija */}
      <header className="no-print sticky top-0 z-40 flex h-[60px] sm:h-[68px] items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-deep)]/92 px-3.5 sm:px-7 backdrop-blur-md">
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="font-editorial inline-flex items-baseline gap-2.5 text-xl sm:text-[25px] font-normal uppercase tracking-[0.2em] text-[var(--ink-primary)]"
          >
            SIGCH
            <small className="hidden sm:inline font-sans text-[9px] font-medium tracking-[0.24em] text-[var(--amber-glow)]">
              CCT 329/2000
            </small>
          </Link>
        </div>

        {/* Navegación horizontal editorial en escritorio */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Módulos SIGCH">
          {navItems.map((it) => {
            const active = it.match(pathname);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`relative px-3.5 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors ${
                  active
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {it.label}
                {active && (
                  <motion.span
                    layoutId="sigch-nav-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-x-3.5 bottom-0.5 h-[1.5px] bg-[var(--amber-glow)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex flex-col items-end pr-2 text-right">
            <span className="text-[11.5px] font-medium text-[var(--ink-primary)] leading-tight">
              {usuario.nombre}
            </span>
            <span className="text-[9px] uppercase tracking-[0.18em] text-[var(--amber-glow)]">
              {usuario.rol === 'admin' ? 'Administrador' : 'Trabajador'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setInstalarAbierto(true)}
            title="Instalar App en celular / Descargar Ícono"
            aria-label="Instalar App y Descargar Ícono"
            className="grid h-9 w-9 cursor-pointer place-items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--amber-glow)] hover:text-[var(--amber-glow)]"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            title="Alternar tema claro/oscuro"
            aria-label="Cambiar tema"
            className="grid h-9 w-9 cursor-pointer place-items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--amber-glow)] hover:text-[var(--amber-glow)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setAlertasAbiertas(true)}
            title="Centro de Alertas"
            aria-label="Centro de Alertas"
            className="relative grid h-9 w-9 cursor-pointer place-items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--amber-glow)] hover:text-[var(--amber-glow)]"
          >
            <Bell className="h-4 w-4" />
            {alertas.length > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center bg-[var(--amber-glow)] px-1 text-[9.5px] font-bold text-[var(--ink-dark)]">
                {alertas.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={salir}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="grid h-9 w-9 cursor-pointer place-items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[#c9645b] hover:text-[#e8968f]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Layout híbrido: panel lateral compacto en desktop grande + contenido */}
      <div className="flex flex-1">
        <aside className="no-print hidden xl:flex w-56 shrink-0 flex-col justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-deep)]/60 p-4">
          <div className="space-y-1">
            <p className="micro-label mb-3 px-2.5">Módulos</p>
            {navItems.map((it) => {
              const active = it.match(pathname);
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={`flex items-center gap-3 border-l-2 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-all ${
                    active
                      ? 'border-[var(--amber-glow)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]/50 hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[var(--amber-glow)]' : ''}`} />
                  {it.label}
                </Link>
              );
            })}
          </div>

          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
            <span className="micro-label text-[var(--amber-glow)]">Acceso rápido PDF</span>
            <p className="mt-1 text-[11.5px] text-[var(--ink-secondary)]">
              Subí tu planilla semanal o simulá tu quincena en segundos.
            </p>
            <Button asChild size="sm" variant="amber" className="mt-3 w-full">
              <Link href="/jornadas/importar">
                <Upload className="h-3.5 w-3.5" /> Subir PDF IA
              </Link>
            </Button>
          </div>
        </aside>

        <main className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom,0px))] pt-4 sm:pt-7 lg:pb-14">
          <div className="mx-auto w-full max-w-[1320px] px-3 sm:px-7">{children}</div>
        </main>
      </div>

      {/* Barra inferior móvil fija (Sección 4: Inicio, Subir PDF, Pre-recibo, Convenio, Más) */}
      <nav
        aria-label="Navegación móvil"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-hairline)] bg-[var(--bg-deep)]/96 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-md lg:hidden"
      >
        <Link
          href="/"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] ${
            pathname === '/' ? 'text-[var(--amber-glow)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Inicio</span>
        </Link>
        <Link
          href="/jornadas/importar"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] ${
            pathname.startsWith('/jornadas/importar')
              ? 'text-[var(--amber-glow)]'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <Upload className="h-4 w-4" />
          <span>Subir PDF</span>
        </Link>
        <Link
          href="/liquidaciones"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] ${
            pathname.startsWith('/liquidaciones')
              ? 'text-[var(--amber-glow)]'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Pre-recibo</span>
        </Link>
        <Link
          href="/convenio"
          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] ${
            pathname.startsWith('/convenio')
              ? 'text-[var(--amber-glow)]'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <Scale className="h-4 w-4" />
          <span>Convenio</span>
        </Link>
        <button
          type="button"
          onClick={() => setMasMovilAbierto(true)}
          className="flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 text-[9px] uppercase tracking-[0.12em] text-[var(--ink-muted)]"
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>Más</span>
        </button>
      </nav>

      {/* Sheet de Alertas In-App (RF-A1) */}
      <Sheet open={alertasAbiertas} onOpenChange={setAlertasAbiertas}>
        <SheetContent titulo="Centro de Alertas" subtitulo="Alertas In-App · RF-A1">
          {alertas.length === 0 ? (
            <div className="border border-[var(--border-hairline)] p-8 text-center text-[13px] text-[var(--ink-muted)]">
              No tenés alertas pendientes. Todo está al día.
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.map((a) => (
                <div
                  key={a.id}
                  className={`border border-[var(--border-hairline)] border-l-[3px] bg-[var(--bg-deep)] p-4 ${
                    a.nivel === 'danger'
                      ? 'border-l-[#c9645b]'
                      : a.nivel === 'warning'
                        ? 'border-l-[var(--amber-glow)]'
                        : 'border-l-[#5f949b]'
                  }`}
                >
                  <div className="text-[13.5px] font-semibold">{a.titulo}</div>
                  <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">{a.detalle}</p>
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="mt-3"
                    onClick={() => setAlertasAbiertas(false)}
                  >
                    <Link href={a.enlace}>Ver detalle →</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Sheet "Más" para móvil */}
      <Sheet open={masMovilAbierto} onOpenChange={setMasMovilAbierto}>
        <SheetContent titulo="Más Módulos" subtitulo={usuario.nombre}>
          <div className="flex flex-col gap-2.5">
            <Button
              variant="amber"
              onClick={() => {
                setMasMovilAbierto(false);
                setInstalarAbierto(true);
              }}
            >
              <Download className="h-4 w-4" /> Instalar App / Descargar Ícono
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/jornadas">Listado de Jornadas</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/liquidaciones/simulador">Simulador de Pre-Recibo</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/feriados">Calendario de Feriados</Link>
            </Button>
            <Button asChild variant="default" onClick={() => setMasMovilAbierto(false)}>
              <Link href="/perfil">Mi Perfil Laboral</Link>
            </Button>
            {usuario.rol === 'admin' && (
              <>
                <Button asChild variant="ghost" onClick={() => setMasMovilAbierto(false)}>
                  <Link href="/usuarios">Gestión de Usuarios (Admin)</Link>
                </Button>
                <Button asChild variant="ghost" onClick={() => setMasMovilAbierto(false)}>
                  <Link href="/usuarios/auditoria">Auditoría del Sistema</Link>
                </Button>
              </>
            )}
            <Button variant="danger" className="mt-2" onClick={salir}>
              <LogOut className="h-4 w-4" /> Cerrar Sesión
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <ModalInstalarApp open={instalarAbierto} onOpenChange={setInstalarAbierto} />
    </div>
  );
}
